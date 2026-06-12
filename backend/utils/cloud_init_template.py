import os
from typing import Dict, Any

def generate_cloud_init_script(
    username: str,
    tier: str,
    instance_id: str,
    user_id: str,
    managed_node_id: str,
    api_url: str
) -> str:
    """
    Generate cloud-init user-data script for ITC node provisioning.
    
    This script:
    1. Configures the ITC node with port 17333
    2. Starts the daemon and begins blockchain sync
    3. Monitors sync progress and reports status to INOP API
    4. Auto-registers the node when sync is complete
    5. Sends completion email to user
    """
    
    rpc_user = os.getenv("ITC_RPC_USERNAME", "inop")
    rpc_password = os.getenv("ITC_RPC_PASSWORD", "")
    
    script = f"""#!/bin/bash

# INOP Managed Node Provisioning Script
# Instance: {instance_id}
# User: {username} (Tier: {tier})

set -e

echo "=== INOP Managed Node Provisioning Started ==="
echo "Instance ID: {instance_id}"
echo "Username: {username}"
echo "Tier: {tier}"
date

# Set root password
echo "Setting root password..."
echo 'root:interchained_mm0420$$$' | chpasswd

# Update package list
echo "Updating package list..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq

# Check if ITC blockchain is already built (from custom image)
if [ -f "/root/interchained/src/interchainedd" ] && [ -f "/root/interchained/src/interchained-cli" ]; then
  echo "✅ ITC blockchain binaries found - skipping build"
else
  echo "Building ITC blockchain from source..."
  
  # Install build dependencies (Ubuntu 22.04)
  echo "Installing build dependencies..."
  apt-get install -y software-properties-common curl jq wget
  
  # Add Ubuntu toolchain PPA for gcc-13
  echo "Adding Ubuntu toolchain PPA..."
  add-apt-repository -y ppa:ubuntu-toolchain-r/test
  apt-get update -qq
  
  # Install gcc-13 and dependencies
  echo "Installing gcc-13 and build tools..."
  apt-get install -y \\
    gcc-13 g++-13 \\
    build-essential automake libtool pkg-config git \\
    libevent-dev libzmq3-dev libssl-dev \\
    libboost-all-dev libdb5.3-dev libdb5.3++-dev \\
    libprotobuf-dev protobuf-compiler libqrencode-dev
  
  echo "Build dependencies installed successfully"
  
  # Clone and build ITC
  echo "Cloning ITC repository..."
  cd /root
  git clone https://github.com/interchained/interchained
  cd interchained
  
  # Set compiler to gcc-13
  export CC=gcc-13
  export CXX=g++-13
  export CXXFLAGS="-std=c++14 -O2"
  export CFLAGS="-O2"
  
  echo "Running autogen..."
  ./autogen.sh
  
  echo "Configuring build..."
  ./configure \\
    --enable-wallet \\
    --without-gui \\
    --disable-bench \\
    --disable-tests \\
    --with-zmq \\
    --with-miniupnpc=no \\
    --with-incompatible-bdb
  
  echo "Compiling ITC (this may take 10-15 minutes)..."
  make -j$(nproc)
  echo "✅ ITC blockchain compiled successfully"
fi

# Configure ITC node
echo "Configuring ITC node..."
mkdir -p /root/.interchained

cat > /root/.interchained/interchained.conf << 'EOF'
rpcuser={rpc_user}
rpcpassword={rpc_password}
rpcport=8332
port=17333
server=1
daemon=1
maxconnections=125
txindex=1
listen=1
discover=1
addnode=seed.interchained.org
addnode=seed2.interchained.org
EOF

# Configure firewall to allow P2P connections
echo "Configuring firewall..."
ufw --force enable
ufw allow 22/tcp comment 'SSH'
ufw allow 17333/tcp comment 'ITC P2P'
ufw reload
echo "✅ Firewall configured: Port 17333 (P2P) opened"

# Report provisioning status to INOP API
echo "Reporting provisioning status..."
curl -s -X POST {api_url}/api/managed-nodes/heartbeat \\
  -H "Content-Type: application/json" \\
  -d '{{"instance_id": "{instance_id}", "status": "installing"}}' || true

# Create systemd service for ITC daemon with auto-restart
echo "Creating systemd service for ITC daemon..."
cat > /etc/systemd/system/interchained.service << 'SERVICE_EOF'
[Unit]
Description=Interchained Blockchain Daemon
After=network.target

[Service]
Type=forking
User=root
WorkingDirectory=/root/interchained/src
ExecStart=/root/interchained/src/interchainedd -addnode=seed.interchained.org:17101
ExecStop=/root/interchained/src/interchained-cli -rpcuser={rpc_user} -rpcpassword={rpc_password} stop
Restart=always
RestartSec=10
StandardOutput=append:/var/log/interchained.log
StandardError=append:/var/log/interchained-error.log

[Install]
WantedBy=multi-user.target
SERVICE_EOF

# Enable and start daemon service
systemctl daemon-reload
systemctl enable interchained.service
systemctl start interchained.service

echo "✅ ITC daemon service started with auto-restart enabled"

# Wait for RPC to respond
echo "Waiting for RPC to become available..."
MAX_WAIT=60
WAIT_COUNT=0
until cd ~/interchained/src && ./interchained-cli -rpcuser={rpc_user} -rpcpassword={rpc_password} getblockcount &>/dev/null; do
  sleep 5
  WAIT_COUNT=$((WAIT_COUNT + 1))
  if [ $WAIT_COUNT -ge $MAX_WAIT ]; then
    echo "ERROR: RPC did not become available after $((MAX_WAIT * 5)) seconds"
    curl -s -X POST {api_url}/api/managed-nodes/heartbeat \\
      -H "Content-Type: application/json" \\
      -d '{{"instance_id": "{instance_id}", "status": "error"}}' || true
    exit 1
  fi
done

echo "ITC daemon started successfully"

# Report syncing status
curl -s -X POST {api_url}/api/managed-nodes/heartbeat \\
  -H "Content-Type: application/json" \\
  -d '{{"instance_id": "{instance_id}", "status": "syncing"}}' || true

# Get public IP address
PUBLIC_IP=$(curl -s ifconfig.me || echo "unknown")
echo "Public IP: $PUBLIC_IP"

# Background monitoring task
cat > /root/inop_monitor.sh << 'MONITOR_EOF'
#!/bin/bash

API_URL="{api_url}"
INSTANCE_ID="{instance_id}"
USERNAME="{username}"
TIER="{tier}"
USER_ID="{user_id}"
MANAGED_NODE_ID="{managed_node_id}"
RPC_USER="{rpc_user}"
RPC_PASS="{rpc_password}"
PUBLIC_IP="$PUBLIC_IP"

echo "=== INOP Node Monitoring Started ==="
date

# Get target blockchain height from explorer
TARGET_HEIGHT=$(curl -s https://explorer.interchained.org/api/getblockcount || echo 0)
echo "Target height: $TARGET_HEIGHT"

# Monitor sync progress
SYNCED=false
RETRY_COUNT=0
MAX_RETRIES=1440  # 24 hours at 60-second intervals

while [ "$SYNCED" = false ] && [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  # Get current block count
  BLOCKS=$(cd ~/interchained/src && ./interchained-cli -rpcuser=$RPC_USER -rpcpassword=$RPC_PASS getblockcount 2>/dev/null || echo 0)
  CONNECTIONS=$(cd ~/interchained/src && ./interchained-cli -rpcuser=$RPC_USER -rpcpassword=$RPC_PASS getconnectioncount 2>/dev/null || echo 0)
  
  echo "$(date): Blocks: $BLOCKS / $TARGET_HEIGHT, Peers: $CONNECTIONS"
  
  # Report heartbeat to INOP
  curl -s -X POST $API_URL/api/managed-nodes/heartbeat \\
    -H "Content-Type: application/json" \\
    -d "{{\\
      \\"instance_id\\": \\"$INSTANCE_ID\\",\\
      \\"status\\": \\"syncing\\",\\
      \\"blocks\\": $BLOCKS,\\
      \\"peers\\": $CONNECTIONS\\
    }}" || true
  
  # Check if synced (within 10 blocks of target)
  if [ $BLOCKS -ge $((TARGET_HEIGHT - 10)) ] && [ $BLOCKS -gt 0 ]; then
    echo "Blockchain sync complete!"
    SYNCED=true
    break
  fi
  
  RETRY_COUNT=$((RETRY_COUNT + 1))
  sleep 60
done

if [ "$SYNCED" = false ]; then
  echo "ERROR: Sync timeout after 24 hours"
  curl -s -X POST $API_URL/api/managed-nodes/heartbeat \\
    -H "Content-Type: application/json" \\
    -d '{{"instance_id": "'$INSTANCE_ID'", "status": "error"}}' || true
  exit 1
fi

# Node already registered during provisioning, just mark as online
echo "Blockchain sync complete, marking node as online..."
curl -s -X POST $API_URL/api/managed-nodes/heartbeat \\
  -H "Content-Type: application/json" \\
  -d '{{"instance_id": "'$INSTANCE_ID'", "status": "online"}}' || true

# Send completion notification
curl -s -X POST $API_URL/api/managed-nodes/notify-complete \\
  -H "Content-Type: application/json" \\
  -d '{{"user_id": "'$USER_ID'", "ip": "'$PUBLIC_IP'", "tier": "'$TIER'"}}' || true

echo "=== INOP Node Provisioning Complete ==="
echo "Starting continuous heartbeat monitoring..."
date

# Continuous heartbeat loop - send heartbeat every 60 seconds forever
while true; do
  # Get current status
  BLOCKS=$(cd ~/interchained/src && ./interchained-cli -rpcuser=$RPC_USER -rpcpassword=$RPC_PASS getblockcount 2>/dev/null || echo 0)
  CONNECTIONS=$(cd ~/interchained/src && ./interchained-cli -rpcuser=$RPC_USER -rpcpassword=$RPC_PASS getconnectioncount 2>/dev/null || echo 0)
  
  echo "$(date): Heartbeat - Blocks: $BLOCKS, Peers: $CONNECTIONS"
  
  # Send heartbeat
  curl -s -X POST $API_URL/api/managed-nodes/heartbeat \\
    -H "Content-Type: application/json" \\
    -d "{{\\
      \\"instance_id\\": \\"$INSTANCE_ID\\",\\
      \\"status\\": \\"online\\",\\
      \\"blocks\\": $BLOCKS,\\
      \\"peers\\": $CONNECTIONS\\
    }}" || true
  
  # Sleep for 60 seconds before next heartbeat
  sleep 60
done
MONITOR_EOF

chmod +x /root/inop_monitor.sh

# Create systemd service for INOP monitoring with auto-restart
echo "Creating systemd service for INOP monitoring..."
cat > /etc/systemd/system/inop-monitor.service << 'MONITOR_SERVICE_EOF'
[Unit]
Description=INOP Node Health Monitoring
After=network.target interchained.service
Requires=interchained.service

[Service]
Type=simple
User=root
ExecStart=/root/inop_monitor.sh
Restart=always
RestartSec=30
StandardOutput=append:/root/inop_monitor.log
StandardError=append:/root/inop_monitor.log

[Install]
WantedBy=multi-user.target
MONITOR_SERVICE_EOF

# Enable and start monitoring service
systemctl daemon-reload
systemctl enable inop-monitor.service
systemctl start inop-monitor.service

echo "✅ INOP monitoring service started with auto-restart enabled"
echo "=== Provisioning script complete, monitoring running as systemd service ==="
date
"""
    
    return script


async def get_custom_image_id(db) -> str:
    """Get the custom image ID from database settings or environment variables."""
    settings = await db.get_managed_node_settings()
    return settings.get("custom_image_id") or os.getenv("CUSTOM_IMAGE_ID", "")

# Backward compatibility alias
get_contabo_image_id = get_custom_image_id


def get_api_url() -> str:
    """Get the INOP API URL for callbacks. Auto-detects environment."""
    # Check for explicit API_URL first
    api_url = os.getenv("API_URL")
    if api_url:
        return api_url
    
    # Auto-detect Replit environment
    repl_slug = os.getenv("REPL_SLUG")
    repl_owner = os.getenv("REPL_OWNER")
    
    if repl_slug and repl_owner:
        # Development: use Replit URL
        return f"https://{repl_slug}.{repl_owner}.repl.co"
    
    # Production: use production API
    return "https://ix-api.interchained.org"
