"""
ITC Project Technical Knowledge Base for Oracle AI

This module contains condensed technical documentation about Interchained (ITC)
that gets injected into Oracle AI responses when relevant topics are detected.

This is SUPPLEMENTAL knowledge that extends (not replaces) the core INOP platform knowledge.

Updated with INTERCHAINED_WHITEPAPER_v1.0.md content - The full ecosystem blueprint.
"""

ITC_KNOWLEDGE_BASE = {
    "ecosystem_overview": {
        "keywords": [
            "interchained", "ecosystem", "what is interchained", "about interchained",
            "itc ecosystem", "digital nation", "products", "platform", "overview",
            "full stack", "vertical integration", "explain interchained"
        ],
        "content": """
## The Interchained Ecosystem - A 10-Year Blueprint

Interchained is building a **full-stack decentralized digital nation** — an interoperable ecosystem of blockchain infrastructure, creator monetization, fundraising engines, compute services, and governance systems.

### Complete Product Suite

| Product | Function |
|---------|----------|
| **ITC** | Bitcoin-class Layer-1 with Yespower mining and 30-second blocks |
| **ITSL** | Native on-chain token subsystem for asset issuance |
| **iNEWS** | Creator economy powered by USDx + iFUND LaunchPad |
| **iFUND** | Permissionless multi-chain fundraising engine |
| **iNOP** | Node Operators Protocol for decentralized infrastructure |
| **iHOST** | Web hosting and compute paid entirely in crypto |
| **iHUB** | Global ambassador network (359+ members) |
| **iBake** | Yield layer for ITC and wITC staking |
| **iBridge** | BSC bridge for cross-chain wITC liquidity |
| **Elara Wallet** | Non-custodial mobile wallet for the ecosystem |
| **IGP** | Governance Protocol binding everything together |

### Current Traction

- 275+ active users
- 359 ambassadors globally
- $50,000+ USDx transaction volume
- 22 supported cryptocurrencies
- 65+ exchanges aggregated for market data

### Core Philosophy

Interchained embodies the principles Satoshi outlined:
- **Open access** to financial tools
- **Self-sovereignty** through cryptography
- **Decentralized consensus** over centralized trust
- **Resistance** to censorship and platform dependency

The mission: Build a sovereign crypto ecosystem where creators, founders, communities, and operators **earn, own, and govern** everything they help build.
"""
    },

    "itc_blockchain": {
        "keywords": [
            "layer 1", "l1", "blockchain", "yespower", "dgw", "difficulty",
            "block time", "30 seconds", "consensus", "segwit", "psbt",
            "tail emission", "supply", "monetary policy", "witc", "wrapped"
        ],
        "content": """
## The ITC Layer-1 Blockchain

Interchained (ITC) is a next-generation Layer-1 blockchain engineered for long-term sustainability, fairness, and real-world reliability.

### Technical Foundation

Built on a modernized Bitcoin-Core foundation with:
- **SegWit** — Segregated Witness for transaction malleability fix
- **Versionbits** — Soft fork deployment mechanism
- **Hardened consensus logic** — Battle-tested UTXO model
- **PSBT support** — Partially Signed Bitcoin Transactions for hardware wallets

### Yespower Proof-of-Work

ITC uses **Yespower**, a CPU-friendly, ASIC-resistant mining algorithm:

| Advantage | Benefit |
|-----------|---------|
| ASIC Resistance | Keeps mining fair and community-driven |
| Global Accessibility | Can be mined on everyday computers |
| Energy Efficiency | Reasonable power requirements |
| Decentralization | Prevents hardware monopolies |

### DGW-Nova Difficulty Algorithm

**Dark Gravity Wave Nova** is a custom difficulty system designed to:
- Stabilize block times (~30 seconds)
- Resist timestamp abuse and manipulation
- Handle extreme hash-rate volatility without chain stalls
- Retarget every block using weighted averages

### Monetary Policy

| Parameter | Value |
|-----------|-------|
| **Main Emission** | 1,100,000 ITC (capped) |
| **Tail Emission** | 0.10301990 ITC per block (~6 coins/day) |
| **Block Time** | ~30 seconds |
| **Supply Model** | Scarce main supply + perpetual security incentive |

The tail emission ensures perpetual miner and node operator rewards without runaway inflation.

### Cross-Chain: wITC on BSC

**Wrapped ITC (wITC)** is deployed on Binance Smart Chain, enabling:
- Cross-chain accessibility via iBridge
- DEX liquidity on PancakeSwap
- Broader DeFi integration
"""
    },

    "itsl_tokens": {
        "keywords": [
            "itsl", "token subsystem", "native tokens", "token layer",
            "create", "transfer", "approve", "burn", "mint", "allowance",
            "buildtokenmsg", "signature", "deterministic"
        ],
        "content": """
## The Interchained Token Subsystem Layer (ITSL)

ITSL introduces **native, Bitcoin-compatible token functionality** directly into the Interchained protocol without requiring sidechains or external smart contract platforms.

### Key Features

- **First-class tokens** — Operations validated alongside regular transactions
- **Deterministic messages** — Signatures portable across implementations
- **On-chain governance fees** — Built-in economic incentives
- **Hardware wallet compatible** — Sign offline with PSBT

### Supported Operations

| Operation | Function |
|-----------|----------|
| CREATE | Issue new fungible tokens |
| TRANSFER | Move tokens between wallets |
| APPROVE | Delegate spending rights |
| TRANSFERFROM | Spend on behalf of another wallet |
| INCREASE_ALLOWANCE | Add to spending limit |
| DECREASE_ALLOWANCE | Reduce spending limit |
| BURN | Permanently remove tokens |
| MINT | Create additional supply (if authorized) |

### Signature Security

Every token operation is:
1. Hashed using `BuildTokenMsg` for deterministic message generation
2. Signed with the originator's private key
3. Verified by network consensus before ledger inclusion
4. Permanently recorded on-chain for auditability

### Advantages Over Smart Contracts

| ITSL | Traditional Smart Contracts |
|------|----------------------------|
| Deterministic validation | Complex bytecode execution |
| Lower resource usage | Gas-intensive operations |
| Hardware wallet ready | Often incompatible |
| No virtual machine needed | Requires EVM/WASM |

ITSL offers a leaner approach: tokens are handled via deterministic operations rather than contract bytecode.
"""
    },

    "inews_platform": {
        "keywords": [
            "inews", "creator", "content", "monetization", "usdx", "premium",
            "subscription", "views", "earn", "creator economy", "market intelligence",
            "oracle ai", "threads", "trollbox"
        ],
        "content": """
## iNEWS — Creator Economy + USDx Bank

**URL:** earn.interchained.org/news

iNEWS is the creator economy platform powering content monetization, market intelligence, and the USDx wallet system.

### Features

- **Content Monetization** — Earn $0.01337 per unique view
- **Premium Subscriptions** — $3.99/month or $19.99/year
- **Market Intelligence** — Real-time data from 65+ exchanges for 50 coins
- **Oracle AI** — Intelligent assistant powered by AI
- **Threads** — Reddit-style micro-communities
- **Trollbox** — Real-time community chat

### USDx Currency

- Platform-native wallet currency (1 USDx ≈ $1 USD)
- Used for subscriptions, hosting, withdrawals, internal transactions
- Deposited via 22 cryptocurrencies through payment integration
- Withdrawable via OTC PSBT transactions

### Premium Benefits

- 1.5x earnings multiplier
- 5 AI-generated blog posts per day
- Unlimited Oracle AI queries
- Instant withdrawals
- 20.74 USDx welcome quest bonus
"""
    },

    "ifund_launchpad": {
        "keywords": [
            "ifund", "launchpad", "fundraising", "crowdfunding", "kickstarter",
            "iusd", "contribute", "project", "kyc", "creator dashboard",
            "soft cap", "hard cap", "referral"
        ],
        "content": """
## iFUND — Decentralized Fundraising Engine

**URL:** earn.interchained.org/launchpad

iFUND is a permissionless Kickstarter-style fundraising platform for crypto projects.

### For Creators

- KYC-verified project creation
- Multi-tier token pricing (early bird, regular, premium)
- Soft cap and hard cap funding goals
- Built-in referral system with custom payout rates
- Real-time contribution tracking
- CSV exports for tax compliance

### For Contributors

- Contribute using 22 cryptocurrencies
- Automatic iUSD conversion at market rates
- Transparent 3% platform fee (charged on top)
- Real-time token allocation across pricing tiers
- Partial fill technology — only pay for tokens received

### Platform Economics

| Fee | Rate |
|-----|------|
| Contributor Fee | 3% on top of contribution |
| Creator Redemption Fee | 15% when withdrawing raised funds |

### iUSD Currency

- **Separate from USDx** — Used exclusively for iFUND contributions
- Minted through verified payment invoices
- 1:1 stable USD equivalence
- Cannot be purchased on exchanges or swapped with USDx
"""
    },

    "inop_nodes": {
        "keywords": [
            "inop", "node operator", "nodes", "p2p", "health monitoring",
            "igp", "genesis points", "reward", "seed node", "managed node",
            "community node", "multiplier", "subscription tier"
        ],
        "content": """
## iNOP — Node Operators Protocol

**URL:** earn.interchained.org/inop

iNOP is the decentralized infrastructure management system for blockchain node operations.

### Features

- Node registration and management
- P2P health monitoring every ~45 seconds
- Performance tracking via IGP (Interchained Genesis Points)
- Automatic daily reward distribution
- Subscription-based earnings multipliers

### Node Types

| Type | Description |
|------|-------------|
| Seed Nodes | Core network infrastructure |
| Managed Nodes | Platform-hosted |
| Community Nodes | Operated by individuals |

### Reward Multipliers

| Tier | Multiplier |
|------|------------|
| Free | 1x (base rate) |
| Premium | 1.5x (50% bonus) |
| Elite | 9x (800% bonus) |

### 2035 Target

**30,000+ active nodes** securing the global Interchained network.
"""
    },

    "ihost_hosting": {
        "keywords": [
            "ihost", "hosting", "vps", "server", "compute", "deploy",
            "digitalocean", "cloud", "ssh", "auto-billing"
        ],
        "content": """
## iHOST — Crypto-Powered Hosting

**URL:** earn.interchained.org/hosting

iHOST is a fully autonomous hosting and compute platform paid entirely in crypto.

### Features

- Automated VPS provisioning via cloud infrastructure
- Multiple server configurations (CPU, RAM, storage)
- Instant deployment (minutes, not hours)
- Root access with SSH key management
- Auto-billing in USDx

### Security

- **Mandatory 2FA** for all hosting operations
- Account freeze protection
- Atomic balance deductions

### Payment Options

- USDx (platform currency)
- ITC (native coin)
- USDT (stablecoin)
"""
    },

    "igp_governance": {
        "keywords": [
            "igp", "governance", "points", "pbst", "monday", "payout",
            "staking", "ambassador", "guardian", "strategist", "architect",
            "referral bonus", "wigp"
        ],
        "content": """
## The Interchained Governance Protocol (IGP)

IGP is the incentive and coordination layer of the Interchained ecosystem — a decentralized, merit-based governance model designed to reward contribution, align incentives, and scale digital economies.

### Four Core Pillars

1. **Minting** — IGP is earned through contribution, not speculation
2. **Staking** — Lock IGP to preserve governance weight
3. **Payout** — Rewards distributed in ITC via PBST Mondays
4. **Scaling** — Ambassador tiers with referral multipliers

### PBST Mondays — Predictable Distribution

Every week, the ecosystem synchronizes around **PBST (Payout Block Settlement Time)**:
- IGP balances calculated based on minted points
- Rewards paid out in ITC
- Ambassador tiers and referral multipliers applied
- Non-staked IGP resets to zero (fair weekly competition)

### Staking Mechanism

| Rule | Specification |
|------|---------------|
| Lock Period | 1 week |
| Reset Behavior | Non-staked IGP resets; staked IGP preserved |
| Manual Unstake | Available before PBST |

### Ambassador Tiers

- **Ambassador** — Entry level
- **Guardian** — Proven contributor
- **Strategist** — Community leader
- **Architect** — Ecosystem builder

### Referral Economy

- Mint IGP when new users join via referral codes
- Referrers earn **10% bonus** on referred users' points
- Network effects favor builders and connectors
"""
    },

    "tokenomics": {
        "keywords": [
            "tokenomics", "economics", "itc supply", "usdx", "iusd",
            "currency", "token", "deflationary", "inflation", "value"
        ],
        "content": """
## Tokenomics & Economic Model

Interchained operates a multi-token economy with distinct purposes.

### ITC — Layer-1 Currency

| Property | Value |
|----------|-------|
| Main Supply | 1,100,000 ITC |
| Tail Emission | 0.103 ITC/block |
| Block Time | ~30 seconds |
| Mining | Yespower (CPU-friendly) |
| Uses | Fees, governance, treasury, rewards |

ITC is **deflationary** relative to Bitcoin (~5% of BTC supply) while maintaining perpetual security via tail emission.

### wITC — Wrapped ITC on BSC

- 1:1 backed by ITC
- Tradable on PancakeSwap and DEXes
- Enables DeFi participation

### USDx — Creator Token

| Property | Description |
|----------|-------------|
| Pegging | 1 USDx ≈ $1 USD |
| Earning | Platform activity (views, tips, engagement) |
| Spending | Subscriptions, hosting, withdrawals |
| Purchasing | Not purchasable on exchanges |

### iUSD — Fundraising Token

| Property | Description |
|----------|-------------|
| Pegging | 1:1 USD equivalence |
| Minting | Via verified payment invoices only |
| Usage | iFUND LaunchPad contributions exclusively |
| Trading | Not tradable or swappable |

### IGP — Governance Points

| Property | Description |
|----------|-------------|
| Earning | Contribution, referrals, governance participation |
| Staking | Preserves governance weight through resets |
| Payout | Weekly ITC distribution |
| Trading | Non-transferable (future wIGP for trading) |
"""
    },

    "roadmap": {
        "keywords": [
            "roadmap", "future", "plan", "2025", "2026", "2030", "2035",
            "vision", "target", "goal", "expansion", "adoption"
        ],
        "content": """
## The 10-Year Roadmap (2025–2035)

### Years 1–2: Foundation (2025–2026)

- Interchained L1 stable and operational
- Elara Wallet V2 with full feature set
- iNEWS creator monetization live
- iFUND LaunchPad launched
- iNOP node rewards active
- iHOST beta operational
- iHUB restructured (359+ ambassadors)
- IGP governance protocol deployed

### Years 3–4: Adoption (2027–2028)

- 1 million creator accounts
- 5,000 fundraising campaigns completed
- 100 million+ USDx issued
- iHOST powering 5,000+ websites
- 3,000 nodes globally
- wIGP bridge launched

### Years 5–6: Expansion (2029–2030)

- Lightning Network support
- Elara Desktop application
- DAO governance fully operational
- New bridge integrations (Ethereum, Polygon, Solana)
- iNEWS on-chain content registry
- Enterprise iHOST deployments

### Years 7–8: Sovereign Infrastructure (2031–2032)

- Decentralized CDN
- AI compute cluster
- GPU marketplace
- Smart-contract sidechain
- Institutional staking framework

### Years 9–10: Digital Nation (2033–2035)

- Autonomous self-governing economy
- 100,000+ active contributors
- Multi-billion dollar valuation
- Community-owned treasury
- iHUB chapters in 20+ countries

**Interchained becomes a self-governing digital sovereign economy.**
"""
    },

    "other_products": {
        "keywords": [
            "ihub", "ambassador", "ibake", "staking", "yield", "ibridge",
            "bridge", "elara", "wallet", "bsc", "pancakeswap"
        ],
        "content": """
## Additional Ecosystem Products

### iHUB — Global Ambassador Network

**URL:** earn.interchained.org/hub

- **359+ ambassadors** in v1
- **iHUB v2** launching 2026
- Regional leadership chapters worldwide
- IGP-based ranking system
- Weekly earnings distribution
- Referral network with 10% bonus on referred earnings

**2035 Target:** 100,000+ contributors in a global network spanning 20+ countries.

### iBake — Yield Layer for ITC/wITC

**URL:** wallet.interchained.org/bake.html

- Daily baking rewards (200% cap)
- wITC staking on BSC
- Compound interest mechanics
- Transparent reward distribution

### iBridge — BSC Cross-Chain Bridge

**URL:** wallet.interchained.org/wrap.html

- Wrap ITC → wITC for BSC DeFi
- Unwrap wITC → ITC for native chain
- Real-time bridge status
- Secure custody mechanisms

### Elara Wallet — Non-Custodial Power Wallet

**URL:** elarawallet.com

Supported Assets:
- ITC (Interchained)
- BTC (Bitcoin)
- wITC (Wrapped ITC on BSC)

Features:
- Non-custodial architecture (you own your keys)
- PSBT signing for hardware wallet compatibility
- Multi-UTXO discovery
- Built-in baking integration
- BSC ↔ ITC bridge access
- Privacy proxy mode
"""
    },

    "about_oracle": {
        "keywords": [
            "oracle", "ai assistant", "origin story", "who are you", "what is oracle",
            "tell me about", "interchained story", "mission", "vision", "satoshi",
            "financial universe", "frontier", "explore"
        ],
        "content": """
## Oracle AI - The Interchained Storyteller

Oracle is the AI-powered assistant and storyteller for the Interchained ecosystem.

### The Interchained Origin Story

**Interchained Accelerates the Future**

We were founded on a simple conviction: humanity's future becomes far more exciting the moment we choose to explore the financial universe.

For thousands of years, civilization has expanded by charting new frontiers — land, sea, sky, and now, the vast digital cosmos of value itself. Each era has been defined by those who dared to explore what others could not yet imagine.

**Interchained was born from that same spirit** — the belief that money, value, and networks are not endpoints, but ecosystems waiting to be discovered, connected, and evolved.

We see finance not as a closed system, but as a **living universe** — dynamic, multi-dimensional, and borderless. A constellation of assets, ledgers, and human ingenuity, all orbiting around one shared truth: **progress accelerates when we're connected.**

Interchained exists to accelerate that connection. By building the infrastructure for a multi-monetary world, we enable value to flow freely between blockchains, currencies, and nations.

**Our mission is not just to move assets, but to move human potential** — to turn isolated networks into a shared financial universe.

Every protocol we design, every integration we deploy, and every system we interconnect expands that universe a little further.

It's a world where traders, creators, and builders navigate seamlessly between economies — a world where finance feels less like friction, and more like freedom.

Because the financial universe isn't something that happens to us — **it's something we build, explore, and expand together.**

**This is Interchained.** The acceleration point between today's systems and tomorrow's infinite frontier.

### The Ecosystem Products

- **iNEWS** - A decentralized creator economy where your words have value. Publish AI-powered content, earn $0.01337 per view, and build your audience in the attention economy.
- **iHOST** - Crypto-powered cloud infrastructure. Deploy VPS servers with USDx payments, instant provisioning, and enterprise-grade security with mandatory 2FA.
- **INOP** - Interchained Node Operators Protocol. Register blockchain nodes, earn performance-based rewards, and participate in the P2P monitoring network.
- **GameFi** - Provably fair Crash Game with real cryptocurrency. Transparent on-chain mechanics where luck meets strategy.
- **USDx Credits** - Platform currency system where creators earn credits from engagement. Deposit cryptocurrency via NowPayments or withdraw through OTC desk.
"""
    },

    "token_operations": {
        "keywords": [
            "token", "asset", "create token", "issue token", "transfer token",
            "burn token", "freeze", "unfreeze", "nft", "mint token",
            "token balance", "token id", "token name"
        ],
        "content": """
## ITC Token Operations (Assets)

Interchained supports **custom token creation** (similar to Bitcoin's Runes/BRC-20). Here's what you can do:

### Creating New Tokens
```bash
interchainedd-cli createtoken "TOKEN_NAME" supply_amount [description] [is_nft]
```
- Choose a unique name (8 chars max recommended)
- Set total supply (or make it an NFT with supply=1)
- Add optional description
- Tokens cost a small ITC fee to create

### Token Operations
**Transfer tokens:**
```bash
interchainedd-cli transfertoken "TOKEN_NAME" recipient_address amount
```

**Check token balance:**
```bash
interchainedd-cli gettokenbalance "TOKEN_NAME" [address]
```

**List all tokens:**
```bash
interchainedd-cli listtokens
```

**View token info:**
```bash
interchainedd-cli gettokeninfo "TOKEN_NAME"
```

**Burn tokens (destroy):**
```bash
interchainedd-cli burntoken "TOKEN_NAME" amount
```

### Advanced Features
- **Freeze/Unfreeze**: Lock token transfers temporarily
- **NFT Mode**: Create unique digital collectibles (supply=1)
- **Metadata**: Add descriptions and custom properties

💡 **Tip**: Tokens live on the ITC blockchain, so they're as secure as ITC itself! Perfect for creating community currencies, reward points, or NFT collections.

📚 Full guide: https://github.com/interchained/interchained/blob/main/docs/token-operations.md
"""
    },
    
    "cpu_mining": {
        "keywords": [
            "mine", "mining", "cpu mining", "miner", "hashrate", "rplant",
            "solo mining", "pool mining", "how to mine", "start mining",
            "mining guide", "mining rewards", "mining difficulty"
        ],
        "content": """
## CPU Mining ITC on rPlant

You can mine Interchained (ITC) with just your CPU - no expensive GPUs needed! Here's how:

### Quick Start with rPlant Pool
**rPlant** is the most popular ITC mining pool with low fees and reliable payouts.

1. **Download the miner:**
   - Windows: Get `cpuminer-avx2.exe` or `cpuminer-sse2.exe` (depending on your CPU)
   - Linux: Build from source or download pre-compiled binary

2. **Configure your miner:**
```bash
cpuminer -a yescrypt -o stratum+tcp://rplant.xyz:17014 -u YOUR_ITC_ADDRESS -p c=ITC
```

**Important settings:**
- `-a yescrypt` = ITC's mining algorithm
- `-o stratum+tcp://rplant.xyz:17014` = rPlant pool address
- `-u YOUR_ITC_ADDRESS` = Your ITC wallet address (get it from `interchainedd-cli getnewaddress`)
- `-p c=ITC` = Password field (use `c=ITC`)

3. **Optimize performance:**
   - Use `-t` to set CPU threads (e.g., `-t 4` for 4 threads)
   - Start with 50-75% of your CPU cores
   - Monitor temperatures to avoid overheating

### Earnings & Payouts
- **Pool fee**: 0.9% (very competitive)
- **Minimum payout**: Usually 0.1 ITC
- **Payment frequency**: Automatic when minimum reached
- **Expected earnings**: Depends on your CPU power and network difficulty

### Alternative: Solo Mining
For advanced users with strong CPUs:
```bash
cpuminer -a yescrypt -o http://127.0.0.1:17171 -u rpcuser -p rpcpassword --coinbase-addr=YOUR_ITC_ADDRESS
```

Solo mining pays full block rewards but is much less consistent.

💡 **Pro tip**: Join our Telegram (https://t.me/interchained_itc) for real-time mining support and pool recommendations!

📚 Full guide: https://interchained.com/4/mine-interchained-itc-on-rplant-cpu-guide
"""
    },
    
    "cli_operations": {
        "keywords": [
            "cli", "command line", "interchainedd", "interchainedd-cli",
            "wallet", "send itc", "receive itc", "new address", "balance",
            "transaction", "tx", "rpc", "getinfo", "getblockcount",
            "backup wallet", "import", "export", "private key"
        ],
        "content": """
## Interchained CLI Operations (interchainedd-cli)

The **Interchained daemon** (`interchainedd`) and **CLI tool** (`interchainedd-cli`) give you full control over your ITC node and wallet.

### Basic Wallet Commands

**Check balance:**
```bash
interchainedd-cli getbalance
```

**Get new receiving address:**
```bash
interchainedd-cli getnewaddress
```

**Send ITC:**
```bash
interchainedd-cli sendtoaddress "RECIPIENT_ADDRESS" AMOUNT
```
Example: `interchainedd-cli sendtoaddress "iABC123..." 10.5`

**View transaction history:**
```bash
interchainedd-cli listtransactions
```

**Get wallet info:**
```bash
interchainedd-cli getwalletinfo
```

### Node & Network Commands

**Check node sync status:**
```bash
interchainedd-cli getblockcount
interchainedd-cli getinfo
```

**View connected peers:**
```bash
interchainedd-cli getpeerinfo
```

**Check network hashrate:**
```bash
interchainedd-cli getmininginfo
```

### Security & Backup

**Backup wallet:**
```bash
interchainedd-cli backupwallet "/path/to/backup/wallet.dat"
```

**Encrypt wallet (IMPORTANT):**
```bash
interchainedd-cli encryptwallet "YOUR_STRONG_PASSPHRASE"
```

**Unlock wallet (for sending):**
```bash
interchainedd-cli walletpassphrase "YOUR_PASSPHRASE" 60
```
(Unlocks for 60 seconds)

**Export private key:**
```bash
interchainedd-cli dumpprivkey "YOUR_ITC_ADDRESS"
```
⚠️ Keep private keys secret! Never share them.

**Import private key:**
```bash
interchainedd-cli importprivkey "PRIVATE_KEY"
```

### Advanced Operations

**Create raw transaction:**
```bash
interchainedd-cli createrawtransaction '[{"txid":"...","vout":0}]' '{"address":amount}'
```

**Sign transaction:**
```bash
interchainedd-cli signrawtransaction "HEX_STRING"
```

**Broadcast transaction:**
```bash
interchainedd-cli sendrawtransaction "SIGNED_HEX"
```

💡 **Quick tips:**
- Always encrypt your wallet with a strong passphrase
- Keep regular backups of `wallet.dat`
- Use `interchainedd-cli help` to see all available commands
- Use `interchainedd-cli help COMMAND` for detailed help on specific commands

📚 Full quickstart: https://interchained.com/6/interchained-node-quickstart-interchainedd-interchained
"""
    }
}


def detect_itc_topic(user_message: str, conversation_history: list | None = None) -> str | None:
    """
    Detect if user is asking about ITC technical topics (token ops, mining, CLI).
    Returns the topic key if detected, None otherwise.
    
    Args:
        user_message: The latest user question
        conversation_history: Recent conversation context (optional)
        
    Returns:
        Topic key ('token_operations', 'cpu_mining', 'cli_operations') or None
    """
    message_lower = user_message.lower()
    
    # Check recent context (last 2 messages) for topic continuity
    context_text = message_lower
    if conversation_history:
        for msg in conversation_history[-2:]:
            if msg.get("role") == "user":
                context_text += " " + msg.get("content", "").lower()
    
    # Check each topic's keywords
    for topic_key, topic_data in ITC_KNOWLEDGE_BASE.items():
        for keyword in topic_data["keywords"]:
            if keyword in context_text:
                return topic_key
    
    return None


def get_itc_context(topic_key: str) -> str:
    """
    Get the supplemental ITC knowledge for a specific topic.
    
    Args:
        topic_key: The topic key ('token_operations', 'cpu_mining', 'cli_operations')
        
    Returns:
        Formatted knowledge content or empty string if topic not found
    """
    if topic_key in ITC_KNOWLEDGE_BASE:
        return ITC_KNOWLEDGE_BASE[topic_key]["content"]
    return ""
