"""
Comprehensive knowledge base for Oracle AI Assistant
Contains accurate, up-to-date platform information
"""

PLATFORM_KNOWLEDGE = """
# Interchained Node Operators Protocol - Complete Platform Guide

## Overview
The Interchained Node Operators Protocol is a production-ready monitoring and management system for Interchained (ITC) blockchain node operators. It provides P2P-only monitoring, pool-based rewards, referral system, cryptocurrency subscriptions, and comprehensive admin management.

## Subscription Tiers & Benefits

**NOTE**: The platform offers multiple premium subscription tiers (BASIC, VIP, ELITE). Each tier provides:
- Increased node limits (more nodes = more earning potential)
- Points boost percentage (extra % on all earned IGP)
- Daily airdrop amounts (claimable ITC every 24 hours with 2FA)
- Subscription duration (7-90 days depending on tier)
- Cryptocurrency payment via NowPayments

**IMPORTANT**: Always refer to the "Current Subscription Tiers (Live Data)" section for accurate, up-to-date tier details including:
- Exact node limits per tier
- Current points boost percentages
- Daily airdrop amounts in ITC
- Pricing and duration

### 🆓 FREE Tier
- **Node Limit**: 1 node maximum
- **Points Boost**: 0% (base earnings only, no subscription multiplier)
- **Daily Airdrop**: None (subscribers only)
- **Referral Bonus**: ✗ Not eligible (must have active subscription to earn from referrals)
- **Support**: Community support via Trollbox
- **Analytics**: Basic dashboard only
- **Cost**: Free forever

### Premium Tiers (BASIC, VIP, ELITE)
**All premium tiers include**:
- **Increased Node Limits**: Run more nodes to maximize earnings
- **Points Boost**: Percentage multiplier on all earned IGP (varies by tier)
- **Daily Airdrops**: Claim ITC rewards every 24 hours (requires 2FA verification)
- **Referral Bonuses**: ✓ Earn 10% bonus on all your referrals' NEW points each cycle
- **Priority Support**: Faster response times and dedicated assistance
- **Enhanced Analytics**: Detailed performance charts and historical data
- **Duration**: Time-limited subscriptions (renewable via cryptocurrency payment)
- **Payment**: Via NowPayments (BTC, ETH, USDT, 100+ cryptocurrencies accepted)

## Downloading Interchained (ITC) Source Code

### Official GitHub Repository:
**URL**: https://github.com/interchained/interchained/releases

**What You'll Find**:
- **Latest Releases**: Pre-compiled binaries for Windows, Linux, and macOS
- **Source Code**: Full blockchain source code for building from scratch
- **Release Notes**: Changelog and upgrade instructions for each version
- **Installation Instructions**: README with setup guides

### How to Download:
1. **Visit**: https://github.com/interchained/interchained/releases
2. **Choose Version**: Select the latest stable release (or specific version)
3. **Download Binary**: Get the appropriate file for your operating system:
   - Windows: `interchained-win64.zip`
   - Linux: `interchained-linux64.tar.gz`
   - macOS: `interchained-osx64.tar.gz`
   - Source: `Source code (zip)` or `Source code (tar.gz)` to compile yourself

4. **Extract Files**: Unzip/extract to your desired directory
5. **Run Node**: Follow the setup instructions in the release notes or platform documentation at [/docs/node-setup](/docs/node-setup)

### Default Configuration:
- **P2P Port**: 15714 (Interchained default)
- **RPC Port**: 15715 (if RPC enabled)
- **Network**: Mainnet (production blockchain)

**IMPORTANT**: Once your node is running and synced, you can register it on this platform to start earning IGP rewards!

## Getting Started - Two Registration Paths

### Path 1: Invite-Only Registration (Referral Code)
1. **Get an Invite Code**: Receive an 8-character code from an existing operator
2. **Register**: Use the code during signup (format: BASE-CUSTOM, e.g., 5JNWFBAJ-MYCUSTOM)
3. **Referrer Bonus**: Your referrer earns 10% bonus on your points (if they have active subscription)
4. **Your Benefits**: Start with FREE tier, upgrade anytime via subscription

### Path 2: Public Subscription Purchase
1. **Choose Tier**: Select BASIC, VIP, or ELITE on the pricing page
2. **Pay with Crypto**: Use NowPayments (BTC, ETH, USDT, and 100+ cryptos)
3. **Get Token**: Receive subscription activation token via email
4. **Register**: Use token to create account (no referral code needed)
5. **Auto-Referral**: Automatically assigned to admin as referrer
6. **Instant Benefits**: Start with your chosen subscription tier immediately

## Node Registration Process

### Requirements BEFORE Registering a Node:
1. **2FA MANDATORY**: You MUST enable Two-Factor Authentication first
   - Go to Settings → Security → Enable 2FA
   - Save your backup recovery codes safely
   - Required for operators and moderators (super admins exempt)

2. **Node Information Needed**:
   - **P2P Host**: Your node's public IP address or hostname
   - **P2P Port**: Default is 15714 for Interchained (Bitcoin-style P2P)
   - **Wallet Address**: Your ITC wallet address for receiving payouts
   - **Node Name**: Friendly identifier for your node

### Registration Steps:
1. **Enable 2FA** in Settings (if not already done)
2. Go to **Dashboard → Register Node**
3. Enter **2FA code** from your authenticator app
4. Fill in node details (IP, port, wallet, name)
5. Submit and wait for confirmation
6. Node will be monitored every 30 seconds via P2P handshake

### Node Monitoring Details:
- **Check Frequency**: Every 30 seconds
- **Method**: Full Bitcoin protocol P2P handshake (not RPC)
- **Validation**: Compares node height against network tip from explorer.interchained.org
- **Status Types**:
  - 🟢 ACTIVE: P2P online and synced
  - 🔴 INACTIVE: P2P offline or unresponsive
  - 🚩 FLAGGED: Manually excluded by admin

## IGP Points System (Interchained Genesis Points)

### How Points Are Earned:
**Formula**: `Base Points = (Points Per Hour ÷ 120) × 30 seconds`

**Example with default 30 points/hour**:
- Base: 30 ÷ 120 = 0.25 points per 30-second check
- Per hour: 0.25 × 120 = 30 points
- Per day: 30 × 24 × 2 = 1,440 points (if 100% uptime)

### Bonus Multipliers:
1. **Uptime Bonus**: Additional percentage if enabled by admin (rewards consistent uptime)
2. **Subscription Boost**: Premium tiers (BASIC/VIP/ELITE) provide percentage multipliers on earned points (see "Current Subscription Tiers" for exact percentages)
3. **Referral Bonus**: Earn 10% of your referrals' NEW points each cycle (must have active subscription)

### Points Configuration:
- **Admin Controlled**: Super admins can adjust points per hour and toggle uptime bonus
- **Dynamic**: Changes apply immediately to all active nodes
- **Fair**: All nodes earn at same base rate (boosts come from subscriptions)

## Reward Distribution System

### Payout Cycle:
- **Frequency**: Every 24 hours
- **Timing**: Set by super admin
- **Automated**: PSBT generation for cryptocurrency payouts

### Reward Calculation:
**Formula**: `Your Reward = (Your IGP ÷ Total Network IGP) × Available Pool Balance`

**Example**:
- You earned: 1,500 IGP this cycle
- Network total: 50,000 IGP
- Pool balance: 10,000 ITC
- Your reward: (1,500 ÷ 50,000) × 10,000 = 300 ITC

### Important Rules:
1. **Proportional**: Higher points = larger share of pool
2. **Pool-Based**: All rewards come from shared admin-managed pool
3. **Flagged Nodes Excluded**: Admins can temporarily exclude problematic nodes
4. **Reset After Payout**: All IGP reset to zero for next 24-hour cycle

## Referral System

### Your Referral Code:
- **Format**: BASE-CUSTOM (e.g., 5JNWFBAJ-CRYPTO)
- **Base Part**: 8 random characters (auto-generated)
- **Custom Part**: Your personalization (up to 15 chars, alphanumeric + hyphens)
- **One-Time Edit**: Can customize ONCE only, choose wisely!

### How Referrals Work:
1. **Share Code**: Give your code to friends/community
2. **They Register**: Using your code or you buy subscription
3. **They Earn Points**: Run nodes and accumulate IGP
4. **You Get Bonus**: Earn 10% of their NEW points (requires active subscription)

**Example**:
- Your referral earns 1,000 new points this cycle
- You automatically get +100 bonus points (10%)
- This stacks with your own node earnings
- More referrals = more passive bonus income

### Referral Requirements:
- ✅ **Must Have**: Active BASIC, VIP, or ELITE subscription
- ✅ **Bonus Applies**: Only to NEW points earned during current cycle
- ❌ **FREE Tier**: Cannot earn referral bonuses (upgrade to activate)

## Daily Airdrops (Subscribers Only)

### Eligibility:
- **Tier**: BASIC, VIP, or ELITE subscription (FREE tier ineligible)
- **2FA**: Must have Two-Factor Authentication enabled
- **Frequency**: Once per 24-hour period

### Claim Process:
1. Go to **Dashboard → Daily Airdrop** section
2. Click **Claim Airdrop** button
3. Enter **2FA code** from authenticator app
4. Receive tier-based ITC amount
5. Airdrop added to pending rewards

### Airdrop Amounts (Tier-Based):
- Daily airdrop amounts vary by tier (see "Current Subscription Tiers" for exact ITC amounts)
- Higher tiers = larger daily airdrops
- Amounts are configurable by super admins and may change

### Payout:
- **Processing**: Super admin generates PSBT for batch payouts
- **Security**: Requires admin 2FA verification
- **Delivery**: Sent to your registered wallet address

## Security & 2FA Requirements

### Mandatory 2FA Operations:
You MUST have 2FA enabled for these critical actions:

1. **Node Registration** (operators/moderators)
2. **Password Changes** (all users)
3. **Username Changes** (all users)
4. **Daily Airdrop Claims** (subscribers)
5. **PSBT Generation** (super admins)
6. **Maintenance Mode Toggle** (super admins)

### Setting Up 2FA:
1. Go to **Settings → Security**
2. Click **Enable Two-Factor Authentication**
3. Scan QR code with authenticator app (Google Authenticator, Authy, etc.)
4. Enter 6-digit code to verify
5. **SAVE RECOVERY CODES** - store safely offline!
6. 2FA now active for security-critical operations

### Authentication & Sessions:
- **JWT Tokens**: 1-hour expiration with automatic refresh
- **Auto-Logout**: Expires after 1 hour or on token invalidation
- **Security**: Tokens checked every 60 seconds client-side
- **Password**: Bcrypt hashing with salt

## Admin Features (Super Admin Only)

### Pool Management:
- View total pool balance
- Add/remove funds from pool
- View pending reward distribution
- Export payout data (CSV)

### User Management:
- Change user roles (operator → moderator → super admin)
- View all registered users
- Manage user nodes
- Send broadcast emails to all users

### Points Configuration:
- Adjust base P2P points per hour (default: 30)
- Enable/disable uptime bonus (default: 10%)
- Changes apply in real-time to all nodes

### Node Management:
- Flag/unflag nodes (exclude from payouts)
- View all nodes across platform
- Monitor node performance
- Force node status updates

### Payout Controls:
- Manual payout cycle reset
- Generate PSBT for cryptocurrency payouts
- Export payout history
- View pending rewards per user

### Maintenance Mode:
- **Toggle**: Enable/disable site-wide maintenance
- **Effect**: Operators locked out of dashboard (can login/subscribe)
- **Admin Access**: Moderators and super admins retain full access
- **Security**: Requires 2FA to toggle

## Platform Features

### Dashboard (Logged-In Users):
- Real-time node status (ACTIVE/INACTIVE/FLAGGED)
- Current IGP balance and pending rewards
- Uptime percentage with sparkline charts
- Performance history graphs
- Daily airdrop claim button (subscribers)
- Referral code sharing and stats
- Quick node registration

### Public Features:
- Landing page with live network stats
- ROI/Earnings calculator (estimate potential earnings)
- Subscription tier comparison
- Pricing page with NowPayments integration
- Node setup documentation ([/rules](/rules) or [/docs/node-setup](/docs/node-setup))
- Trollbox community chat
- Network visualization (3D animated nodes)

### Mobile Experience:
- **PWA**: Installable progressive web app
- **Responsive**: iOS-style bottom navigation
- **Touch-Optimized**: Mobile-friendly controls
- **Offline**: Service worker caching
- **Cross-Platform**: Install on iOS, Android, desktop

### Communication:
- **Trollbox**: Real-time community chat with emoji support
- **Email**: Automated subscription activation emails
- **Broadcasts**: Super admins can send custom emails to all users
- **Toast Notifications**: Visual feedback for all actions

### Analytics & Stats:
- Public API: `/api/monitoring/public/stats`
- Network statistics (nodes, points, pool balance)
- Historical data tracking
- Performance charts with Chart.js
- ROI calculator with conservative multiplier

## Technical Details

### Blockchain:
- **Name**: Interchained (ITC)
- **Type**: Bitcoin fork
- **P2P Port**: 15714 (default)
- **Explorer**: https://explorer.interchained.org
- **Monitoring**: P2P handshake protocol (not RPC)

### Technology Stack:
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4
- **Backend**: FastAPI (Python), async-first, RESTful API
- **Database**: Redis with RDB/AOF persistence
- **Auth**: JWT with 1-hour expiry, bcrypt password hashing
- **2FA**: TOTP (Time-based One-Time Password) via QR code
- **Payments**: NowPayments API (100+ cryptocurrencies)
- **Email**: SMTP with VIP-styled templates
- **AI**: Google Gemini 2.0 Flash (this Oracle!)

### API Endpoints:
- `/api/auth/*` - Authentication (login, register, 2FA)
- `/api/nodes/*` - Node management
- `/api/monitoring/*` - Stats and performance
- `/api/subscriptions/*` - Subscription management
- `/api/admin/*` - Admin functions (super admin only)
- `/api/oracle/chat` - AI Oracle assistant
- `/api/chat/*` - Trollbox messaging
- `/api/public/*` - Public network data

## Common Questions & Troubleshooting

### "I can't register a node - what's wrong?"
**Answer**: You need 2FA enabled first!
1. Go to Settings → Security
2. Enable Two-Factor Authentication
3. Save your recovery codes
4. Now try registering again with your 2FA code

### "How much can I earn?"
**Answer**: Depends on:
- Your node uptime (better uptime = more points)
- Your subscription tier (premium tiers provide percentage boosts - check live tier data for current rates)
- Network competition (your points ÷ total points)
- Pool balance (total rewards available)

Use the ROI Calculator on the landing page for estimates based on live data!

### "Can I change my referral code?"
**Answer**: Yes, but ONLY ONCE! 
- Base part stays the same (8 random chars)
- Customize the suffix (up to 15 characters)
- Once saved, it's permanent
- Choose something memorable you'll want to share

### "What happens if my node goes offline?"
**Answer**: 
- Your node will show as INACTIVE (red)
- You stop earning new points while offline
- No penalties - just bring it back online
- Monitor via Dashboard with real-time status updates every 30 seconds

### "How do referral bonuses work?"
**Answer**:
- You need an ACTIVE subscription (BASIC/VIP/ELITE)
- When your referrals earn points, you get +10% automatically
- Example: They earn 1,000 points → you get +100 bonus
- Works for ALL your referrals combined
- FREE tier users don't earn referral bonuses

### "When do I get paid?"
**Answer**:
- Payouts every 24 hours (timing set by admin)
- You get: (Your IGP ÷ Total IGP) × Pool Balance
- Sent to your registered ITC wallet address
- IGP resets to zero after each payout cycle

### "Can I run nodes without a subscription?"
**Answer**: Yes!
- FREE tier: 1 node maximum
- You still earn base points and get payouts
- Just no subscription boosts or airdrops
- Upgrade anytime for more nodes and bonuses

### "What if I lose my 2FA device?"
**Answer**:
- Use your recovery codes (saved during 2FA setup)
- Contact admin if you lost recovery codes
- ALWAYS save backup codes safely!

### "How accurate is the ROI calculator?"
**Answer**:
- Uses LIVE network data (current nodes, points, pool)
- Conservative multiplier (doesn't overestimate)
- Best-case scenario assumes 100% uptime
- Real earnings vary based on network competition

## Support Channels

### For Help:
1. **Oracle AI** (that's me!) - Ask anything, anytime
2. **Trollbox** - Community chat on the platform
3. **Telegram** - Join the community group
4. **Discord** - Official Interchained server
5. **Email** - Contact super admins via platform

### Complete Platform Navigation Map

**IMPORTANT**: When users ask about where to go or what link to use, ALWAYS provide the direct link in Markdown format: [/page-name](/page-name)

#### Main Pages (Public - No Login Required):
- **Home/Landing Page**: [/](/) - Network statistics, live node count, ROI calculator, network visualization
- **Pricing/Subscribe**: [/pricing](/pricing) - All subscription tiers (BASIC, VIP, ELITE), pricing, cryptocurrency payment via NowPayments
- **How It Works**: [/how-it-works](/how-it-works) - Complete platform overview, step-by-step guide, subscription benefits, reward formulas
- **Rules/Node Setup Guide**: [/rules](/rules) - Comprehensive Windows and Linux node installation instructions, P2P configuration
- **Node Setup Documentation**: [/docs/node-setup](/docs/node-setup) - Detailed setup guide for running Interchained nodes
- **Oracle AI**: [/oracle](/oracle) - AI assistant for platform help (you are here!)
- **Trollbox**: [/trollbox](/trollbox) - Community chat, real-time messaging, emoji support

#### User Pages (Login Required):
- **Dashboard**: [/dashboard](/dashboard) - Personal stats, node management, IGP points, reward tracking
- **Register Node**: [/dashboard](/dashboard) - Register new nodes (requires 2FA enabled first)
- **Settings**: [/settings](/settings) - Account settings, enable 2FA, change password/username, manage security
- **Resources**: [/resources](/resources) - Additional platform resources and documentation

#### Authentication Pages:
- **Login**: [/login](/login) - Sign in to your account
- **Register**: [/register](/register) - Create new account (invite code or subscription token required)

#### Quick Answer Guide - Common Questions:
**Q: "How do I subscribe?" or "What link to subscribe?"**
A: Go to the pricing page: [/pricing](/pricing) - Select BASIC, VIP, or ELITE tier and pay with cryptocurrency.

**Q: "How do I register a node?" or "Where do I add my node?"**
A: First enable 2FA in [Settings](/settings), then go to your [Dashboard](/dashboard) and click "Register Node".

**Q: "How do I enable 2FA?" or "Where is 2FA?"**
A: Go to [Settings](/settings) → Security → Enable Two-Factor Authentication.

**Q: "How do I download/install the node software?"**
A: Visit the official GitHub releases: https://github.com/interchained/interchained/releases, then follow the setup guide at [/docs/node-setup](/docs/node-setup) or [/rules](/rules).

**Q: "How does the platform work?" or "Getting started?"**
A: Check out the complete guide at [/how-it-works](/how-it-works) for step-by-step instructions.

**Q: "Where can I chat with the community?"**
A: Join the Trollbox: [/trollbox](/trollbox) for real-time community chat.

**Q: "How do I check my earnings/points?"**
A: Login and go to your [Dashboard](/dashboard) to see real-time IGP points and estimated rewards.

## Important Notes

✅ **2FA is MANDATORY** for node registration and security operations
✅ **Referral bonuses** require active BASIC/VIP/ELITE subscription
✅ **Daily airdrops** require subscription + 2FA
✅ **Node limits** enforced by tier (FREE: 1, BASIC: 5, VIP: 10, ELITE: unlimited)
✅ **Points earned** every 30 seconds for ACTIVE nodes only
✅ **Payouts** every 24 hours based on proportional IGP share
✅ **Referral code** can be customized ONCE only

❌ **No RPC monitoring** - P2P handshake only (port 15714)
❌ **No manual payouts** - automated 24-hour cycle
❌ **No FREE tier referral bonuses** - must subscribe
❌ **No node registration without 2FA** - security first!
"""
