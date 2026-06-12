import asyncio
import asyncssh
from typing import Optional
from .cloud_init_template import generate_cloud_init_script


async def wait_for_ssh(host: str, password: str, username: str = "root", timeout: int = 300) -> bool:
    """
    Wait for SSH to become available on a host.
    
    Args:
        host: IP address or hostname
        password: SSH password
        username: SSH username (default: root)
        timeout: Maximum seconds to wait (default: 300)
    
    Returns:
        True if SSH became available, False if timeout
    """
    start_time = asyncio.get_event_loop().time()
    
    while (asyncio.get_event_loop().time() - start_time) < timeout:
        try:
            async with asyncssh.connect(
                host,
                username=username,
                password=password,
                known_hosts=None,  # Skip host key verification
                connect_timeout=10
            ) as conn:
                # Test connection
                result = await conn.run('echo "SSH ready"', check=True)
                if result.returncode == 0:
                    print(f"✅ SSH available on {host}")
                    return True
        except (OSError, asyncssh.Error) as e:
            # Connection failed, wait and retry
            await asyncio.sleep(5)
            continue
    
    print(f"❌ SSH timeout after {timeout} seconds on {host}")
    return False


async def setup_node_via_ssh(
    host: str,
    password: str,
    username: str,
    tier: str,
    instance_id: str,
    user_id: str,
    managed_node_id: str,
    api_url: str,
    ssh_username: str = "root"
) -> dict:
    """
    Set up an ITC node via SSH after VPS provisioning.
    
    This is used for providers that don't support cloud-init (like Cloudblast).
    
    Args:
        host: IP address or hostname
        password: SSH password
        username: INOP username
        tier: Subscription tier
        instance_id: Provider instance ID
        user_id: INOP user ID
        managed_node_id: Managed node ID in database
        api_url: INOP API URL for callbacks
        ssh_username: SSH username (default: root)
    
    Returns:
        Dict with setup status and details
    """
    print(f"🔧 Starting SSH setup for {host}...")
    
    # Wait for SSH to be available
    print(f"⏳ Waiting for SSH on {host}...")
    ssh_ready = await wait_for_ssh(host, password, ssh_username, timeout=180)
    
    if not ssh_ready:
        return {
            "success": False,
            "error": "SSH timeout - server did not become available"
        }
    
    # Generate the setup script
    setup_script = generate_cloud_init_script(
        username=username,
        tier=tier,
        instance_id=instance_id,
        user_id=user_id,
        managed_node_id=managed_node_id,
        api_url=api_url
    )
    
    try:
        # Connect and execute setup
        print(f"🚀 Connecting to {host} and running setup...")
        async with asyncssh.connect(
            host,
            username=ssh_username,
            password=password,
            known_hosts=None
        ) as conn:
            # Upload the setup script
            async with conn.start_sftp_client() as sftp:
                await sftp.put(setup_script.encode(), '/root/setup_node.sh')
            
            # Make it executable
            await conn.run('chmod +x /root/setup_node.sh', check=True)
            
            # Run the setup script in background with nohup
            print(f"📦 Executing setup script on {host}...")
            result = await conn.run(
                'nohup /root/setup_node.sh > /root/setup.log 2>&1 &',
                check=True
            )
            
            print(f"✅ Setup script launched on {host}")
            print(f"   Logs available at: /root/setup.log")
            
            return {
                "success": True,
                "message": "Setup script launched successfully",
                "log_file": "/root/setup.log"
            }
    
    except asyncssh.Error as e:
        print(f"❌ SSH setup failed: {e}")
        return {
            "success": False,
            "error": f"SSH setup failed: {str(e)}"
        }
    except Exception as e:
        print(f"❌ Unexpected error during setup: {e}")
        return {
            "success": False,
            "error": f"Setup failed: {str(e)}"
        }
