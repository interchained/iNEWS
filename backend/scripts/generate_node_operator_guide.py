#!/usr/bin/env python3
"""
Generate comprehensive Node Operator Guide PDF for INOP platform
"""

from weasyprint import HTML
from datetime import datetime
import os

# Comprehensive Node Operator Guide Content
content = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>INOP Node Operator Guide</title>
    <style>
        @page {
            size: A4;
            margin: 2cm;
            @bottom-center {
                content: "Page " counter(page) " of " counter(pages);
                font-size: 10px;
                color: #666;
            }
        }
        
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            font-size: 11pt;
        }
        
        h1 {
            color: #F59E0B;
            font-size: 28pt;
            border-bottom: 3px solid #F59E0B;
            padding-bottom: 10px;
            margin-top: 0;
            page-break-after: avoid;
        }
        
        h2 {
            color: #F59E0B;
            font-size: 20pt;
            margin-top: 30px;
            page-break-after: avoid;
        }
        
        h3 {
            color: #D97706;
            font-size: 16pt;
            margin-top: 20px;
            page-break-after: avoid;
        }
        
        h4 {
            color: #92400E;
            font-size: 13pt;
            margin-top: 15px;
            page-break-after: avoid;
        }
        
        .cover {
            text-align: center;
            padding: 100px 0;
            page-break-after: always;
        }
        
        .cover h1 {
            font-size: 48pt;
            border: none;
            margin-bottom: 20px;
        }
        
        .cover .subtitle {
            font-size: 18pt;
            color: #666;
            margin-bottom: 40px;
        }
        
        .cover .version {
            font-size: 12pt;
            color: #999;
        }
        
        .toc {
            page-break-after: always;
        }
        
        .toc h2 {
            margin-top: 0;
        }
        
        .toc ul {
            list-style: none;
            padding: 0;
        }
        
        .toc li {
            padding: 8px 0;
            border-bottom: 1px dotted #ddd;
        }
        
        code {
            background: #f5f5f5;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: 10pt;
        }
        
        pre {
            background: #f5f5f5;
            padding: 15px;
            border-left: 4px solid #F59E0B;
            overflow-x: auto;
            font-size: 9pt;
            line-height: 1.4;
        }
        
        .note {
            background: #FEF3C7;
            border-left: 4px solid #F59E0B;
            padding: 15px;
            margin: 15px 0;
        }
        
        .warning {
            background: #FEE2E2;
            border-left: 4px solid #DC2626;
            padding: 15px;
            margin: 15px 0;
        }
        
        .tip {
            background: #DBEAFE;
            border-left: 4px solid #3B82F6;
            padding: 15px;
            margin: 15px 0;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            font-size: 10pt;
        }
        
        th, td {
            border: 1px solid #ddd;
            padding: 10px;
            text-align: left;
        }
        
        th {
            background: #F59E0B;
            color: white;
            font-weight: bold;
        }
        
        tr:nth-child(even) {
            background: #f9f9f9;
        }
        
        .section {
            page-break-before: always;
        }
        
        ul, ol {
            margin: 10px 0;
            padding-left: 30px;
        }
        
        li {
            margin: 8px 0;
        }
        
        .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 2px solid #F59E0B;
            font-size: 10pt;
            color: #666;
        }
    </style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
    <h1>Node Operator Guide</h1>
    <div class="subtitle">Interchained Node Operators Protocol</div>
    <div class="subtitle">Technical Setup & Optimization Manual</div>
    <div class="version">Version 1.0 | """ + datetime.now().strftime("%B %Y") + """</div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc">
    <h2>Table of Contents</h2>
    <ul>
        <li>1. Introduction for Node Operators</li>
        <li>2. System Requirements & Prerequisites</li>
        <li>3. Installing Interchained Node - Windows</li>
        <li>4. Installing Interchained Node - Linux</li>
        <li>5. Node Configuration & Optimization</li>
        <li>6. Registering Your Node on INOP</li>
        <li>7. Monitoring & Performance Optimization</li>
        <li>8. Troubleshooting Common Issues</li>
        <li>9. Security Best Practices</li>
        <li>10. Advanced Operations</li>
    </ul>
</div>

<!-- CHAPTER 1 -->
<div class="section">
    <h2>1. Introduction for Node Operators</h2>
    
    <h3>1.1 What is a Node Operator?</h3>
    <p>
        A node operator runs and maintains full Interchained (ITC) blockchain nodes that participate in the 
        peer-to-peer network. By operating nodes, you contribute to network decentralization, security, and 
        reliability while earning rewards through the INOP platform based on your nodes' performance and uptime.
    </p>
    
    <h3>1.2 How INOP Monitoring Works</h3>
    <p>
        INOP performs comprehensive P2P health checks on your registered nodes every 30 seconds using full 
        Bitcoin protocol handshakes. This ensures your node is:
    </p>
    <ul>
        <li>Accessible on the network</li>
        <li>Responding to P2P requests correctly</li>
        <li>Maintaining proper blockchain synchronization</li>
        <li>Contributing to network health</li>
    </ul>
    
    <h3>1.3 Performance Metrics</h3>
    <p>Your earnings are based on two key metrics:</p>
    
    <h4>Base Points</h4>
    <ul>
        <li>Earned for each successful P2P health check</li>
        <li>Configurable by admins (typically 1.0 point per check)</li>
        <li>Checks occur every 30 seconds = 2,880 checks per day</li>
    </ul>
    
    <h4>Uptime Bonus</h4>
    <ul>
        <li>Additional points rewarding high availability</li>
        <li>Formula: base_points × uptime_ratio × uptime_bonus_multiplier</li>
        <li>Example: 98% uptime with 0.5 bonus = significant extra points</li>
    </ul>
    
    <div class="note">
        <strong>Goal:</strong> Maximize uptime and ensure consistent P2P connectivity for optimal earnings.
    </div>
</div>

<!-- CHAPTER 2 -->
<div class="section">
    <h2>2. System Requirements & Prerequisites</h2>
    
    <h3>2.1 Minimum Hardware Requirements</h3>
    <table>
        <tr>
            <th>Component</th>
            <th>Minimum</th>
            <th>Recommended</th>
        </tr>
        <tr>
            <td>CPU</td>
            <td>2 cores @ 2.0 GHz</td>
            <td>4+ cores @ 2.5+ GHz</td>
        </tr>
        <tr>
            <td>RAM</td>
            <td>4 GB</td>
            <td>8 GB+</td>
        </tr>
        <tr>
            <td>Storage</td>
            <td>50 GB SSD</td>
            <td>100+ GB NVMe SSD</td>
        </tr>
        <tr>
            <td>Network</td>
            <td>10 Mbps up/down</td>
            <td>100+ Mbps up/down</td>
        </tr>
        <tr>
            <td>Bandwidth</td>
            <td>Unlimited preferred</td>
            <td>Unlimited</td>
        </tr>
    </table>
    
    <h3>2.2 Operating System Support</h3>
    <ul>
        <li><strong>Windows:</strong> Windows 10/11 (64-bit)</li>
        <li><strong>Linux:</strong> Ubuntu 20.04+, Debian 10+, CentOS 8+, Fedora 35+</li>
        <li><strong>Other:</strong> Any Unix-like system with compilation tools</li>
    </ul>
    
    <h3>2.3 Network Requirements</h3>
    <ul>
        <li><strong>Public IP or Port Forwarding:</strong> Essential for P2P connectivity</li>
        <li><strong>Default P2P Port:</strong> 5889 (TCP) - must be open/forwarded</li>
        <li><strong>RPC Port:</strong> 5888 (localhost only, optional for INOP)</li>
        <li><strong>Firewall:</strong> Allow inbound connections on P2P port</li>
        <li><strong>Static IP:</strong> Highly recommended for consistent monitoring</li>
    </ul>
    
    <div class="warning">
        <strong>Critical:</strong> Port 5889 must be accessible from the internet for INOP monitoring to work!
    </div>
    
    <h3>2.4 Download Interchained Software</h3>
    <p>Get the latest release from GitHub:</p>
    <pre>https://github.com/interchained/interchained/releases</pre>
    
    <p>Available downloads:</p>
    <ul>
        <li><code>interchained-x.x.x-win64.zip</code> - Windows binary</li>
        <li><code>interchained-x.x.x-x86_64-linux-gnu.tar.gz</code> - Linux binary</li>
        <li><code>interchained-x.x.x.tar.gz</code> - Source code</li>
    </ul>
</div>

<!-- CHAPTER 3 -->
<div class="section">
    <h2>3. Installing Interchained Node - Windows</h2>
    
    <h3>3.1 Download and Extract</h3>
    <ol>
        <li>Download <code>interchained-x.x.x-win64.zip</code> from GitHub releases</li>
        <li>Right-click the ZIP file → Extract All</li>
        <li>Choose extraction location (e.g., <code>C:\\Interchained</code>)</li>
        <li>Navigate to extracted folder</li>
    </ol>
    
    <h3>3.2 First Run - Initial Sync</h3>
    <ol>
        <li>Double-click <code>interchained-qt.exe</code> (GUI wallet) or <code>interchainecd.exe</code> (daemon)</li>
        <li>Choose data directory when prompted (default is fine)</li>
        <li>Wait for blockchain synchronization to complete</li>
        <li>This can take several hours depending on connection speed</li>
    </ol>
    
    <div class="tip">
        <strong>Tip:</strong> Use daemon (<code>interchainecd.exe</code>) for server/headless operation. 
        Use GUI (<code>interchained-qt.exe</code>) if you want a visual interface.
    </div>
    
    <h3>3.3 Configure Port Forwarding</h3>
    <h4>Router Configuration:</h4>
    <ol>
        <li>Access your router admin panel (usually http://192.168.1.1 or http://192.168.0.1)</li>
        <li>Navigate to Port Forwarding section</li>
        <li>Create new port forward rule:
            <ul>
                <li>External Port: 5889</li>
                <li>Internal Port: 5889</li>
                <li>Protocol: TCP</li>
                <li>Internal IP: Your computer's local IP</li>
            </ul>
        </li>
        <li>Save and apply settings</li>
    </ol>
    
    <h4>Find Your Local IP:</h4>
    <pre>Open Command Prompt (cmd) and type:
ipconfig

Look for "IPv4 Address" under your active network adapter
Example: 192.168.1.100</pre>
    
    <h3>3.4 Configure Windows Firewall</h3>
    <ol>
        <li>Open Windows Defender Firewall → Advanced Settings</li>
        <li>Click "Inbound Rules" → "New Rule"</li>
        <li>Rule Type: Port</li>
        <li>Protocol: TCP, Port: 5889</li>
        <li>Action: Allow the connection</li>
        <li>Profile: Domain, Private, Public (all)</li>
        <li>Name: "Interchained P2P"</li>
    </ol>
    
    <h3>3.5 Running as Windows Service (Optional)</h3>
    <p>To run Interchained automatically on startup:</p>
    
    <h4>Using Task Scheduler:</h4>
    <ol>
        <li>Open Task Scheduler</li>
        <li>Create Basic Task</li>
        <li>Trigger: "When the computer starts"</li>
        <li>Action: Start a program</li>
        <li>Program: <code>C:\\Interchained\\interchainecd.exe</code></li>
        <li>Arguments: <code>-daemon</code></li>
        <li>Check "Run with highest privileges"</li>
    </ol>
    
    <h3>3.6 Verify Installation</h3>
    <p>Check if node is accessible:</p>
    <ol>
        <li>Get your public IP: https://whatismyipaddress.com</li>
        <li>Test connectivity: https://www.yougetsignal.com/tools/open-ports/</li>
        <li>Enter your IP and port 5889</li>
        <li>Should show "open" if configured correctly</li>
    </ol>
</div>

<!-- CHAPTER 4 -->
<div class="section">
    <h2>4. Installing Interchained Node - Linux</h2>
    
    <h3>4.1 Install from Binary</h3>
    <pre># Download latest release
wget https://github.com/interchained/interchained/releases/download/vX.X.X/interchained-X.X.X-x86_64-linux-gnu.tar.gz

# Extract
tar -xzf interchained-X.X.X-x86_64-linux-gnu.tar.gz

# Move binaries to system path
sudo mv interchained-X.X.X/bin/* /usr/local/bin/

# Verify installation
interchainecd --version</pre>
    
    <h3>4.2 Create Data Directory</h3>
    <pre># Create directory
mkdir -p ~/.interchained

# Set permissions
chmod 700 ~/.interchained</pre>
    
    <h3>4.3 Create Configuration File</h3>
    <pre># Create config
nano ~/.interchained/interchained.conf

# Add the following:
server=1
daemon=1
rpcuser=yourusername
rpcpassword=yourpassword
rpcallowip=127.0.0.1
listen=1
maxconnections=125

# Save and exit (Ctrl+X, Y, Enter)</pre>
    
    <div class="warning">
        <strong>Security:</strong> Replace <code>yourusername</code> and <code>yourpassword</code> with strong credentials!
    </div>
    
    <h3>4.4 Configure Firewall (UFW)</h3>
    <pre># Allow P2P port
sudo ufw allow 5889/tcp

# Enable firewall if not already enabled
sudo ufw enable

# Check status
sudo ufw status</pre>
    
    <h3>4.5 Create Systemd Service</h3>
    <pre># Create service file
sudo nano /etc/systemd/system/interchainecd.service

# Add the following content:
[Unit]
Description=Interchained Daemon
After=network.target

[Service]
Type=forking
User=yourusername
ExecStart=/usr/local/bin/interchainecd -daemon -conf=/home/yourusername/.interchained/interchained.conf -datadir=/home/yourusername/.interchained
ExecStop=/usr/local/bin/interchained-cli -conf=/home/yourusername/.interchained/interchained.conf stop
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target

# Save and exit</pre>
    
    <div class="note">
        <strong>Note:</strong> Replace <code>yourusername</code> with your actual Linux username!
    </div>
    
    <h3>4.6 Start and Enable Service</h3>
    <pre># Reload systemd
sudo systemctl daemon-reload

# Start service
sudo systemctl start interchainecd

# Enable on boot
sudo systemctl enable interchainecd

# Check status
sudo systemctl status interchainecd

# View logs
sudo journalctl -u interchainecd -f</pre>
    
    <h3>4.7 Verify Blockchain Sync</h3>
    <pre># Check sync status
interchained-cli getblockchaininfo

# Check connection count
interchained-cli getconnectioncount

# Should show multiple peer connections</pre>
    
    <h3>4.8 Test P2P Connectivity</h3>
    <pre># Test from another machine
telnet YOUR_PUBLIC_IP 5889

# Should connect successfully
# Press Ctrl+] then type 'quit' to exit</pre>
</div>

<!-- CHAPTER 5 -->
<div class="section">
    <h2>5. Node Configuration & Optimization</h2>
    
    <h3>5.1 Optimal Configuration Settings</h3>
    
    <h4>Basic Config (interchained.conf):</h4>
    <pre>server=1
daemon=1
listen=1

# RPC Settings (localhost only)
rpcuser=your_username
rpcpassword=your_secure_password
rpcallowip=127.0.0.1

# P2P Settings
port=5889
maxconnections=125
timeout=5000

# Performance
dbcache=450
maxmempool=300

# Network
upnp=1
discover=1</pre>
    
    <h3>5.2 Performance Tuning</h3>
    
    <h4>For High-Memory Systems (8GB+ RAM):</h4>
    <pre>dbcache=2000
maxmempool=1000
maxconnections=250</pre>
    
    <h4>For Limited Resources (4GB RAM):</h4>
    <pre>dbcache=300
maxmempool=150
maxconnections=50</pre>
    
    <h3>5.3 Network Optimization</h3>
    
    <h4>Connection Management:</h4>
    <ul>
        <li><strong>maxconnections:</strong> Higher = better network participation, more bandwidth</li>
        <li><strong>Recommended:</strong> 125-250 for normal operation</li>
        <li><strong>Monitor:</strong> Use <code>getconnectioncount</code> to check active peers</li>
    </ul>
    
    <h4>Bandwidth Considerations:</h4>
    <ul>
        <li>Expect 5-20 GB/month bandwidth usage</li>
        <li>Higher connections = more bandwidth</li>
        <li>Ensure unlimited or high-cap internet plan</li>
    </ul>
    
    <h3>5.4 Storage Optimization</h3>
    
    <h4>Pruning (Optional - Not Recommended for INOP):</h4>
    <pre># Reduce storage to ~5GB (but reduces full node benefits)
prune=5000

# Note: Pruned nodes may have lower rewards potential</pre>
    
    <div class="warning">
        <strong>Important:</strong> Full nodes (non-pruned) contribute more to network health. 
        Consider pruning only if storage is severely limited.
    </div>
    
    <h3>5.5 Monitoring Commands</h3>
    
    <h4>Essential CLI Commands:</h4>
    <pre># Check blockchain info
interchained-cli getblockchaininfo

# View peer connections
interchained-cli getpeerinfo

# Check network info
interchained-cli getnetworkinfo

# Get current block height
interchained-cli getblockcount

# Check sync status
interchained-cli getblockchaininfo | grep "blocks\\|headers"</pre>
    
    <h3>5.6 Log Management</h3>
    
    <h4>View Logs:</h4>
    <pre># Linux
tail -f ~/.interchained/debug.log

# Windows
type %APPDATA%\\Interchained\\debug.log</pre>
    
    <h4>Rotate Logs:</h4>
    <pre># Add to config to limit log size
shrinkdebugfile=1</pre>
</div>

<!-- CHAPTER 6 -->
<div class="section">
    <h2>6. Registering Your Node on INOP</h2>
    
    <h3>6.1 Prerequisites</h3>
    <ul>
        <li>INOP account created and logged in</li>
        <li>2FA enabled (required for node registration)</li>
        <li>Node fully synchronized to blockchain</li>
        <li>Port 5889 accessible from internet</li>
        <li>Public IP address known</li>
    </ul>
    
    <h3>6.2 Find Your Public IP and Port</h3>
    
    <h4>Find Public IP:</h4>
    <pre># Linux/Mac
curl ifconfig.me

# Windows (PowerShell)
(Invoke-WebRequest -Uri "https://ifconfig.me").Content

# Or visit: https://whatismyipaddress.com</pre>
    
    <h4>Verify Port is Open:</h4>
    <ol>
        <li>Visit: https://www.yougetsignal.com/tools/open-ports/</li>
        <li>Enter your public IP</li>
        <li>Enter port: 5889</li>
        <li>Click "Check"</li>
        <li>Should show "Port 5889 is open"</li>
    </ol>
    
    <h3>6.3 Register Node on INOP</h3>
    <ol>
        <li>Log into INOP dashboard: https://earn.interchained.org</li>
        <li>Navigate to "Nodes" or "Add Node" section</li>
        <li>Enter node information:
            <ul>
                <li><strong>IP Address:</strong> Your public IP</li>
                <li><strong>Port:</strong> 5889 (or custom if changed)</li>
                <li><strong>Format:</strong> xxx.xxx.xxx.xxx:5889</li>
            </ul>
        </li>
        <li>Enter your 2FA code</li>
        <li>Click "Register Node"</li>
        <li>Wait for confirmation</li>
    </ol>
    
    <div class="note">
        <strong>Success:</strong> Your node should appear in the node list with "Healthy" status within 30-60 seconds!
    </div>
    
    <h3>6.4 Multiple Nodes</h3>
    <p>If you're running multiple nodes:</p>
    
    <h4>Same IP, Different Ports:</h4>
    <pre># Configure each node with unique port
Node 1: xxx.xxx.xxx.xxx:5889
Node 2: xxx.xxx.xxx.xxx:5890
Node 3: xxx.xxx.xxx.xxx:5891

# In interchained.conf for each:
port=5889  # or 5890, 5891, etc.

# Forward each port on router</pre>
    
    <h4>Different IPs:</h4>
    <pre># Register each separately
Node 1: 123.45.67.89:5889
Node 2: 123.45.67.90:5889
Node 3: 123.45.67.91:5889</pre>
    
    <h3>6.5 Verification</h3>
    <p>After registration, verify monitoring is working:</p>
    <ol>
        <li>Check node status shows "Healthy" (green indicator)</li>
        <li>Watch "Last Checked" timestamp update every ~30 seconds</li>
        <li>Monitor points accumulation in dashboard</li>
        <li>Review performance graphs</li>
    </ol>
</div>

<!-- CHAPTER 7 -->
<div class="section">
    <h2>7. Monitoring & Performance Optimization</h2>
    
    <h3>7.1 Understanding Node Status</h3>
    
    <h4>Status Indicators:</h4>
    <table>
        <tr>
            <th>Status</th>
            <th>Meaning</th>
            <th>Action Required</th>
        </tr>
        <tr>
            <td>Healthy (Green)</td>
            <td>Node passing all P2P checks</td>
            <td>None - keep it up!</td>
        </tr>
        <tr>
            <td>Degraded (Yellow)</td>
            <td>Intermittent connectivity issues</td>
            <td>Check network/firewall</td>
        </tr>
        <tr>
            <td>Offline (Red)</td>
            <td>Node not responding</td>
            <td>Restart node, check config</td>
        </tr>
        <tr>
            <td>Flagged (Orange)</td>
            <td>Admin flagged for review</td>
            <td>Contact support</td>
        </tr>
    </table>
    
    <h3>7.2 Maximizing Uptime</h3>
    
    <h4>Best Practices:</h4>
    <ul>
        <li><strong>Dedicated Hardware:</strong> Don't share with other intensive applications</li>
        <li><strong>Stable Internet:</strong> Wired connection preferred over WiFi</li>
        <li><strong>UPS Backup:</strong> Uninterruptible power supply for power outages</li>
        <li><strong>Automated Restarts:</strong> Configure system to auto-start node after reboot</li>
        <li><strong>Monitoring Scripts:</strong> Set up health checks and auto-recovery</li>
    </ul>
    
    <h4>Auto-Recovery Script (Linux):</h4>
    <pre>#!/bin/bash
# Save as: /home/user/check_interchained.sh

# Check if interchainecd is running
if ! pgrep -x "interchainecd" > /dev/null
then
    echo "Interchained not running. Starting..."
    /usr/local/bin/interchainecd -daemon
    echo "$(date): Restarted interchainecd" >> /var/log/interchained_recovery.log
fi

# Add to crontab:
# */5 * * * * /home/user/check_interchained.sh</pre>
    
    <h3>7.3 Performance Metrics</h3>
    
    <h4>Key Metrics to Monitor:</h4>
    <ul>
        <li><strong>Uptime Percentage:</strong> Target 98%+ for maximum bonus</li>
        <li><strong>Points Per Day:</strong> Should be consistent if uptime is good</li>
        <li><strong>Last Check Time:</strong> Should update every 30 seconds</li>
        <li><strong>Peer Connections:</strong> 20+ peers = healthy network presence</li>
        <li><strong>Block Height:</strong> Must match network (fully synced)</li>
    </ul>
    
    <h4>Calculate Your Theoretical Maximum:</h4>
    <pre>Checks per day: 24 hours × 60 min × 2 checks/min = 2,880 checks

Base points (example): 1.0 point per check
Maximum base: 2,880 points/day

With 98% uptime:
Successful checks: 2,880 × 0.98 = 2,822 checks
Base points: 2,822 points

Uptime bonus (example: 0.5 multiplier):
Bonus: 2,822 × 0.98 × 0.5 = 1,383 points

Total daily points: 2,822 + 1,383 = 4,205 points

With Elite subscription (2.0x):
Final points: 4,205 × 2.0 = 8,410 points/day</pre>
    
    <h3>7.4 Optimization Checklist</h3>
    <ul>
        <li>☑ Node fully synchronized to latest block</li>
        <li>☑ Port 5889 open and tested from external tool</li>
        <li>☑ Firewall configured correctly</li>
        <li>☑ 20+ peer connections maintained</li>
        <li>☑ Stable internet connection (wired preferred)</li>
        <li>☑ Adequate system resources (CPU < 50%, RAM available)</li>
        <li>☑ Auto-start on boot configured</li>
        <li>☑ Monitoring/recovery scripts in place</li>
        <li>☑ UPS backup (if possible)</li>
        <li>☑ Regular log review for errors</li>
    </ul>
</div>

<!-- CHAPTER 8 -->
<div class="section">
    <h2>8. Troubleshooting Common Issues</h2>
    
    <h3>8.1 Node Shows "Offline" Status</h3>
    
    <h4>Possible Causes & Solutions:</h4>
    
    <p><strong>1. Port Not Open/Forwarded</strong></p>
    <pre># Test with external tool
https://www.yougetsignal.com/tools/open-ports/

# If closed:
- Check router port forwarding settings
- Verify firewall allows port 5889
- Restart router after changes</pre>
    
    <p><strong>2. Node Not Running</strong></p>
    <pre># Linux - Check if running
ps aux | grep interchainecd

# Restart if not running
systemctl restart interchainecd

# Windows - Check Task Manager
- Look for interchainecd.exe or interchained-qt.exe
- If not running, start manually or check Task Scheduler</pre>
    
    <p><strong>3. Dynamic IP Changed</strong></p>
    <pre># Check current public IP
curl ifconfig.me

# If changed, update on INOP:
- Go to Nodes page
- Delete old node registration
- Add node with new IP</pre>
    
    <div class="tip">
        <strong>Solution:</strong> Use a Dynamic DNS (DDNS) service to maintain consistent hostname 
        even if IP changes. Services like No-IP or DuckDNS are free.
    </div>
    
    <h3>8.2 Node Not Synchronizing</h3>
    
    <h4>Check Sync Status:</h4>
    <pre># Get blockchain info
interchained-cli getblockchaininfo

# Compare "blocks" vs "headers"
# If blocks < headers, still syncing
# If equal, fully synced

# Check network connections
interchained-cli getconnectioncount
# Should be > 8 for healthy sync</pre>
    
    <h4>Speed Up Sync:</h4>
    <ol>
        <li>Ensure adequate bandwidth available</li>
        <li>Increase <code>dbcache</code> in config (if RAM available)</li>
        <li>Add known good peers to config:
            <pre>addnode=node1.interchained.org
addnode=node2.interchained.org</pre>
        </li>
        <li>Be patient - initial sync can take hours</li>
    </ol>
    
    <h3>8.3 Low Points Accumulation</h3>
    
    <h4>Diagnosis:</h4>
    <pre># Check uptime percentage on INOP dashboard
Target: 98%+ for optimal rewards

# If low uptime:
1. Review node status history
2. Identify downtime periods
3. Check logs for errors during those times
4. Implement auto-recovery solutions</pre>
    
    <h4>Common Causes:</h4>
    <ul>
        <li>Intermittent internet connectivity</li>
        <li>System reboots without auto-start</li>
        <li>ISP dynamic IP changes</li>
        <li>Resource exhaustion (RAM/CPU)</li>
        <li>Firewall rules blocking intermittently</li>
    </ul>
    
    <h3>8.4 Registration Errors</h3>
    
    <h4>"Invalid IP Format"</h4>
    <pre># Correct format:
123.45.67.89:5889

# Common mistakes:
❌ 123.45.67.89 (missing port)
❌ 123.45.67.89 : 5889 (spaces)
❌ http://123.45.67.89:5889 (protocol)
❌ 123.45.67.89:5889/ (trailing slash)</pre>
    
    <h4>"Node Already Registered"</h4>
    <ul>
        <li>Each IP:Port can only be registered once network-wide</li>
        <li>If this is your node, check if you already added it</li>
        <li>If someone else registered your IP, contact admin</li>
        <li>Use different port if running multiple nodes on same IP</li>
    </ul>
    
    <h4>"2FA Required"</h4>
    <ul>
        <li>Node registration requires 2FA for security</li>
        <li>Enable 2FA in Settings before registering nodes</li>
        <li>Super admins are exempt from this requirement</li>
    </ul>
    
    <h3>8.5 Connection Issues</h3>
    
    <h4>No Peer Connections:</h4>
    <pre># Check connection count
interchained-cli getconnectioncount

# If zero:
1. Verify internet connection
2. Check firewall isn't blocking all P2P
3. Try manual peer addition:
   interchained-cli addnode "node.interchained.org" "add"

4. Restart node:
   systemctl restart interchainecd</pre>
    
    <h4>Too Few Connections (< 8):</h4>
    <pre># Increase max connections
# Edit interchained.conf:
maxconnections=125

# Restart node to apply</pre>
    
    <h3>8.6 Resource Issues</h3>
    
    <h4>High CPU Usage:</h4>
    <ul>
        <li>Normal during initial sync (can use 100% CPU)</li>
        <li>After sync, should be < 10% average</li>
        <li>If persistently high: check for corrupt database, consider reindex</li>
    </ul>
    
    <h4>High Memory Usage:</h4>
    <pre># Reduce memory cache in config
dbcache=300
maxmempool=150

# Restart node</pre>
    
    <h4>Disk Space Issues:</h4>
    <ul>
        <li>Blockchain size grows over time</li>
        <li>Monitor disk space regularly</li>
        <li>Consider pruning if space-constrained (though not ideal for rewards)</li>
        <li>Clean up old debug logs periodically</li>
    </ul>
</div>

<!-- CHAPTER 9 -->
<div class="section">
    <h2>9. Security Best Practices</h2>
    
    <h3>9.1 Network Security</h3>
    
    <h4>Firewall Configuration:</h4>
    <ul>
        <li><strong>Only open necessary ports:</strong> P2P port (5889) only</li>
        <li><strong>NEVER expose RPC port (5888) to internet</strong></li>
        <li><strong>Use strict firewall rules:</strong>
            <pre># UFW example (Linux)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 5889/tcp
sudo ufw allow ssh  # Only if managing remotely
sudo ufw enable</pre>
        </li>
    </ul>
    
    <h3>9.2 RPC Security</h3>
    
    <h4>Critical RPC Rules:</h4>
    <ul>
        <li><strong>Strong credentials:</strong> Use long, random rpcuser/rpcpassword</li>
        <li><strong>Localhost only:</strong> <code>rpcallowip=127.0.0.1</code></li>
        <li><strong>Never expose to internet</strong></li>
        <li><strong>Don't share RPC credentials</strong></li>
    </ul>
    
    <div class="warning">
        <strong>Critical:</strong> Exposing RPC to internet can allow attackers to control your wallet 
        and steal funds if you have a wallet with balance!
    </div>
    
    <h3>9.3 System Security</h3>
    
    <h4>Operating System:</h4>
    <ul>
        <li>Keep OS updated with security patches</li>
        <li>Use strong user passwords</li>
        <li>Disable unnecessary services</li>
        <li>Enable automatic security updates</li>
    </ul>
    
    <h4>SSH Security (Linux Servers):</h4>
    <pre># Disable root login
PermitRootLogin no

# Use key-based authentication
PasswordAuthentication no

# Change default SSH port
Port 2222

# Limit users
AllowUsers yourusername

# Restart SSH
sudo systemctl restart sshd</pre>
    
    <h3>9.4 Wallet Security</h3>
    
    <h4>Node vs Wallet:</h4>
    <p>
        Your INOP-monitored node doesn't need to have a wallet with funds. In fact, it's recommended 
        to keep your funds in a separate wallet and use the node purely for network participation.
    </p>
    
    <h4>If Running Wallet on Node:</h4>
    <ul>
        <li>Use strong wallet encryption: <code>encryptwallet "passphrase"</code></li>
        <li>Backup wallet.dat regularly to secure location</li>
        <li>Consider cold storage for significant funds</li>
        <li>Never share wallet file or passphrase</li>
    </ul>
    
    <h3>9.5 Monitoring & Alerts</h3>
    
    <h4>Set Up Monitoring:</h4>
    <ul>
        <li>INOP dashboard for node status</li>
        <li>Email alerts for node downtime (if available)</li>
        <li>System monitoring (Nagios, Zabbix, etc.)</li>
        <li>Log monitoring for suspicious activity</li>
    </ul>
    
    <h4>Regular Security Checks:</h4>
    <ul>
        <li>Review firewall logs weekly</li>
        <li>Check for unauthorized access attempts</li>
        <li>Monitor system resource usage</li>
        <li>Verify node integrity periodically</li>
    </ul>
</div>

<!-- CHAPTER 10 -->
<div class="section">
    <h2>10. Advanced Operations</h2>
    
    <h3>10.1 Running Multiple Nodes</h3>
    
    <h4>Strategy 1: Multiple Machines</h4>
    <ul>
        <li>Easiest approach - each machine runs standard config</li>
        <li>Each has own public IP or unique port forward</li>
        <li>Best for maximizing rewards and redundancy</li>
    </ul>
    
    <h4>Strategy 2: Same Machine, Different Ports</h4>
    <pre># Create separate data directories
mkdir ~/.interchained_node1
mkdir ~/.interchained_node2

# Run with different configs
interchainecd -datadir=~/.interchained_node1 -port=5889
interchainecd -datadir=~/.interchained_node2 -port=5890

# Forward both ports on router
# Register both on INOP with respective ports</pre>
    
    <h3>10.2 VPS/Cloud Deployment</h3>
    
    <h4>Recommended Providers:</h4>
    <ul>
        <li><strong>DigitalOcean:</strong> Good price/performance, easy setup</li>
        <li><strong>Vultr:</strong> Competitive pricing, multiple locations</li>
        <li><strong>Linode:</strong> Reliable, good support</li>
        <li><strong>AWS EC2:</strong> Enterprise-grade, more complex</li>
    </ul>
    
    <h4>Recommended VPS Specs:</h4>
    <ul>
        <li>2 vCPU cores minimum</li>
        <li>4-8 GB RAM</li>
        <li>100 GB SSD</li>
        <li>2+ TB monthly bandwidth</li>
        <li>Static IP included</li>
    </ul>
    
    <h4>Cost Consideration:</h4>
    <pre>Typical VPS cost: $10-20/month
INOP rewards potential: Varies based on pool and competition
Break-even analysis: Calculate expected earnings vs costs

Consider:
- VPS cost
- Subscription tier (optional)
- Expected reward share
- ITC price volatility</pre>
    
    <h3>10.3 Automated Deployment Scripts</h3>
    
    <h4>Quick Deploy Script (Ubuntu):</h4>
    <pre>#!/bin/bash
# Quick Interchained node deployment

# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y wget curl ufw

# Configure firewall
sudo ufw allow 5889/tcp
sudo ufw allow ssh
sudo ufw --force enable

# Download Interchained
cd /tmp
wget https://github.com/interchained/interchained/releases/download/vX.X.X/interchained-X.X.X-x86_64-linux-gnu.tar.gz
tar -xzf interchained-*.tar.gz
sudo mv interchained-*/bin/* /usr/local/bin/

# Create config
mkdir -p ~/.interchained
cat > ~/.interchained/interchained.conf << EOF
server=1
daemon=1
listen=1
rpcuser=user$(openssl rand -hex 8)
rpcpassword=$(openssl rand -hex 16)
rpcallowip=127.0.0.1
maxconnections=125
dbcache=450
EOF

# Create systemd service
sudo bash -c 'cat > /etc/systemd/system/interchainecd.service << EOF
[Unit]
Description=Interchained Daemon
After=network.target

[Service]
Type=forking
User='$(whoami)'
ExecStart=/usr/local/bin/interchainecd -daemon
ExecStop=/usr/local/bin/interchained-cli stop
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF'

# Start service
sudo systemctl daemon-reload
sudo systemctl enable interchainecd
sudo systemctl start interchainecd

echo "✅ Interchained node installed and started!"
echo "📊 Check status: sudo systemctl status interchainecd"
echo "🔍 View logs: sudo journalctl -u interchainecd -f"
echo ""
echo "⏳ Wait for blockchain sync to complete..."
echo "📡 Your public IP: $(curl -s ifconfig.me)"
echo "🎯 Register on INOP: $(curl -s ifconfig.me):5889"</pre>
    
    <h3>10.4 Performance Monitoring</h3>
    
    <h4>Create Monitoring Dashboard:</h4>
    <pre>#!/bin/bash
# Node status dashboard

clear
echo "===================================="
echo "  Interchained Node Status"
echo "===================================="
echo ""

# Block info
echo "📊 Blockchain Info:"
interchained-cli getblockchaininfo | grep -E "chain|blocks|headers|difficulty"
echo ""

# Network info
echo "🌐 Network:"
echo "Connections: $(interchained-cli getconnectioncount)"
echo "Network active: $(interchained-cli getnetworkinfo | grep localservices)"
echo ""

# System resources
echo "💻 System Resources:"
echo "CPU: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}')%"
echo "RAM: $(free -h | awk '/^Mem:/ {print $3 "/" $2}')"
echo "Disk: $(df -h ~ | awk 'NR==2 {print $3 "/" $2 " (" $5 ")"}')"
echo ""

echo "===================================="

# Save as: node_status.sh
# Run: chmod +x node_status.sh && ./node_status.sh
# Add to cron for regular checks</pre>
    
    <h3>10.5 Backup and Recovery</h3>
    
    <h4>What to Backup:</h4>
    <ul>
        <li><strong>Configuration:</strong> <code>interchained.conf</code></li>
        <li><strong>Wallet (if used):</strong> <code>wallet.dat</code></li>
        <li><strong>Blockchain data:</strong> Optional - can re-sync</li>
    </ul>
    
    <h4>Backup Script:</h4>
    <pre>#!/bin/bash
# Backup important files

BACKUP_DIR="/backup/interchained/$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR

# Backup config
cp ~/.interchained/interchained.conf $BACKUP_DIR/

# Backup wallet if exists
if [ -f ~/.interchained/wallet.dat ]; then
    cp ~/.interchained/wallet.dat $BACKUP_DIR/
fi

echo "✅ Backup completed: $BACKUP_DIR"

# Optional: Upload to cloud storage
# rclone copy $BACKUP_DIR remote:backups/interchained/</pre>
    
    <h4>Recovery:</h4>
    <pre># Restore configuration
cp /backup/interchained/YYYYMMDD/interchained.conf ~/.interchained/

# Restore wallet (if needed)
cp /backup/interchained/YYYYMMDD/wallet.dat ~/.interchained/

# Restart node
systemctl restart interchainecd

# Resync blockchain (will take time)
# Or restore blockchain data if backed up</pre>
</div>

<!-- FOOTER -->
<div class="footer">
    <h3>Support Resources</h3>
    <p>
        <strong>Telegram Community:</strong> https://t.me/Interchained<br>
        <strong>GitHub Repository:</strong> https://github.com/interchained/interchained<br>
        <strong>INOP Platform:</strong> https://earn.interchained.org<br>
        <strong>Block Explorer:</strong> https://explorer.interchained.org
    </p>
    <p style="margin-top: 30px; text-align: center; color: #999;">
        © """ + str(datetime.now().year) + """ Interchained. All rights reserved.<br>
        Generated: """ + datetime.now().strftime("%B %d, %Y") + """
    </p>
</div>

</body>
</html>
"""

def generate_pdf():
    """Generate the PDF from HTML content"""
    output_dir = "public/docs"
    os.makedirs(output_dir, exist_ok=True)
    
    output_path = os.path.join(output_dir, "NODE_OPERATOR_GUIDE.pdf")
    
    print("📄 Generating Node Operator Guide PDF...")
    HTML(string=content).write_pdf(output_path)
    print(f"✅ Node Operator Guide generated: {output_path}")
    
    # Get file size
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"📊 File size: {size_mb:.2f} MB")

if __name__ == "__main__":
    generate_pdf()
