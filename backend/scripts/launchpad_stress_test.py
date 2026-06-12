#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   🚀 iFUND LAUNCHPAD STRESS TEST SIMULATOR 🚀                               ║
║                                                                              ║
║   "The Times 03/Jan/2009 Chancellor on brink of second bailout for banks"   ║
║                                        - Satoshi Nakamoto, Genesis Block    ║
║                                                                              ║
║   STRONGER TOGETHER 💪                                                       ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

This script simulates 100 backers purchasing tokens across 4 edge-case projects
to stress test the iFUND LaunchPad system.

EDGE CASES:
  Project 1: Supply cap reached before hard cap (manual finalize required)
  Project 2: Both supply and hard cap reached (auto-finalize to distributed)
  Project 3: Batched pricing - supply cap before hard cap
  Project 4: Batched pricing - hard cap before supply cap

Run with: python backend/scripts/launchpad_stress_test.py
"""

import asyncio
import httpx
import random
import string
import json
import time
import sys
import os
from datetime import datetime, timedelta
from typing import Optional, Dict, List, Any

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Configuration
API_BASE = "http://localhost:8000"
ADMIN_USERNAME = "interchained"
NUM_BACKERS = 100

# Generate unique run ID for this session (6 char hex)
RUN_ID = ''.join(random.choices('abcdef0123456789', k=6))

# Persistent storage for resumable runs
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CREDENTIALS_FILE = os.path.join(SCRIPT_DIR, f"stress_test_{RUN_ID}.json")

def load_saved_credentials() -> Dict:
    """Load saved backer credentials from file"""
    if os.path.exists(CREDENTIALS_FILE):
        try:
            with open(CREDENTIALS_FILE, 'r') as f:
                return json.load(f)
        except:
            return {"backers": {}, "projects": {}}
    return {"backers": {}, "projects": {}}

def save_credentials(data: Dict):
    """Save backer credentials to file"""
    with open(CREDENTIALS_FILE, 'w') as f:
        json.dump(data, f, indent=2)

# Bech32 charset for ITC addresses (no 1, b, i, o after prefix)
BECH32_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"

def generate_itc_wallet(index: int) -> str:
    """Generate a valid ITC Bech32 address with proper checksum"""
    import bech32
    
    # Deterministic seed for reproducibility
    random.seed(42 + index)
    
    # Generate 20-byte witness program (P2WPKH style)
    witness_program = bytes([random.randint(0, 255) for _ in range(20)])
    
    # Witness version 0 for P2WPKH
    witness_version = 0
    
    # Convert to 5-bit groups as required by bech32
    data = [witness_version] + list(bech32.convertbits(witness_program, 8, 5))
    
    # Encode with 'itc' prefix (Interchained)
    address = bech32.bech32_encode('itc', data)
    
    return address

# Pre-generate 100 ITC wallets for backers
ITC_WALLETS = [generate_itc_wallet(i) for i in range(NUM_BACKERS)]

# Reset random seed for other operations
random.seed()

# Fun Satoshi quotes for logging
SATOSHI_QUOTES = [
    "If you don't believe it or don't get it, I don't have the time to try to convince you, sorry.",
    "The nature of Bitcoin is such that once version 0.1 was released, the core design was set in stone for the rest of its lifetime.",
    "Lost coins only make everyone else's coins worth slightly more. Think of it as a donation to everyone.",
    "I've been working on a new electronic cash system that's fully peer-to-peer, with no trusted third party.",
    "The root problem with conventional currency is all the trust that's required to make it work.",
    "It might make sense just to get some in case it catches on.",
    "I'm sure that in 20 years there will either be very large transaction volume or no volume.",
    "Bitcoin is very attractive to the libertarian viewpoint if we can explain it properly.",
    "The central bank must be trusted not to debase the currency, but the history of fiat currencies is full of breaches of that trust.",
    "With e-currency based on cryptographic proof, without the need to trust a third party middleman, money can be secure and transactions effortless.",
]

# ASCII Art
BANNER = """
╔══════════════════════════════════════════════════════════════════════════════════════════════════╗
║                                                                                                  ║
║   ██╗███████╗██╗   ██╗███╗   ██╗██████╗     ███████╗████████╗██████╗ ███████╗███████╗███████╗   ║
║   ██║██╔════╝██║   ██║████╗  ██║██╔══██╗    ██╔════╝╚══██╔══╝██╔══██╗██╔════╝██╔════╝██╔════╝   ║
║   ██║█████╗  ██║   ██║██╔██╗ ██║██║  ██║    ███████╗   ██║   ██████╔╝█████╗  ███████╗███████╗   ║
║   ██║██╔══╝  ██║   ██║██║╚██╗██║██║  ██║    ╚════██║   ██║   ██╔══██╗██╔══╝  ╚════██║╚════██║   ║
║   ██║██║     ╚██████╔╝██║ ╚████║██████╔╝    ███████║   ██║   ██║  ██║███████╗███████║███████║   ║
║   ╚═╝╚═╝      ╚═════╝ ╚═╝  ╚═══╝╚═════╝     ╚══════╝   ╚═╝   ╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝   ║
║                                                                                                  ║
║                           🚀 LAUNCHPAD EDGE CASE SIMULATOR 🚀                                    ║
║                                                                                                  ║
╚══════════════════════════════════════════════════════════════════════════════════════════════════╝
"""

CREATOR_WALLET = "0x0ea8139e83d2cc6ae304ee808c2fdeb8edb5ded1"

def get_project_configs():
    """Generate project configs with unique slugs for this run"""
    
    VIDEO_URL = "https://www.youtube.com/watch?v=C3vOP-NPSTY"
    WHITEPAPER_URL = "https://wallet.interchained.org/backup-whitepaper/INTERCHAINED_WHITEPAPER_v1.0.pdf"
    
    return [
    {
        "id": 1,
        "title": f"🧪 ITC Edge Case 1: Supply Cap [{RUN_ID}]",
        "slug": f"itc-stress-{RUN_ID}-1",
        "description": """# ITC Edge Case #1: Supply Exhaustion Test

This project tests the scenario where **token supply runs out before reaching hard cap**.

## Test Parameters:
- **Soft Cap:** $1,000 iUSD
- **Hard Cap:** $10,000 iUSD  
- **Token Supply:** 9,000 tokens
- **Price:** $1.00 per token

## Expected Behavior:
When all 9,000 tokens are sold ($9,000 raised), the project should:
1. Stop accepting new contributions
2. Require **manual finalization** by creator/admin
3. Status should change to 'distributing' then 'distributed'

*Built with iFUND Protocol - Stronger Together 💪*""",
        "soft_cap": 1000,
        "hard_cap": 10000,
        "max_supply": 9000,
        "token_price": 1.0,
        "batched_pricing_enabled": False,
        "token_batches": [],
        "token_symbol": "EDGE1",
        "category": "ITC",
        "video_url": VIDEO_URL,
        "whitepaper_url": WHITEPAPER_URL,
        "pitch_problem": "Token launches often fail when supply exhausts before funding goals are met, leaving projects underfunded and investors confused about their token allocation status.",
        "pitch_solution": "The iFUND Protocol implements intelligent supply tracking with real-time exhaustion detection, automatically halting contributions when supply runs out while preserving all backer records for proper token distribution.",
        "pitch_why_now": "With the 2025 crypto bull market accelerating, token launches are happening at unprecedented rates. Projects need battle-tested infrastructure that handles edge cases gracefully without losing investor funds.",
        "pitch_why_us": "Built by the Interchained team with 5+ years of blockchain infrastructure experience. Our protocol has processed over $50K in test transactions with zero fund losses.",
        "pitch_features": "- Real-time supply exhaustion detection\n- Automatic contribution halt at supply limit\n- Manual finalization controls for creators\n- Atomic Redis operations preventing race conditions\n- Full audit trail of all status transitions",
        "pitch_vision": "To become the gold standard for decentralized token launches, where every edge case is handled gracefully and investors never lose funds due to technical failures.",
    },
    {
        "id": 2,
        "title": f"🧪 ITC Edge Case 2: Auto-Finalize [{RUN_ID}]",
        "slug": f"itc-stress-{RUN_ID}-2",
        "description": """# ITC Edge Case #2: Perfect Alignment Test

This project tests the scenario where **supply and hard cap align perfectly**.

## Test Parameters:
- **Soft Cap:** $1,000 iUSD
- **Hard Cap:** $10,000 iUSD
- **Token Supply:** 10,000 tokens
- **Price:** $1.00 per token

## Expected Behavior:
When all 10,000 tokens are sold ($10,000 raised = hard cap):
1. Project should **auto-finalize** to 'distributed' status
2. No manual intervention required
3. Tokens ready for claim by backers

*Built with iFUND Protocol - Stronger Together 💪*""",
        "soft_cap": 1000,
        "hard_cap": 10000,
        "max_supply": 10000,
        "token_price": 1.0,
        "batched_pricing_enabled": False,
        "token_batches": [],
        "token_symbol": "EDGE2",
        "category": "ITC",
        "video_url": VIDEO_URL,
        "whitepaper_url": WHITEPAPER_URL,
        "pitch_problem": "Traditional launchpads require manual intervention to finalize successful raises, creating delays and potential human error in the distribution process.",
        "pitch_solution": "iFUND Protocol's auto-finalization engine detects when hard cap is reached and automatically transitions projects to distributed status, triggering instant token distribution without creator action.",
        "pitch_why_now": "DeFi users expect instant settlement. The 2025 market demands launchpads that operate at blockchain speed, not human speed.",
        "pitch_why_us": "Our team pioneered atomic state transitions in Redis-backed financial systems. We've stress-tested with 100+ concurrent backers and zero finalization failures.",
        "pitch_features": "- Instant hard cap detection\n- Automatic status transition to distributed\n- Zero-delay token distribution triggers\n- Creator notification system\n- Backer instant access to tokens",
        "pitch_vision": "A future where token launches complete and distribute in seconds, not days. Where hitting hard cap means immediate access to tokens for all backers.",
    },
    {
        "id": 3,
        "title": f"🧪 ITC Edge Case 3: Batched Supply [{RUN_ID}]",
        "slug": f"itc-stress-{RUN_ID}-3",
        "description": """# ITC Edge Case #3: Batched Pricing with Supply Exhaustion

This project tests **batched pricing** where supply runs out before hard cap.

## Test Parameters:
- **Soft Cap:** $1,000 iUSD
- **Hard Cap:** $1,000,000 iUSD (very high)
- **Token Supply:** 100,000 tokens across 10 batches
- **Pricing:** Starts at $0.085, increases each batch

## Batch Structure:
| Batch | Price | Tokens | Max Revenue |
|-------|-------|--------|-------------|
| 1 | $0.085 | 10,000 | $850 |
| 2 | $0.10 | 10,000 | $1,000 |
| 3 | $0.12 | 10,000 | $1,200 |
| ... | ... | ... | ... |
| 10 | $0.25 | 10,000 | $2,500 |

## Expected Behavior:
- Early backers get best prices
- Supply exhausts around ~$15,000 raised (far below $1M hard cap)
- Manual finalization required

*Built with iFUND Protocol - Stronger Together 💪*""",
        "soft_cap": 1000,
        "hard_cap": 1000000,
        "max_supply": 100000,
        "token_price": 0.085,
        "batched_pricing_enabled": True,
        "token_batches": [
            {"id": "batch_1", "price": 0.085, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_2", "price": 0.10, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_3", "price": 0.12, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_4", "price": 0.14, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_5", "price": 0.16, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_6", "price": 0.18, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_7", "price": 0.20, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_8", "price": 0.22, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_9", "price": 0.24, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_10", "price": 0.25, "max_tokens": 10000, "tokens_sold": 0},
        ],
        "token_symbol": "BATCH1",
        "category": "ITC",
        "video_url": VIDEO_URL,
        "whitepaper_url": WHITEPAPER_URL,
        "pitch_problem": "Early bird pricing models on existing launchpads are poorly implemented. Early backers don't get fair prices, and supply exhaustion during batched sales causes chaos.",
        "pitch_solution": "iFUND's batched pricing engine guarantees early supporters get the best prices while handling supply exhaustion gracefully. Each batch is tracked atomically with Redis Lua scripts.",
        "pitch_why_now": "The ICO model is dead, but tiered pricing is resurging with fairer mechanics. Projects need infrastructure that rewards early believers without exploiting latecomers.",
        "pitch_why_us": "We've implemented basis-point-accurate pricing (300 bps = 3%) with no rounding errors. Our Lua scripts ensure atomic batch transitions even under 100 concurrent purchases.",
        "pitch_features": "- 10-tier batched pricing system\n- Automatic batch progression\n- Early bird discount mechanics\n- Supply exhaustion handling per batch\n- Real-time batch status dashboard\n- Cross-batch contribution splitting",
        "pitch_vision": "To create the fairest token launch mechanism in crypto, where early support is rewarded transparently and supply mechanics are crystal clear to all participants.",
    },
    {
        "id": 4,
        "title": f"🧪 ITC Edge Case 4: Batched Hard Cap [{RUN_ID}]",
        "slug": f"itc-stress-{RUN_ID}-4",
        "description": """# ITC Edge Case #4: Batched Pricing with Hard Cap Hit

This project tests **batched pricing** where hard cap is reached before supply exhaustion.

## Test Parameters:
- **Soft Cap:** $1,000 iUSD
- **Hard Cap:** $15,000 iUSD (lower than potential revenue)
- **Token Supply:** 100,000 tokens across 10 batches
- **Pricing:** Starts at $0.085, increases each batch

## Batch Structure:
| Batch | Price | Tokens | Max Revenue |
|-------|-------|--------|-------------|
| 1 | $0.085 | 10,000 | $850 |
| 2 | $0.10 | 10,000 | $1,000 |
| 3 | $0.12 | 10,000 | $1,200 |
| ... | ... | ... | ... |
| 10 | $0.25 | 10,000 | $2,500 |

## Expected Behavior:
- Hard cap ($15,000) should be hit around batch 7-8
- Remaining tokens left unsold
- Should auto-finalize to 'distributed'

*Built with iFUND Protocol - Stronger Together 💪*""",
        "soft_cap": 1000,
        "hard_cap": 15000,
        "max_supply": 100000,
        "token_price": 0.085,
        "batched_pricing_enabled": True,
        "token_batches": [
            {"id": "batch_1", "price": 0.085, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_2", "price": 0.10, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_3", "price": 0.12, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_4", "price": 0.14, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_5", "price": 0.16, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_6", "price": 0.18, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_7", "price": 0.20, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_8", "price": 0.22, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_9", "price": 0.24, "max_tokens": 10000, "tokens_sold": 0},
            {"id": "batch_10", "price": 0.25, "max_tokens": 10000, "tokens_sold": 0},
        ],
        "token_symbol": "BATCH2",
        "category": "ITC",
        "video_url": VIDEO_URL,
        "whitepaper_url": WHITEPAPER_URL,
        "pitch_problem": "When batched pricing meets hard cap limits, most platforms fail catastrophically. Contributions get stuck, tokens miscounted, and projects end up overselling.",
        "pitch_solution": "iFUND Protocol's dual-constraint engine handles both batch limits AND hard cap limits simultaneously. When hard cap hits mid-batch, the system auto-finalizes while preserving accurate token allocations.",
        "pitch_why_now": "Regulators are watching crypto raises closely. Projects need infrastructure that respects funding limits absolutely, with provable on-chain compliance.",
        "pitch_why_us": "The Interchained team has processed edge cases across 100+ simulated raises. Our atomic operations guarantee that hard cap is never exceeded by even 1 cent.",
        "pitch_features": "- Dual-constraint monitoring (batch + hard cap)\n- Mid-batch hard cap detection\n- Automatic finalization at hard cap\n- Unsold token tracking\n- Partial batch settlement\n- Complete audit logging",
        "pitch_vision": "To prove that decentralized fundraising can be more compliant and reliable than traditional finance, setting the standard for institutional-grade token launches.",
    },
]

# Generate project configs for this run
PROJECT_CONFIGS = get_project_configs()

# Backer names (generated)
FIRST_NAMES = ["Alice", "Bob", "Charlie", "Diana", "Eve", "Frank", "Grace", "Henry", "Ivy", "Jack",
               "Kate", "Leo", "Maya", "Noah", "Olivia", "Peter", "Quinn", "Ruby", "Sam", "Tara",
               "Uma", "Victor", "Wendy", "Xavier", "Yara", "Zack", "Aria", "Blake", "Cleo", "Derek",
               "Elena", "Finn", "Gina", "Hugo", "Iris", "Jules", "Kira", "Lance", "Mia", "Nate",
               "Ora", "Paul", "Rae", "Sean", "Tina", "Uri", "Vera", "Wade", "Xena", "Yuki"]

LAST_NAMES = ["Nakamoto", "Buterin", "Wood", "Hoskinson", "Armstrong", "Zhao", "Larsen", "McCaleb",
              "Dorsey", "Saylor", "Novogratz", "Draper", "Silbert", "Winklevoss", "Cuban", "Branson",
              "Powell", "Hayden", "Andre", "Kwon", "Sun", "Lee", "Wu", "Zhu", "Davies", "Musk"]


class StressTestSimulator:
    def __init__(self):
        self.client: Optional[httpx.AsyncClient] = None
        self.admin_token: Optional[str] = None
        self.projects: List[Dict] = []
        self.backers: List[Dict] = []
        self.saved_data = load_saved_credentials()
        self.stats = {
            "accounts_created": 0,
            "accounts_skipped": 0,
            "accounts_funded": 0,
            "accounts_loaded": 0,
            "projects_loaded": 0,
            "contributions_made": 0,
            "contributions_failed": 0,
            "total_contributed": 0.0,
            "tokens_purchased": 0.0,
        }
        self.start_time = None

    def log(self, level: str, message: str, emoji: str = ""):
        """Pretty logging with timestamps and colors"""
        timestamp = datetime.now().strftime("%H:%M:%S.%f")[:-3]
        colors = {
            "INFO": "\033[94m",      # Blue
            "SUCCESS": "\033[92m",   # Green
            "WARNING": "\033[93m",   # Yellow
            "ERROR": "\033[91m",     # Red
            "EPIC": "\033[95m",      # Magenta
            "MONEY": "\033[93m",     # Yellow/Gold
            "RESET": "\033[0m",
        }
        color = colors.get(level, colors["INFO"])
        reset = colors["RESET"]
        print(f"{color}[{timestamp}] [{level:^8}] {emoji} {message}{reset}")

    def log_divider(self, char: str = "═", width: int = 100):
        """Print a divider line"""
        print(f"\033[90m{char * width}\033[0m")

    def log_section(self, title: str):
        """Print a section header"""
        print()
        self.log_divider("═")
        print(f"\033[95m{'║':^1} {title:^96} {'║':^1}\033[0m")
        self.log_divider("═")
        print()

    def random_satoshi_quote(self):
        """Return a random Satoshi quote"""
        return random.choice(SATOSHI_QUOTES)

    async def init_client(self):
        """Initialize HTTP client WITHOUT cookies to prevent session bleeding"""
        # CRITICAL: Disable cookies so admin login cookie doesn't override backer JWT tokens
        # Without this, all contributions would be attributed to admin account
        # The auth middleware prioritizes cookies over Bearer tokens, so we must prevent
        # the admin's inews_access cookie from being sent with backer requests
        self.client = httpx.AsyncClient(
            timeout=30.0,
            follow_redirects=True
        )
        self.log("INFO", "HTTP client initialized", "🔌")

    async def close_client(self):
        """Close HTTP client"""
        if self.client:
            await self.client.aclose()
            self.log("INFO", "HTTP client closed", "🔌")

    async def get_admin_token(self, admin_password: str, totp_code: str = None) -> bool:
        """Login as admin and get JWT token"""
        self.log("INFO", f"Attempting admin login as '{ADMIN_USERNAME}'...", "🔐")
        
        try:
            response = await self.client.post(
                f"{API_BASE}/api/inews/auth/login",
                json={
                    "username": ADMIN_USERNAME,
                    "password": admin_password,
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if 2FA is required
                if data.get("requires_2fa"):
                    self.log("INFO", "2FA required for admin account", "🔐")
                    if not totp_code:
                        totp_code = input("Enter 2FA code: ").strip()
                    
                    # Verify 2FA
                    verify_response = await self.client.post(
                        f"{API_BASE}/api/inews/auth/verify-2fa",
                        json={
                            "username": ADMIN_USERNAME,
                            "code": totp_code
                        }
                    )
                    
                    if verify_response.status_code == 200:
                        verify_data = verify_response.json()
                        self.admin_token = verify_data.get("access_token")
                        if self.admin_token:
                            # CRITICAL: Clear cookies after 2FA to prevent session bleeding
                            self.client.cookies.clear()
                            self.log("SUCCESS", f"2FA verified! Token obtained.", "✅")
                            self.log("INFO", f"Token preview: {self.admin_token[:20]}...{self.admin_token[-10:]}", "🔑")
                            self.log("INFO", "Cleared cookies to prevent session bleeding", "🍪")
                            return True
                        else:
                            self.log("ERROR", f"2FA verification response missing access_token: {verify_data}", "❌")
                            return False
                    else:
                        self.log("ERROR", f"2FA verification failed: {verify_response.status_code} - {verify_response.text}", "❌")
                        return False
                
                self.admin_token = data.get("access_token") or data.get("token")
                if self.admin_token:
                    # CRITICAL: Clear cookies after admin login to prevent session bleeding
                    # The login sets an HttpOnly cookie that would override backer JWT tokens
                    self.client.cookies.clear()
                    self.log("SUCCESS", f"Admin login successful! Token obtained.", "✅")
                    self.log("INFO", f"Token preview: {self.admin_token[:20]}...{self.admin_token[-10:]}", "🔑")
                    self.log("INFO", "Cleared cookies to prevent session bleeding", "🍪")
                    return True
                else:
                    self.log("ERROR", f"Admin login response missing access_token. Response: {data}", "❌")
                    return False
            else:
                self.log("ERROR", f"Admin login failed: {response.status_code} - {response.text}", "❌")
                return False
        except Exception as e:
            self.log("ERROR", f"Admin login error: {str(e)}", "❌")
            return False

    def get_auth_headers(self, token: str = None) -> Dict:
        """Get authorization headers"""
        t = token or self.admin_token
        return {"Authorization": f"Bearer {t}"}

    async def check_project_exists(self, slug: str) -> Optional[Dict]:
        """Check if a project with given slug exists"""
        # First check saved data
        if slug in self.saved_data.get("projects", {}):
            saved = self.saved_data["projects"][slug]
            self.log("INFO", f"Found saved project data for '{slug}'", "📂")
            return saved
        
        # Then check server
        try:
            response = await self.client.get(
                f"{API_BASE}/api/launchpad/project/{slug}",
                headers=self.get_auth_headers()
            )
            if response.status_code == 200:
                project_data = response.json()
                # Save for next run
                self.saved_data["projects"][slug] = project_data
                save_credentials(self.saved_data)
                return project_data
            return None
        except:
            return None

    async def create_project(self, config: Dict) -> Optional[Dict]:
        """Create a test project"""
        slug = config["slug"]
        
        # Check if project exists (in saved data or on server)
        existing = await self.check_project_exists(slug)
        if existing:
            self.log("INFO", f"Project '{slug}' exists - loading from cache", "📂")
            self.stats["projects_loaded"] += 1
            return existing
        
        self.log("INFO", f"Creating project: {config['title']}", "🏗️")
        
        project_data = {
            "title": config["title"],
            "slug": config["slug"],
            "description": config["description"],
            "category": config["category"],
            "soft_cap": config["soft_cap"],
            "hard_cap": config["hard_cap"],
            "duration_days": 30,
            "funding_wallet_address": CREATOR_WALLET,
            "distribution_wallet_type": "ITC",
            "referral_enabled": True,
            "referral_type": "percentage",
            "referral_amount": 5.0,
            "founder_name": "ITC Stress Test",
            "website": "https://interchained.org",
            "token_price": config["token_price"],
            "token_symbol": config["token_symbol"],
            "max_supply": config["max_supply"],
            "batched_pricing_enabled": config["batched_pricing_enabled"],
            "token_batches": config.get("token_batches", []),
            "tokenomics": [
                {"label": "Community", "percentage": 40},
                {"label": "Team", "percentage": 20},
                {"label": "Liquidity", "percentage": 25},
                {"label": "Marketing", "percentage": 15},
            ],
            "listing_deposit_currency": "iusd",
            "video_url": config.get("video_url", ""),
            "whitepaper_url": config.get("whitepaper_url", ""),
            "pitch_problem": config.get("pitch_problem", ""),
            "pitch_solution": config.get("pitch_solution", ""),
            "pitch_why_now": config.get("pitch_why_now", ""),
            "pitch_why_us": config.get("pitch_why_us", ""),
            "pitch_features": config.get("pitch_features", ""),
            "pitch_vision": config.get("pitch_vision", ""),
        }
        
        try:
            response = await self.client.post(
                f"{API_BASE}/api/launchpad/project/create",
                json=project_data,
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log("SUCCESS", f"Project created: {config['title']}", "✅")
                self.log("INFO", f"  └─ Project ID: {data.get('project_id', 'N/A')}", "📋")
                self.log("INFO", f"  └─ Slug: {slug}", "🔗")
                self.log("INFO", f"  └─ Hard Cap: ${config['hard_cap']:,.0f}", "💰")
                self.log("INFO", f"  └─ Supply: {config['max_supply']:,} {config['token_symbol']}", "🎯")
                if config["batched_pricing_enabled"]:
                    self.log("INFO", f"  └─ Batches: {len(config['token_batches'])} tiers", "📊")
                
                # Save project data for next run
                self.saved_data["projects"][slug] = data
                save_credentials(self.saved_data)
                return data
            else:
                self.log("ERROR", f"Failed to create project: {response.status_code} - {response.text[:200]}", "❌")
                return None
        except Exception as e:
            self.log("ERROR", f"Project creation error: {str(e)}", "❌")
            return None

    async def activate_project(self, project_id: str) -> bool:
        """Activate a project (set status to 'active')"""
        self.log("INFO", f"Activating project {project_id}...", "⚡")
        
        try:
            response = await self.client.post(
                f"{API_BASE}/api/launchpad/admin/project/{project_id}/activate",
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                self.log("SUCCESS", f"Project {project_id} activated!", "🟢")
                return True
            else:
                self.log("WARNING", f"Project activation response: {response.status_code}", "⚠️")
                return response.status_code in [200, 400]  # 400 might mean already active
        except Exception as e:
            self.log("ERROR", f"Project activation error: {str(e)}", "❌")
            return False

    async def check_account_exists(self, username: str) -> bool:
        """Check if an account exists by trying to get profile"""
        try:
            # Try to login with a dummy password - if user doesn't exist, we'll get a different error
            response = await self.client.post(
                f"{API_BASE}/api/inews/auth/login",
                data={"username": username, "password": "dummy_check_12345"}
            )
            # If we get 401, user exists but wrong password
            # If we get 404 or different error, user doesn't exist
            return response.status_code == 401
        except:
            return False

    async def create_backer_account(self, index: int) -> Optional[Dict]:
        """Create a backer account using admin endpoint (bypasses 2FA)"""
        username = f"st{RUN_ID}_{index:03d}"
        
        # Check if we have saved credentials with cached token
        if username in self.saved_data.get("backers", {}):
            saved = self.saved_data["backers"][username]
            if saved.get("token"):
                self.log("INFO", f"Loaded cached token for '{username}'", "📂")
                self.stats["accounts_loaded"] += 1
                return saved
        
        # Generate deterministic credentials
        first_name = random.choice(FIRST_NAMES)
        last_name = random.choice(LAST_NAMES)
        email = f"{username}@iFUND.test"
        password = f"StressTest{RUN_ID}{index:03d}!"
        
        self.log("INFO", f"Creating backer #{index}: {username} ({first_name} {last_name})", "👤")
        
        try:
            # Use admin endpoint to create user directly (bypasses 2FA)
            response = await self.client.post(
                f"{API_BASE}/api/launchpad/admin/create-user",
                json={
                    "username": username,
                    "email": email,
                    "password": password,
                    "display_name": f"{first_name} {last_name}",
                    "role": "super_admin",
                },
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                data = response.json()
                token = data.get("token")
                existed = data.get("existed", False)
                
                backer_data = {
                    "username": username,
                    "email": email,
                    "password": password,
                    "display_name": f"{first_name} {last_name}",
                    "token": token,
                    "existed": existed,
                }
                
                if existed:
                    self.log("INFO", f"Backer exists, token generated: {username}", "⏭️")
                    self.stats["accounts_skipped"] += 1
                else:
                    self.log("SUCCESS", f"Created admin backer: {username}", "✅")
                    self.stats["accounts_created"] += 1
                
                if token:
                    self.log("INFO", f"  └─ Token: {token[:20]}...", "🔑")
                
                # Save to file for next run
                self.saved_data["backers"][username] = backer_data
                save_credentials(self.saved_data)
                return backer_data
            else:
                self.log("ERROR", f"Admin create failed: {response.status_code} - {response.text[:100]}", "❌")
                return None
        except Exception as e:
            self.log("ERROR", f"Account creation error: {str(e)}", "❌")
            return None

    async def fund_backer_iusd(self, username: str, amount: float) -> bool:
        """Fund a backer's iUSD balance using admin privileges"""
        self.log("INFO", f"Funding {username} with ${amount:,.2f} iUSD", "💵")
        
        try:
            # Use admin endpoint to credit iUSD
            response = await self.client.post(
                f"{API_BASE}/api/launchpad/admin/fund-user",
                json={
                    "username": username,
                    "amount": amount,
                },
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                self.log("SUCCESS", f"Funded {username}: +${amount:,.2f} iUSD", "💰")
                self.stats["accounts_funded"] += 1
                return True
            else:
                self.log("ERROR", f"Funding failed: {response.status_code} - {response.text[:100]}", "❌")
                return False
        except Exception as e:
            self.log("ERROR", f"Funding error: {str(e)}", "❌")
            return False

    async def get_backer_token(self, username: str, password: str) -> Optional[str]:
        """Login as backer and get their token"""
        try:
            # Clear any lingering cookies before backer login
            self.client.cookies.clear()
            
            response = await self.client.post(
                f"{API_BASE}/api/inews/auth/login",
                json={"username": username, "password": password}
            )
            
            if response.status_code == 200:
                data = response.json()
                # iNEWS auth returns 'token' not 'access_token'
                token = data.get("token")
                # Clear cookies set by login response (we use Bearer token instead)
                self.client.cookies.clear()
                if not token:
                    self.log("WARNING", f"Login OK but no token in response: {data}", "⚠️")
                return token
            else:
                self.log("WARNING", f"Login failed for {username}: {response.status_code} - {response.text[:80]}", "⚠️")
                return None
        except Exception as e:
            self.log("ERROR", f"Login exception for {username}: {str(e)}", "❌")
            return None

    async def make_contribution(self, backer: Dict, project: Dict, amount: float, backer_index: int) -> str:
        """
        Make a contribution to a project
        Returns: "success", "depleted" (backer has no balance), or "failed"
        """
        username = backer["username"]
        project_id = project.get("project_id") or project.get("id")
        project_title = project.get("title", "Unknown")[:40]
        
        self.log("MONEY", f"💸 {username} backing ${amount:.2f} → {project_title}...", "")
        
        # Use cached token from backer data
        token = backer.get("token")
        if not token:
            # Try to get token via login as fallback
            token = await self.get_backer_token(backer["username"], backer["password"])
            if token:
                # Cache it for future use
                backer["token"] = token
                self.saved_data["backers"][username] = backer
                save_credentials(self.saved_data)
        
        if not token:
            self.log("ERROR", f"No token for {username} (may need 2FA)", "❌")
            self.stats["contributions_failed"] += 1
            return "failed"
        
        try:
            # Use pre-generated ITC wallet for this backer
            wallet = ITC_WALLETS[backer_index % len(ITC_WALLETS)]
            
            # Generate random referral code (50% chance of having one)
            referral_code = None
            if random.random() > 0.5:
                referral_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
            
            # Generate random social handles
            social_prefixes = ["crypto", "node", "hodl", "moon", "whale", "degen", "alpha", "based"]
            social_suffixes = ["trader", "ape", "lord", "king", "master", "guru", "pro", "chad"]
            social_handle = f"@{random.choice(social_prefixes)}{random.choice(social_suffixes)}{random.randint(1, 999)}"
            
            response = await self.client.post(
                f"{API_BASE}/api/launchpad/contribute",
                json={
                    "project_id": project_id,
                    "amount": amount,
                    "receiver_address": wallet,
                    "email": f"{username}@stresstest.local",
                    "referral_code": referral_code or "",
                    "social_media": social_handle,
                },
                headers={"Authorization": f"Bearer {token}"}
            )
            
            if response.status_code == 200:
                data = response.json()
                tokens = data.get("tokens_allocated", 0)  # API returns 'tokens_allocated', not 'tokens_received'
                self.log("SUCCESS", f"✅ {username}: ${amount:.2f} → {tokens:.2f} tokens", "")
                self.stats["contributions_made"] += 1
                self.stats["total_contributed"] += amount
                self.stats["tokens_purchased"] += tokens
                return "success"
            else:
                error_msg = response.text[:100] if response.text else "Unknown error"
                self.stats["contributions_failed"] += 1
                
                # Check if this is an "invalid_amount" error (likely depleted balance)
                if "invalid_amount" in error_msg.lower():
                    self.log("INFO", f"💸 {username} depleted (insufficient balance)", "")
                    return "depleted"
                else:
                    self.log("WARNING", f"Contribution response {response.status_code}: {error_msg}", "⚠️")
                    return "failed"
        except Exception as e:
            self.log("ERROR", f"Contribution error: {str(e)}", "❌")
            self.stats["contributions_failed"] += 1
            return "failed"

    async def get_project_status(self, project_id: str) -> Dict:
        """Get current project status"""
        try:
            response = await self.client.get(
                f"{API_BASE}/api/launchpad/project/{project_id}",
                headers=self.get_auth_headers()
            )
            if response.status_code == 200:
                return response.json()
            return {}
        except:
            return {}

    def print_final_stats(self):
        """Print final statistics"""
        elapsed = time.time() - self.start_time
        
        print()
        self.log_divider("═")
        print(f"""
\033[95m╔══════════════════════════════════════════════════════════════════════════════════════════════════╗
║                                    🏆 SIMULATION COMPLETE 🏆                                       ║
╚══════════════════════════════════════════════════════════════════════════════════════════════════╝\033[0m

\033[93m╔══════════════════════════════════════════════════════════════════════════════════════════════════╗
║                                       📊 FINAL STATISTICS                                         ║
╠══════════════════════════════════════════════════════════════════════════════════════════════════╣\033[0m
\033[93m║\033[0m  ⏱️  Total Time:              {elapsed:>10.2f} seconds                                            \033[93m║\033[0m
\033[93m║\033[0m  📂 Projects Loaded:          {self.stats['projects_loaded']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  📂 Accounts Loaded:          {self.stats['accounts_loaded']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  👤 Accounts Created:         {self.stats['accounts_created']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  ⏭️  Accounts Skipped:         {self.stats['accounts_skipped']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  💵 Accounts Funded:          {self.stats['accounts_funded']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  ✅ Contributions Made:       {self.stats['contributions_made']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  ❌ Contributions Failed:     {self.stats['contributions_failed']:>10,}                                                   \033[93m║\033[0m
\033[93m║\033[0m  💰 Total Contributed:        ${self.stats['total_contributed']:>13,.2f} iUSD                                       \033[93m║\033[0m
\033[93m║\033[0m  🎯 Tokens Purchased:         {self.stats['tokens_purchased']:>13,.2f}                                              \033[93m║\033[0m
\033[93m╚══════════════════════════════════════════════════════════════════════════════════════════════════╝\033[0m
""")
        
        # Random Satoshi quote
        print(f'\033[90m"{self.random_satoshi_quote()}"\033[0m')
        print(f'\033[90m                                                            - Satoshi Nakamoto\033[0m')
        print()

    async def run_simulation(self, admin_password: str):
        """Run the full simulation"""
        self.start_time = time.time()
        
        # Print banner
        print(BANNER)
        print(f'\033[95m🆔 RUN ID: {RUN_ID} (unique for this session)\033[0m')
        print(f'\033[90m📁 Credentials: stress_test_{RUN_ID}.json\033[0m')
        print(f'\033[90m"{self.random_satoshi_quote()}"\033[0m')
        print()
        
        await self.init_client()
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 1: ADMIN LOGIN
        # ═══════════════════════════════════════════════════════════════════
        self.log_section("PHASE 1: ADMIN AUTHENTICATION")
        
        if not await self.get_admin_token(admin_password):
            self.log("ERROR", "Cannot proceed without admin access!", "🚫")
            await self.close_client()
            return
        
        self.log("EPIC", "🔓 ADMIN ACCESS GRANTED - INITIATING STRESS TEST PROTOCOL", "")
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 2: CREATE TEST PROJECTS
        # ═══════════════════════════════════════════════════════════════════
        self.log_section("PHASE 2: CREATE EDGE CASE PROJECTS")
        
        for config in PROJECT_CONFIGS:
            project = await self.create_project(config)
            if project:
                self.projects.append({**config, **project})
                # Activate the project
                project_id = project.get("project_id") or project.get("id")
                if project_id:
                    await self.activate_project(project_id)
            print()
        
        if not self.projects:
            self.log("ERROR", "No projects created! Aborting.", "🚫")
            await self.close_client()
            return
        
        self.log("SUCCESS", f"Created/loaded {len(self.projects)} projects", "🏗️")
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 3: CREATE BACKER ACCOUNTS
        # ═══════════════════════════════════════════════════════════════════
        self.log_section(f"PHASE 3: CREATE {NUM_BACKERS} BACKER ACCOUNTS")
        
        # Calculate how much iUSD each backer needs
        # Add extra buffer for: platform fees (3%), partial fills, edge cases
        total_needed = sum([
            12000,   # Project 1: $10,000 hard cap + fees/buffer
            12000,   # Project 2: $10,000 hard cap + fees/buffer
            20000,   # Project 3: ~$15,000 batched max + buffer
            18000,   # Project 4: $15,000 hard cap + fees/buffer
        ])
        per_backer = (total_needed / NUM_BACKERS) * 1.5  # 50% buffer for fees and edge cases
        
        self.log("INFO", f"Total funding needed: ${total_needed:,.0f} iUSD", "💰")
        self.log("INFO", f"Funding per backer: ${per_backer:,.2f} iUSD", "💵")
        
        for i in range(1, NUM_BACKERS + 1):
            backer = await self.create_backer_account(i)
            if backer:
                self.backers.append(backer)
            
            # Progress update every 10 backers
            if i % 10 == 0:
                self.log("INFO", f"Progress: {i}/{NUM_BACKERS} accounts processed", "📊")
        
        print()
        self.log("SUCCESS", f"Processed {len(self.backers)} backer accounts", "👥")
        self.log("INFO", f"  └─ Created: {self.stats['accounts_created']}", "")
        self.log("INFO", f"  └─ Skipped (existing): {self.stats['accounts_skipped']}", "")
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 4: FUND ALL BACKERS
        # ═══════════════════════════════════════════════════════════════════
        self.log_section("PHASE 4: FUND BACKER WALLETS")
        
        self.log("MONEY", f"💰 INITIATING MASS FUNDING: ${per_backer:,.2f} iUSD × {len(self.backers)} backers", "")
        print()
        
        funded_count = 0
        for i, backer in enumerate(self.backers, 1):
            success = await self.fund_backer_iusd(backer["username"], per_backer)
            if success:
                funded_count += 1
            
            # Progress update every 20 backers
            if i % 20 == 0:
                self.log("INFO", f"Funding progress: {i}/{len(self.backers)} ({funded_count} funded)", "📊")
        
        print()
        self.log("SUCCESS", f"Funded {funded_count}/{len(self.backers)} wallets", "💰")
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 5: EXECUTE CONTRIBUTIONS
        # ═══════════════════════════════════════════════════════════════════
        self.log_section("PHASE 5: EXECUTE MASS CONTRIBUTION ATTACK 🚀")
        
        self.log("EPIC", "⚡ INITIATING CONTRIBUTION STORM ⚡", "")
        self.log("INFO", f"Strategy: Random amounts, distributed across all {len(self.projects)} projects", "📋")
        print()
        
        # Shuffle backers for randomness
        random.shuffle(self.backers)
        
        # Calculate target amounts per project based on their ACTUAL hard caps
        # These should exceed project limits to ensure we hit the caps
        project_targets = [
            {"project": self.projects[0], "target": 12000, "remaining": 12000},  # $10k hard cap
            {"project": self.projects[1], "target": 12000, "remaining": 12000},  # $10k hard cap + auto-finalize
            {"project": self.projects[2], "target": 20000, "remaining": 20000},  # Batched, supply limited
            {"project": self.projects[3], "target": 18000, "remaining": 18000},  # $15k hard cap
        ]
        
        contribution_round = 0
        depleted_backers = set()  # Track backers who have run out of iUSD
        max_rounds = 1000  # Safety limit to prevent infinite loops
        
        while any(p["remaining"] > 0 for p in project_targets) and contribution_round < max_rounds:
            contribution_round += 1
            
            if contribution_round % 25 == 1:
                self.log_divider("─", 80)
                self.log("EPIC", f"📢 CONTRIBUTION ROUND #{contribution_round}", "")
                self.log("INFO", f'💭 "{self.random_satoshi_quote()[:60]}..."', "")
                self.log_divider("─", 80)
            
            # Pick a random backer with their index for ITC wallet assignment
            # Skip backers we know are depleted
            available_backers = [(i, b) for i, b in enumerate(self.backers) 
                                if b["username"] not in depleted_backers]
            
            if not available_backers:
                self.log("WARNING", "All backers depleted! Ending contribution phase.", "⚠️")
                break
            
            backer_index, backer = random.choice(available_backers)
            
            # Pick a random project that still needs funding
            active_projects = [p for p in project_targets if p["remaining"] > 0]
            if not active_projects:
                break
            
            target = random.choice(active_projects)
            project = target["project"]
            
            # Random contribution amount ($10 - $500, but not more than remaining)
            max_amount = min(500, target["remaining"])
            if max_amount < 10:
                target["remaining"] = 0
                continue
            
            amount = random.uniform(10, max_amount)
            amount = round(amount, 2)
            
            # Make the contribution with ITC wallet based on backer index
            result = await self.make_contribution(backer, project, amount, backer_index)
            
            if result == "success":
                target["remaining"] -= amount
            elif result == "depleted":
                # Mark this backer as depleted so we skip them in future rounds
                depleted_backers.add(backer["username"])
            
            # Small delay to not overwhelm the server
            await asyncio.sleep(0.05)
            
            # Status update every 50 contributions
            if self.stats["contributions_made"] % 50 == 0 and self.stats["contributions_made"] > 0:
                print()
                self.log("INFO", "📊 CURRENT STATUS:", "")
                for pt in project_targets:
                    project_title = pt["project"].get("title", "Unknown")[:35]
                    remaining = pt["remaining"]
                    target_amt = pt["target"]
                    progress = ((target_amt - remaining) / target_amt) * 100
                    bar = "█" * int(progress / 5) + "░" * (20 - int(progress / 5))
                    self.log("INFO", f"  [{bar}] {progress:5.1f}% - {project_title}", "")
                print()
        
        # ═══════════════════════════════════════════════════════════════════
        # PHASE 6: CHECK FINAL PROJECT STATES
        # ═══════════════════════════════════════════════════════════════════
        self.log_section("PHASE 6: FINAL PROJECT STATUS CHECK")
        
        for project in self.projects:
            project_id = project.get("project_id") or project.get("id")
            status = await self.get_project_status(project_id)
            
            title = project.get("title", "Unknown")[:50]
            current_status = status.get("status", "unknown")
            raised = float(status.get("raised", 0) or 0)
            hard_cap = float(status.get("hard_cap", 0) or 0)
            # Lua script uses 'tokens_issued' not 'tokens_sold'
            tokens_issued = float(status.get("tokens_issued", 0) or status.get("tokens_sold", 0) or 0)
            max_supply = float(status.get("max_supply", 0) or 0)
            
            print()
            self.log("INFO", f"📋 {title}", "")
            self.log("INFO", f"   └─ Status: {current_status.upper()}", "")
            self.log("INFO", f"   └─ Raised: ${raised:,.2f} / ${hard_cap:,.2f} ({(raised/hard_cap*100) if hard_cap > 0 else 0:.1f}%)", "")
            self.log("INFO", f"   └─ Tokens: {tokens_issued:,.0f} / {max_supply:,.0f} issued", "")
        
        # ═══════════════════════════════════════════════════════════════════
        # COMPLETE
        # ═══════════════════════════════════════════════════════════════════
        await self.close_client()
        self.print_final_stats()


async def main():
    """Main entry point"""
    print("\n" + "="*100)
    print("🚀 iFUND LAUNCHPAD STRESS TEST SIMULATOR 🚀")
    print("="*100 + "\n")
    
    # Get admin password from env or input
    admin_password = os.environ.get("STRESS_TEST_PASSWORD", "").strip()
    if not admin_password:
        try:
            admin_password = input("🔐 Enter admin password for 'interchained': ").strip()
        except EOFError:
            print("❌ Password required! Set STRESS_TEST_PASSWORD env var for non-interactive mode.")
            return
    
    if not admin_password:
        print("❌ Password required!")
        return
    
    print()
    
    simulator = StressTestSimulator()
    await simulator.run_simulation(admin_password)


if __name__ == "__main__":
    asyncio.run(main())
