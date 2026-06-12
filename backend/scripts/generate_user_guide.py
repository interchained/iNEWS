#!/usr/bin/env python3
"""
Generate comprehensive User Guide PDF for INOP platform
"""

from weasyprint import HTML, CSS
from datetime import datetime
import os

# Comprehensive User Guide Content
content = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>INOP User Guide</title>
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
            font-size: 10pt;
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
        }
        
        th, td {
            border: 1px solid #ddd;
            padding: 12px;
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
    <h1>INOP User Guide</h1>
    <div class="subtitle">Interchained Node Operators Protocol</div>
    <div class="subtitle">Complete Platform User Guide</div>
    <div class="version">Version 1.0 | """ + datetime.now().strftime("%B %Y") + """</div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc">
    <h2>Table of Contents</h2>
    <ul>
        <li>1. Introduction to INOP</li>
        <li>2. Getting Started</li>
        <li>3. Account Management</li>
        <li>4. Dashboard Navigation</li>
        <li>5. Rewards System</li>
        <li>6. Subscription Plans</li>
        <li>7. Security Features</li>
        <li>8. Support & Resources</li>
        <li>9. Troubleshooting</li>
        <li>10. Frequently Asked Questions</li>
    </ul>
</div>

<!-- CHAPTER 1: INTRODUCTION -->
<div class="section">
    <h2>1. Introduction to INOP</h2>
    
    <h3>1.1 What is INOP?</h3>
    <p>
        The Interchained Node Operators Protocol (INOP) is a comprehensive monitoring and management platform 
        designed specifically for blockchain node operators within the Interchained (ITC) ecosystem. INOP provides 
        real-time node health monitoring, performance tracking, and automated reward distribution from a shared pool.
    </p>
    
    <h3>1.2 Key Features</h3>
    <ul>
        <li><strong>Real-Time Monitoring:</strong> 24/7 P2P health checks every 30 seconds using full Bitcoin protocol handshakes</li>
        <li><strong>Automated Rewards:</strong> Performance-based reward distribution with 24-hour payout cycles</li>
        <li><strong>Subscription Tiers:</strong> Three premium levels (Basic, Pro, Elite) with increasing benefits</li>
        <li><strong>Daily Airdrops:</strong> Additional rewards for subscribers with tier-based multipliers</li>
        <li><strong>Referral System:</strong> Earn 10% bonus on your referrals' performance points</li>
        <li><strong>Two-Factor Authentication:</strong> Enterprise-grade security for your account and wallet operations</li>
        <li><strong>AI Assistant:</strong> Oracle AI provides intelligent help with platform and ITC technical topics</li>
        <li><strong>Mobile PWA:</strong> Install as an app on any device for seamless access</li>
    </ul>
    
    <h3>1.3 Who Should Use INOP?</h3>
    <ul>
        <li><strong>Node Operators:</strong> Run ITC nodes and earn rewards based on performance</li>
        <li><strong>Network Validators:</strong> Contribute to network security and decentralization</li>
        <li><strong>ITC Community Members:</strong> Participate in the ecosystem growth</li>
        <li><strong>Cryptocurrency Enthusiasts:</strong> Earn passive income through node operations</li>
    </ul>
    
    <div class="note">
        <strong>Note:</strong> INOP is designed for the Interchained blockchain, a Bitcoin fork with enhanced features. 
        You must run a full Interchained node to participate in the rewards program.
    </div>
</div>

<!-- CHAPTER 2: GETTING STARTED -->
<div class="section">
    <h2>2. Getting Started</h2>
    
    <h3>2.1 Registration Methods</h3>
    <p>INOP offers two ways to join the platform:</p>
    
    <h4>Method 1: Invite Code (Recommended)</h4>
    <ol>
        <li>Obtain a unique invite code from an existing INOP member</li>
        <li>Visit the registration page at <code>earn.interchained.org</code></li>
        <li>Enter your invite code in the registration form</li>
        <li>Complete the registration process (free)</li>
    </ol>
    
    <h4>Method 2: Subscription Purchase</h4>
    <ol>
        <li>Visit the registration page</li>
        <li>Select "Purchase Subscription" option</li>
        <li>Choose a subscription tier (Basic, Pro, or Elite)</li>
        <li>Complete payment via cryptocurrency through NowPayments</li>
        <li>Registration is automatically approved upon payment confirmation</li>
    </ol>
    
    <div class="tip">
        <strong>Tip:</strong> Purchasing a subscription during registration gives you immediate access plus all 
        subscription benefits without needing an invite code!
    </div>
    
    <h3>2.2 Creating Your Account</h3>
    <p>Follow these steps to create your INOP account:</p>
    
    <ol>
        <li><strong>Navigate to Registration:</strong> Go to <code>earn.interchained.org</code> and click "Register"</li>
        <li><strong>Fill Out the Form:</strong>
            <ul>
                <li>Username (3-20 characters, alphanumeric)</li>
                <li>Email address (valid format required)</li>
                <li>Secure password (minimum 8 characters)</li>
                <li>ITC wallet address (for receiving rewards)</li>
                <li>Invite code OR subscription purchase</li>
            </ul>
        </li>
        <li><strong>Submit Registration:</strong> Review your information and submit</li>
        <li><strong>Email Confirmation:</strong> Check your email for confirmation (if you purchased a subscription)</li>
        <li><strong>First Login:</strong> Use your username and password to log in</li>
    </ol>
    
    <h3>2.3 First-Time Login</h3>
    <p>When you first log in, you'll see:</p>
    <ul>
        <li>Dashboard with platform overview</li>
        <li>Zero nodes registered (initially)</li>
        <li>Your current role (Operator)</li>
        <li>Invitation to enable Two-Factor Authentication (highly recommended)</li>
    </ul>
    
    <div class="warning">
        <strong>Security Alert:</strong> Enable Two-Factor Authentication (2FA) immediately! Many platform features 
        require 2FA for security, including node registration and wallet operations.
    </div>
</div>

<!-- CHAPTER 3: ACCOUNT MANAGEMENT -->
<div class="section">
    <h2>3. Account Management</h2>
    
    <h3>3.1 Enabling Two-Factor Authentication (2FA)</h3>
    <p>2FA adds an extra layer of security to your account using time-based one-time passwords (TOTP).</p>
    
    <h4>Setup Steps:</h4>
    <ol>
        <li>Navigate to <strong>Settings</strong> from the dashboard menu</li>
        <li>Click <strong>"Enable 2FA"</strong> button</li>
        <li>Scan the QR code with an authenticator app:
            <ul>
                <li>Google Authenticator (iOS/Android)</li>
                <li>Authy (iOS/Android/Desktop)</li>
                <li>Microsoft Authenticator (iOS/Android)</li>
                <li>1Password, Bitwarden (password managers)</li>
            </ul>
        </li>
        <li>Enter the 6-digit code from your authenticator to verify</li>
        <li>Save your backup codes in a secure location</li>
    </ol>
    
    <div class="warning">
        <strong>Important:</strong> Store your backup codes safely! If you lose your authenticator device, 
        backup codes are the only way to regain access to your account.
    </div>
    
    <h3>3.2 Managing Your Profile</h3>
    
    <h4>Changing Username</h4>
    <ul>
        <li>Go to Settings → Account Settings</li>
        <li>Enter new username (3-20 characters)</li>
        <li>Enter 2FA code (required)</li>
        <li>Confirm change</li>
    </ul>
    
    <div class="note">
        <strong>Note:</strong> Changing your username automatically updates all associated data including nodes, 
        referrals, and subscriptions. You'll receive a new JWT token upon successful change.
    </div>
    
    <h4>Changing Password</h4>
    <ul>
        <li>Go to Settings → Security</li>
        <li>Enter new password (minimum 8 characters)</li>
        <li>Enter 2FA code (required)</li>
        <li>Confirm change</li>
    </ul>
    
    <div class="tip">
        <strong>Tip:</strong> Use a strong, unique password that includes uppercase, lowercase, numbers, and symbols.
    </div>
    
    <h4>Updating Wallet Address</h4>
    <ul>
        <li>Go to Settings → Wallet Settings</li>
        <li>Enter new ITC wallet address</li>
        <li>Verify the address is correct</li>
        <li>Save changes</li>
    </ul>
    
    <div class="warning">
        <strong>Critical:</strong> Double-check your wallet address! Rewards sent to an incorrect address cannot be recovered.
    </div>
    
    <h3>3.3 Password Recovery</h3>
    <p>If you forget your password:</p>
    <ol>
        <li>Click "Forgot Password" on the login page</li>
        <li>Enter your username and 2FA code</li>
        <li>Set a new password</li>
        <li>Confirm and log in with new credentials</li>
    </ol>
    
    <div class="note">
        <strong>Note:</strong> Password recovery requires 2FA verification for security. If you've lost access to 
        your 2FA device, contact support through the Telegram community.
    </div>
</div>

<!-- CHAPTER 4: DASHBOARD NAVIGATION -->
<div class="section">
    <h2>4. Dashboard Navigation</h2>
    
    <h3>4.1 Dashboard Overview</h3>
    <p>The main dashboard provides a comprehensive view of your INOP account:</p>
    
    <h4>Top Section - Quick Stats</h4>
    <ul>
        <li><strong>Total Nodes:</strong> Number of nodes you're monitoring</li>
        <li><strong>Active Nodes:</strong> Currently online and earning points</li>
        <li><strong>Total Points:</strong> Accumulated performance points</li>
        <li><strong>Pending Rewards:</strong> ITC rewards ready for next payout</li>
    </ul>
    
    <h4>Middle Section - Node List</h4>
    <ul>
        <li>Table showing all your registered nodes</li>
        <li>Columns: IP:Port, Status, Points, Last Check, Actions</li>
        <li>Color-coded status indicators (green = healthy, red = offline, yellow = degraded)</li>
        <li>Real-time updates every 10 seconds</li>
    </ul>
    
    <h4>Bottom Section - Charts & Analytics</h4>
    <ul>
        <li>Performance trends over time</li>
        <li>Point accumulation graphs</li>
        <li>Network-wide statistics</li>
        <li>Your relative performance ranking</li>
    </ul>
    
    <h3>4.2 Navigation Menu</h3>
    
    <h4>Desktop Navigation (Top Bar)</h4>
    <ul>
        <li><strong>Dashboard:</strong> Main overview page</li>
        <li><strong>Nodes:</strong> Manage your nodes</li>
        <li><strong>Rewards:</strong> View payout history</li>
        <li><strong>Subscriptions:</strong> Manage premium features</li>
        <li><strong>Referrals:</strong> Track your referral earnings</li>
        <li><strong>Oracle AI:</strong> AI-powered assistant</li>
        <li><strong>Settings:</strong> Account and security settings</li>
    </ul>
    
    <h4>Mobile Navigation (Bottom Bar)</h4>
    <p>On mobile devices, the navigation moves to an iOS-style bottom bar for easy thumb access:</p>
    <ul>
        <li>Home icon → Dashboard</li>
        <li>Chart icon → Analytics</li>
        <li>Server icon → Nodes</li>
        <li>User icon → Account/Settings</li>
    </ul>
    
    <h3>4.3 Ecosystem Hub</h3>
    <p>Access the Ecosystem Hub from the logo to explore all Interchained services:</p>
    <ul>
        <li><strong>INOP:</strong> Node operators platform (you are here)</li>
        <li><strong>Governance:</strong> Participate in ITC governance</li>
        <li><strong>Forum:</strong> Community discussions</li>
        <li><strong>Website:</strong> Official Interchained website</li>
        <li><strong>VWAP:</strong> Volume-weighted average price tracker</li>
        <li><strong>Oracle AI:</strong> AI assistant</li>
        <li><strong>Explorer:</strong> Blockchain explorer</li>
        <li><strong>Source:</strong> GitHub source code</li>
        <li><strong>And more...</strong> Elara, Bake, Wrap, Wallet</li>
    </ul>
    
    <div class="tip">
        <strong>Tip:</strong> The hub also features ITC Radio with community music and real-time network statistics!
    </div>
</div>

<!-- CHAPTER 5: REWARDS SYSTEM -->
<div class="section">
    <h2>5. Rewards System</h2>
    
    <h3>5.1 How Rewards Work</h3>
    <p>INOP uses a pool-based reward system with performance-weighted distribution:</p>
    
    <h4>The Reward Pool</h4>
    <ul>
        <li>Managed by platform administrators</li>
        <li>Funded through ecosystem contributions</li>
        <li>Distributed every 24 hours</li>
        <li>Amount varies based on pool balance</li>
    </ul>
    
    <h4>Point Accumulation</h4>
    <p>You earn points based on your nodes' performance:</p>
    <ul>
        <li><strong>P2P Health Check:</strong> Base points for passing Bitcoin protocol handshake</li>
        <li><strong>Uptime Bonus:</strong> Additional points for high availability</li>
        <li><strong>Subscription Multiplier:</strong> Boost for premium subscribers</li>
        <li><strong>Referral Bonus:</strong> 10% of your referrals' earned points</li>
    </ul>
    
    <h3>5.2 Point Calculation Formula</h3>
    
    <h4>Base Points Per Check</h4>
    <pre>base_points = configured_p2p_points (default: 1.0)</pre>
    
    <h4>Uptime Bonus</h4>
    <pre>uptime_bonus = base_points * uptime_ratio * configured_uptime_bonus
uptime_ratio = successful_checks / total_checks_in_24h</pre>
    
    <h4>Total Points Per Node</h4>
    <pre>total_points = base_points + uptime_bonus</pre>
    
    <h4>Subscription Multiplier</h4>
    <table>
        <tr>
            <th>Tier</th>
            <th>Multiplier</th>
        </tr>
        <tr>
            <td>Free</td>
            <td>1.0x</td>
        </tr>
        <tr>
            <td>Basic</td>
            <td>1.25x</td>
        </tr>
        <tr>
            <td>Pro</td>
            <td>1.50x</td>
        </tr>
        <tr>
            <td>Elite</td>
            <td>2.0x</td>
        </tr>
    </table>
    
    <h4>Final Points</h4>
    <pre>final_points = total_points * subscription_multiplier</pre>
    
    <h3>5.3 Reward Distribution</h3>
    <p>At the end of each 24-hour cycle:</p>
    
    <ol>
        <li><strong>Calculate Network Total:</strong> Sum all operators' points</li>
        <li><strong>Determine Your Share:</strong> your_points / network_total_points</li>
        <li><strong>Calculate Reward:</strong> your_share * available_pool_balance</li>
        <li><strong>Add to Pending:</strong> Reward added to your pending balance</li>
        <li><strong>Reset Points:</strong> All points reset to zero for new cycle</li>
    </ol>
    
    <h4>Example Calculation</h4>
    <pre>Your points: 10,000
Network total: 500,000
Pool balance: 100 ITC

Your share: 10,000 / 500,000 = 2%
Your reward: 100 ITC * 2% = 2 ITC</pre>
    
    <h3>5.4 Claiming Rewards</h3>
    <p>Pending rewards are distributed through two methods:</p>
    
    <h4>Standard Payout (Primary Method)</h4>
    <ul>
        <li>Administrators process bulk payouts periodically</li>
        <li>Payouts sent directly to your registered wallet address</li>
        <li>View transaction history in the Rewards section</li>
        <li>Check blockchain explorer for confirmation</li>
    </ul>
    
    <h4>Daily Airdrops (Subscribers Only)</h4>
    <ul>
        <li>Available for active subscribers</li>
        <li>Claim once per 24 hours</li>
        <li>Requires 2FA verification</li>
        <li>Generates PSBT for admin processing</li>
        <li>Tier-based amounts:
            <ul>
                <li>Basic: 0.5 ITC/day</li>
                <li>Pro: 1.0 ITC/day</li>
                <li>Elite: 2.0 ITC/day</li>
            </ul>
        </li>
    </ul>
    
    <div class="note">
        <strong>Note:</strong> Airdrop claims require your subscription to be active. Expired subscriptions cannot claim airdrops.
    </div>
    
    <h3>5.5 Viewing Reward History</h3>
    <p>Track your earnings through the Rewards page:</p>
    <ul>
        <li>Total earned (all-time)</li>
        <li>Pending balance (awaiting payout)</li>
        <li>Recent transactions with dates and amounts</li>
        <li>Transaction IDs for blockchain verification</li>
        <li>Export history as CSV for record-keeping</li>
    </ul>
</div>

<!-- CHAPTER 6: SUBSCRIPTION PLANS -->
<div class="section">
    <h2>6. Subscription Plans</h2>
    
    <h3>6.1 Available Tiers</h3>
    
    <h4>Free Tier</h4>
    <ul>
        <li><strong>Cost:</strong> Free with invite code</li>
        <li><strong>Benefits:</strong>
            <ul>
                <li>Basic node monitoring</li>
                <li>Standard reward calculation (1.0x multiplier)</li>
                <li>Access to dashboard and analytics</li>
                <li>Community support via Telegram</li>
            </ul>
        </li>
        <li><strong>Limitations:</strong>
            <ul>
                <li>No daily airdrops</li>
                <li>No points boost</li>
                <li>Standard Oracle AI rate limits</li>
            </ul>
        </li>
    </ul>
    
    <h4>Basic Tier</h4>
    <ul>
        <li><strong>Cost:</strong> Configurable by admin (typically ~$10-20/month)</li>
        <li><strong>Benefits:</strong>
            <ul>
                <li>1.25x points multiplier</li>
                <li>Daily airdrop: 0.5 ITC</li>
                <li>Increased Oracle AI limits</li>
                <li>Priority email support</li>
                <li>Badge on profile</li>
            </ul>
        </li>
    </ul>
    
    <h4>Pro Tier</h4>
    <ul>
        <li><strong>Cost:</strong> Configurable by admin (typically ~$30-50/month)</li>
        <li><strong>Benefits:</strong>
            <ul>
                <li>1.50x points multiplier</li>
                <li>Daily airdrop: 1.0 ITC</li>
                <li>Enhanced Oracle AI limits</li>
                <li>Priority support</li>
                <li>Pro badge on profile</li>
                <li>Early access to new features</li>
            </ul>
        </li>
    </ul>
    
    <h4>Elite Tier</h4>
    <ul>
        <li><strong>Cost:</strong> Configurable by admin (typically ~$75-100/month)</li>
        <li><strong>Benefits:</strong>
            <ul>
                <li>2.0x points multiplier (double rewards!)</li>
                <li>Daily airdrop: 2.0 ITC</li>
                <li>Maximum Oracle AI limits</li>
                <li>VIP support with direct admin contact</li>
                <li>Elite badge on profile</li>
                <li>Beta testing access</li>
                <li>Exclusive community channels</li>
            </ul>
        </li>
    </ul>
    
    <h3>6.2 Purchasing a Subscription</h3>
    
    <h4>Step-by-Step Guide</h4>
    <ol>
        <li>Navigate to <strong>Subscriptions</strong> from the dashboard</li>
        <li>Review available tiers and select one</li>
        <li>Click <strong>"Purchase"</strong> or <strong>"Upgrade"</strong></li>
        <li>You'll be redirected to NowPayments checkout</li>
        <li>Select your preferred cryptocurrency:
            <ul>
                <li>Bitcoin (BTC)</li>
                <li>Interchained (ITC)</li>
                <li>Ethereum (ETH)</li>
                <li>USDT/USDC stablecoins</li>
                <li>And many others...</li>
            </ul>
        </li>
        <li>Send the exact amount to the provided address</li>
        <li>Wait for blockchain confirmation</li>
        <li>Subscription activates automatically upon confirmation</li>
        <li>Receive welcome email with activation details</li>
    </ol>
    
    <div class="tip">
        <strong>Tip:</strong> Pay with ITC to support the ecosystem directly! ITC payments often have lower fees.
    </div>
    
    <h3>6.3 Managing Your Subscription</h3>
    
    <h4>Viewing Subscription Status</h4>
    <ul>
        <li>Current tier and expiration date</li>
        <li>Days remaining</li>
        <li>Next renewal date</li>
        <li>Payment history</li>
    </ul>
    
    <h4>Renewal Options</h4>
    <ul>
        <li><strong>Manual Renewal:</strong> Purchase again before expiration</li>
        <li><strong>Upgrade Anytime:</strong> Purchase higher tier to upgrade immediately</li>
        <li><strong>Downgrade:</strong> Let current subscription expire, then purchase lower tier</li>
    </ul>
    
    <div class="note">
        <strong>Note:</strong> Subscriptions are currently manual renewal only. Automatic recurring billing may be added in future updates.
    </div>
    
    <h3>6.4 Subscription Benefits Breakdown</h3>
    
    <h4>Points Multiplier Impact</h4>
    <pre>Example: 10,000 base points per cycle

Free: 10,000 * 1.0 = 10,000 points
Basic: 10,000 * 1.25 = 12,500 points (+25%)
Pro: 10,000 * 1.50 = 15,000 points (+50%)
Elite: 10,000 * 2.0 = 20,000 points (+100%)</pre>
    
    <h4>Daily Airdrop Value</h4>
    <pre>Monthly airdrop value (30 days):

Basic: 0.5 ITC/day * 30 = 15 ITC/month
Pro: 1.0 ITC/day * 30 = 30 ITC/month
Elite: 2.0 ITC/day * 30 = 60 ITC/month</pre>
    
    <h4>ROI Calculation</h4>
    <p>Use the ROI Calculator on the landing page to estimate your potential earnings based on:</p>
    <ul>
        <li>Number of nodes</li>
        <li>Expected uptime percentage</li>
        <li>Subscription tier</li>
        <li>Network competition (total nodes)</li>
        <li>Pool balance</li>
    </ul>
</div>

<!-- CHAPTER 7: SECURITY FEATURES -->
<div class="section">
    <h2>7. Security Features</h2>
    
    <h3>7.1 Two-Factor Authentication (2FA)</h3>
    <p>2FA is required for all security-critical operations:</p>
    
    <h4>Protected Operations</h4>
    <ul>
        <li><strong>Node Registration:</strong> Prevents unauthorized node additions</li>
        <li><strong>Password Changes:</strong> Ensures only you can change credentials</li>
        <li><strong>Username Changes:</strong> Protects account identity</li>
        <li><strong>Airdrop Claims:</strong> Secures wallet operations</li>
        <li><strong>PSBT Generation:</strong> Admin-only payout security</li>
    </ul>
    
    <h4>2FA Best Practices</h4>
    <ul>
        <li>Use a reputable authenticator app (Google Authenticator, Authy, etc.)</li>
        <li>Store backup codes in a secure location (not digitally!)</li>
        <li>Never share your 2FA codes with anyone</li>
        <li>If you lose your device, use backup codes immediately</li>
        <li>Re-enable 2FA on new device as soon as possible</li>
    </ul>
    
    <div class="warning">
        <strong>Warning:</strong> INOP staff will NEVER ask for your 2FA codes. Any such request is a scam attempt.
    </div>
    
    <h3>7.2 Session Management</h3>
    
    <h4>JWT Token System</h4>
    <ul>
        <li>Tokens expire after 1 hour for security</li>
        <li>Automatic expiration check every 60 seconds</li>
        <li>Auto-logout when token expires or becomes invalid</li>
        <li>New token generated on username change</li>
    </ul>
    
    <h4>Active Sessions</h4>
    <ul>
        <li>One session per device</li>
        <li>Logging in on new device invalidates previous session</li>
        <li>Manual logout clears token immediately</li>
    </ul>
    
    <h3>7.3 Password Security</h3>
    
    <h4>Password Requirements</h4>
    <ul>
        <li>Minimum 8 characters</li>
        <li>Recommended: Mix of uppercase, lowercase, numbers, symbols</li>
        <li>Avoid common words or personal information</li>
        <li>Never reuse passwords from other services</li>
    </ul>
    
    <h4>Password Storage</h4>
    <ul>
        <li>All passwords are hashed with bcrypt</li>
        <li>Never stored in plain text</li>
        <li>INOP staff cannot see your password</li>
        <li>Use password recovery if forgotten</li>
    </ul>
    
    <h3>7.4 API Security</h3>
    
    <h4>Production Security Headers</h4>
    <ul>
        <li>Content Security Policy (CSP)</li>
        <li>X-Frame-Options (prevents clickjacking)</li>
        <li>X-Content-Type-Options (prevents MIME sniffing)</li>
        <li>HSTS (enforces HTTPS)</li>
    </ul>
    
    <h4>CORS Protection</h4>
    <ul>
        <li>No wildcard origins in production</li>
        <li>Whitelisted domains only</li>
        <li>Credentials required for cross-origin requests</li>
    </ul>
    
    <h3>7.5 Wallet Security</h3>
    
    <h4>Wallet Address Validation</h4>
    <ul>
        <li>Format validation on registration</li>
        <li>Checksum verification</li>
        <li>ITC address format required</li>
    </ul>
    
    <h4>Payout Security</h4>
    <ul>
        <li>PSBT (Partially Signed Bitcoin Transactions) for airdrops</li>
        <li>2FA required for airdrop claims</li>
        <li>Admin verification before broadcast</li>
        <li>Blockchain confirmation tracking</li>
    </ul>
    
    <div class="warning">
        <strong>Critical:</strong> Always verify your wallet address! INOP cannot reverse transactions sent to incorrect addresses.
    </div>
</div>

<!-- CHAPTER 8: SUPPORT & RESOURCES -->
<div class="section">
    <h2>8. Support & Resources</h2>
    
    <h3>8.1 Getting Help</h3>
    
    <h4>Oracle AI Assistant</h4>
    <ul>
        <li>Access from dashboard or ecosystem hub</li>
        <li>Intelligent answers to platform questions</li>
        <li>ITC technical topics (tokens, mining, CLI)</li>
        <li>Available 24/7</li>
        <li>Rate limits based on subscription tier</li>
    </ul>
    
    <h4>Documentation</h4>
    <ul>
        <li><strong>User Guide:</strong> This document</li>
        <li><strong>Node Operator Guide:</strong> Technical setup instructions</li>
        <li><strong>Node Setup Docs:</strong> In-platform Windows/Linux guides</li>
        <li><strong>Rules & Handbook:</strong> Platform policies and formulas</li>
    </ul>
    
    <h4>Community Support</h4>
    <ul>
        <li><strong>Telegram:</strong> https://t.me/Interchained
            <ul>
                <li>Active community</li>
                <li>Quick responses from experienced operators</li>
                <li>Admin announcements</li>
                <li>24/7 availability</li>
            </ul>
        </li>
        <li><strong>Trollbox Chat:</strong> In-platform real-time chat
            <ul>
                <li>Connect with other operators</li>
                <li>Share tips and strategies</li>
                <li>Moderated by staff</li>
            </ul>
        </li>
    </ul>
    
    <h4>Priority Support (Subscribers)</h4>
    <ul>
        <li>Email support with faster response times</li>
        <li>Direct admin contact (Elite tier)</li>
        <li>Dedicated support channels</li>
    </ul>
    
    <h3>8.2 Resource Downloads</h3>
    
    <h4>Node Software</h4>
    <ul>
        <li>Download from: https://github.com/interchained/interchained/releases</li>
        <li>Available for:
            <ul>
                <li>Windows (64-bit)</li>
                <li>Linux (Ubuntu, Debian, etc.)</li>
                <li>Source code for compilation</li>
            </ul>
        </li>
    </ul>
    
    <h4>Documentation PDFs</h4>
    <ul>
        <li>Access from Resources page (earn.interchained.org/resources)</li>
        <li>Download all guides offline</li>
        <li>Print for reference</li>
    </ul>
    
    <h3>8.3 Staying Updated</h3>
    
    <h4>Platform Updates</h4>
    <ul>
        <li>Maintenance mode notifications</li>
        <li>Feature announcements via email</li>
        <li>Telegram channel for major updates</li>
        <li>In-platform notification system</li>
    </ul>
    
    <h4>ITC Ecosystem News</h4>
    <ul>
        <li>Official website: interchained.org</li>
        <li>Governance platform for proposals</li>
        <li>Explorer for blockchain updates</li>
        <li>Social media (Twitter, Discord)</li>
    </ul>
</div>

<!-- CHAPTER 9: TROUBLESHOOTING -->
<div class="section">
    <h2>9. Troubleshooting</h2>
    
    <h3>9.1 Common Login Issues</h3>
    
    <h4>Invalid Credentials</h4>
    <ul>
        <li><strong>Problem:</strong> Username or password incorrect</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Check for typos</li>
                <li>Verify caps lock is off</li>
                <li>Use password recovery if needed</li>
            </ul>
        </li>
    </ul>
    
    <h4>2FA Code Not Working</h4>
    <ul>
        <li><strong>Problem:</strong> Authenticator code rejected</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Ensure device time is synchronized</li>
                <li>Wait for new code to generate</li>
                <li>Try backup codes if available</li>
                <li>Contact support if locked out</li>
            </ul>
        </li>
    </ul>
    
    <h4>Session Expired</h4>
    <ul>
        <li><strong>Problem:</strong> Logged out unexpectedly</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>JWT tokens expire after 1 hour</li>
                <li>Simply log in again</li>
                <li>This is normal security behavior</li>
            </ul>
        </li>
    </ul>
    
    <h3>9.2 Node Registration Problems</h3>
    
    <h4>Invalid IP Format</h4>
    <ul>
        <li><strong>Problem:</strong> IP:Port validation fails</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Use format: xxx.xxx.xxx.xxx:port</li>
                <li>Ensure no spaces or extra characters</li>
                <li>Verify port number is correct</li>
            </ul>
        </li>
    </ul>
    
    <h4>Node Already Registered</h4>
    <ul>
        <li><strong>Problem:</strong> Duplicate node error</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Each IP:Port can only be registered once</li>
                <li>Check if you already added this node</li>
                <li>Contact admin if node was registered by someone else</li>
            </ul>
        </li>
    </ul>
    
    <h4>2FA Required Error</h4>
    <ul>
        <li><strong>Problem:</strong> Cannot register node without 2FA</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Enable 2FA in Settings first</li>
                <li>Required for all wallet-related operations</li>
                <li>Super admins are exempt</li>
            </ul>
        </li>
    </ul>
    
    <h3>9.3 Rewards & Payment Issues</h3>
    
    <h4>Points Not Accumulating</h4>
    <ul>
        <li><strong>Problem:</strong> Zero points despite running nodes</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Verify nodes are showing "healthy" status</li>
                <li>Check node is properly synced to blockchain</li>
                <li>Ensure P2P port (default 5889) is open</li>
                <li>Review firewall settings</li>
            </ul>
        </li>
    </ul>
    
    <h4>Pending Rewards Not Paid</h4>
    <ul>
        <li><strong>Problem:</strong> Rewards still pending after payout</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Payouts processed manually by admins</li>
                <li>Check Telegram for payout announcements</li>
                <li>Verify wallet address is correct</li>
                <li>Be patient - processing can take time</li>
            </ul>
        </li>
    </ul>
    
    <h4>Airdrop Claim Failed</h4>
    <ul>
        <li><strong>Problem:</strong> Cannot claim daily airdrop</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Ensure subscription is active (not expired)</li>
                <li>Wait 24 hours between claims</li>
                <li>2FA required - verify code is correct</li>
                <li>Check wallet address is set</li>
            </ul>
        </li>
    </ul>
    
    <h3>9.4 Subscription Issues</h3>
    
    <h4>Payment Not Confirmed</h4>
    <ul>
        <li><strong>Problem:</strong> Paid but subscription not active</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Wait for blockchain confirmations (varies by coin)</li>
                <li>Check NowPayments transaction status</li>
                <li>Contact support with payment ID if delayed</li>
                <li>Confirmations can take 10-60 minutes</li>
            </ul>
        </li>
    </ul>
    
    <h4>Multiplier Not Applied</h4>
    <ul>
        <li><strong>Problem:</strong> Points not boosted by subscription</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Verify subscription status is "Active"</li>
                <li>Multiplier applies to new points only</li>
                <li>Check expiration date</li>
                <li>Refresh dashboard to see updates</li>
            </ul>
        </li>
    </ul>
    
    <h3>9.5 Technical Issues</h3>
    
    <h4>Dashboard Not Loading</h4>
    <ul>
        <li><strong>Problem:</strong> Blank page or errors</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Clear browser cache</li>
                <li>Try incognito/private mode</li>
                <li>Update to latest browser version</li>
                <li>Check internet connection</li>
                <li>Try different browser</li>
            </ul>
        </li>
    </ul>
    
    <h4>Maintenance Mode</h4>
    <ul>
        <li><strong>Problem:</strong> Platform unavailable message</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>Platform under maintenance</li>
                <li>Wait for countdown timer</li>
                <li>Check Telegram for updates</li>
                <li>Login still available during maintenance</li>
            </ul>
        </li>
    </ul>
    
    <h4>PWA Installation Failed</h4>
    <ul>
        <li><strong>Problem:</strong> Cannot install as app</li>
        <li><strong>Solution:</strong>
            <ul>
                <li>HTTPS required for PWA</li>
                <li>Use supported browser (Chrome, Safari, Edge)</li>
                <li>Look for install prompt in address bar</li>
                <li>iOS: Use Safari share menu → Add to Home Screen</li>
            </ul>
        </li>
    </ul>
</div>

<!-- CHAPTER 10: FAQ -->
<div class="section">
    <h2>10. Frequently Asked Questions</h2>
    
    <h3>10.1 Account & Registration</h3>
    
    <h4>Q: Do I need an invite code to join?</h4>
    <p>A: No, you can bypass the invite requirement by purchasing any subscription tier during registration. Alternatively, get a free invite code from an existing member.</p>
    
    <h4>Q: Can I change my username?</h4>
    <p>A: Yes! Go to Settings → Account Settings, enter a new username and your 2FA code. All your data (nodes, referrals, rewards) automatically updates with the new username.</p>
    
    <h4>Q: What if I forget my password?</h4>
    <p>A: Use the "Forgot Password" link on the login page. You'll need your username and 2FA code to reset your password.</p>
    
    <h4>Q: Is my email address visible to others?</h4>
    <p>A: No, email addresses are kept private and used only for platform communications.</p>
    
    <h3>10.2 Nodes & Monitoring</h3>
    
    <h4>Q: How many nodes can I register?</h4>
    <p>A: There's no hard limit, but each node must have a unique IP:Port combination across the entire platform.</p>
    
    <h4>Q: Can I run multiple nodes on one IP address?</h4>
    <p>A: Yes, as long as each uses a different port number.</p>
    
    <h4>Q: What does "flagged" status mean?</h4>
    <p>A: Admins can flag problematic nodes (fraudulent, misconfigured, etc.). Flagged nodes don't earn points. Contact support if your node was flagged incorrectly.</p>
    
    <h4>Q: How often are nodes checked?</h4>
    <p>A: Every 30 seconds via full Bitcoin protocol P2P handshake.</p>
    
    <h4>Q: What uptime percentage should I aim for?</h4>
    <p>A: 95%+ is excellent. Higher uptime means more uptime bonus points!</p>
    
    <h3>10.3 Rewards & Payments</h3>
    
    <h4>Q: When do I get paid?</h4>
    <p>A: Payouts are processed manually by administrators. Check Telegram for payout announcements. Pending rewards accumulate until next payout.</p>
    
    <h4>Q: How is the pool balance determined?</h4>
    <p>A: Administrators manage the pool based on ecosystem funding, donations, and platform sustainability. Pool size varies over time.</p>
    
    <h4>Q: Can I earn without a subscription?</h4>
    <p>A: Yes! Free tier operators earn rewards with a 1.0x multiplier. Subscriptions boost earnings but aren't required.</p>
    
    <h4>Q: What's the difference between pending rewards and airdrops?</h4>
    <p>A: Pending rewards come from pool distribution based on points. Airdrops are fixed daily amounts for subscribers only.</p>
    
    <h4>Q: Why did my points reset to zero?</h4>
    <p>A: Points reset every 24 hours after reward distribution. This is normal - you start fresh each cycle.</p>
    
    <h3>10.4 Subscriptions</h3>
    
    <h4>Q: Can I upgrade my subscription mid-month?</h4>
    <p>A: Yes! Purchase a higher tier anytime. The new benefits activate immediately.</p>
    
    <h4>Q: What happens when my subscription expires?</h4>
    <p>A: You revert to free tier. Points multiplier goes back to 1.0x, and you lose access to daily airdrops.</p>
    
    <h4>Q: Are subscriptions refundable?</h4>
    <p>A: Cryptocurrency payments are non-refundable due to blockchain finality. Ensure you select the correct tier before paying.</p>
    
    <h4>Q: Can I transfer my subscription to another account?</h4>
    <p>A: No, subscriptions are non-transferable and tied to your specific account.</p>
    
    <h3>10.5 Referrals</h3>
    
    <h4>Q: How do I get my invite code?</h4>
    <p>A: Go to Referrals page in your dashboard. Your unique invite code is displayed at the top.</p>
    
    <h4>Q: How much do I earn from referrals?</h4>
    <p>A: 10% of all points your referrals earn. This is a bonus added to your total, not taken from them.</p>
    
    <h4>Q: Do I earn from my referrals' referrals?</h4>
    <p>A: No, it's a single-level system. You only earn from your direct referrals.</p>
    
    <h4>Q: Can I change my referrer?</h4>
    <p>A: No, the referrer is set at registration and cannot be changed.</p>
    
    <h3>10.6 Security</h3>
    
    <h4>Q: Is 2FA mandatory?</h4>
    <p>A: Not for basic account access, but required for security-critical operations like node registration, password changes, and airdrop claims.</p>
    
    <h4>Q: I lost my 2FA device. What do I do?</h4>
    <p>A: Use your backup codes to log in and re-enable 2FA with a new device. If you lost backup codes too, contact support via Telegram.</p>
    
    <h4>Q: Can I use SMS for 2FA?</h4>
    <p>A: No, INOP uses TOTP (Time-based One-Time Password) via authenticator apps only. SMS is less secure.</p>
    
    <h4>Q: How secure is my wallet address?</h4>
    <p>A: Wallet addresses are stored in Redis database with appropriate security measures. Only admins can view addresses for payout processing.</p>
    
    <h3>10.7 Technical</h3>
    
    <h4>Q: What blockchain is Interchained based on?</h4>
    <p>A: Interchained is a Bitcoin fork with enhanced features and its own independent blockchain.</p>
    
    <h4>Q: Can I use this on mobile?</h4>
    <p>A: Yes! INOP is fully responsive and has PWA support. Install it on iOS/Android for an app-like experience.</p>
    
    <h4>Q: What browsers are supported?</h4>
    <p>A: All modern browsers: Chrome, Firefox, Safari, Edge. Chrome/Safari recommended for best PWA experience.</p>
    
    <h4>Q: Is there an API for developers?</h4>
    <p>A: Yes, see the Developer Guide PDF for comprehensive API documentation.</p>
    
    <h4>Q: Where is my data stored?</h4>
    <p>A: All data is stored in Redis (in-memory database) with RDB/AOF persistence for reliability.</p>
</div>

<!-- FOOTER -->
<div class="footer">
    <h3>Need More Help?</h3>
    <p>
        <strong>Telegram Community:</strong> https://t.me/Interchained<br>
        <strong>Official Website:</strong> https://interchained.org<br>
        <strong>INOP Platform:</strong> https://earn.interchained.org<br>
        <strong>Documentation:</strong> https://earn.interchained.org/resources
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
    
    output_path = os.path.join(output_dir, "USER_GUIDE.pdf")
    
    print("📄 Generating User Guide PDF...")
    HTML(string=content).write_pdf(output_path)
    print(f"✅ User Guide generated: {output_path}")
    
    # Get file size
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"📊 File size: {size_mb:.2f} MB")

if __name__ == "__main__":
    generate_pdf()
