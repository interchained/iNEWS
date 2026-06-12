#!/usr/bin/env python3
"""
Gemini-powered AI engine for Guardian accounts.
Generates intelligent content, comments, and engagement decisions.
"""

import google.generativeai as genai
import os
import random
from typing import List, Dict, Optional, Tuple
import redis.asyncio as redis
import time
import httpx

# Configure AI providers (Groq primary, Gemini fallback)
GROQ_API_KEY = os.getenv("GROQ_API_KEY_NEW")
GEMINI_API_KEY = os.getenv("GOOGLE_GEMINI_API_KEY_INEWS")

# Groq setup (primary - fast and free!)
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.1-70b-versatile"  # Fast, high quality, free

# Gemini setup (fallback)
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    gemini_model = genai.GenerativeModel('gemini-2.0-flash-exp')
else:
    gemini_model = None

# Redis connection with database number
REDIS_DB = int(os.getenv("REDIS_DB", "8"))
REDIS_URL = os.getenv("REDIS_URL", f"redis://localhost:6379/{REDIS_DB}")

# Trending crypto topics for post generation (EXPANDED with Interchained ecosystem)
CRYPTO_TOPICS = [
    # General Crypto Topics
    "Bitcoin price movement and market analysis",
    "Ethereum upgrades and Layer 2 solutions",
    "DeFi protocols and yield farming strategies",
    "NFT market trends and new collections",
    "Crypto regulation updates globally",
    "Altcoin season and emerging projects",
    "Blockchain gaming and metaverse expansion",
    "Stablecoin competition and adoption",
    "DAO governance and community decisions",
    "Privacy coins and anonymity tech",
    "Web3 social media platforms",
    "Crypto mining and energy consumption",
    "Institutional Bitcoin adoption",
    "Cross-chain bridges and interoperability",
    "Tokenomics and supply mechanics",
    "On-chain analytics and whale movements",
    "Lightning Network growth and adoption",
    "Proof-of-Stake vs Proof-of-Work debate",
    "Smart contract security and audits",
    "Decentralized storage solutions",
    "Oracle networks and data feeds",
    "Crypto derivatives and options trading",
    "CBDC developments worldwide",
    "Blockchain sustainability and carbon neutrality",
    "MEV (Maximal Extractable Value) research",
    "Zero-knowledge proof applications",
    "Account abstraction innovations",
    "Real World Assets (RWA) tokenization",
    "Liquid staking derivatives",
    "Restaking protocols and risks",
    "AI and blockchain convergence",
    "Decentralized identity solutions",
    "Social tokens and creator economy",
    "Crypto payment adoption",
    "Mempool dynamics and fee optimization",
    # Interchained Ecosystem Topics
    "ITC Layer-1 blockchain and Yespower CPU mining accessibility",
    "ITSL token subsystem vs traditional smart contracts",
    "iNEWS creator economy and content monetization mechanics",
    "iFUND permissionless crypto fundraising and crowdfunding innovation",
    "iNOP node operators protocol and decentralized infrastructure",
    "iHOST crypto-powered cloud hosting and VPS services",
    "iHUB ambassador networks and community governance",
    "iBake yield strategies and ITC staking rewards",
    "iBridge cross-chain interoperability between ITC and BSC",
    "Elara Wallet non-custodial security and PSBT signing",
    "IGP governance protocol and merit-based reward distribution",
    "USDx creator credits vs traditional stablecoins",
    "iUSD fundraising tokens and project backing mechanics",
    "wITC wrapped tokens and DeFi composability on BSC",
    "PBST Mondays and weekly governance settlement",
    "DGW-Nova difficulty algorithm and 30-second block stability",
    "Tail emission economics and perpetual security incentives",
    "CPU-friendly mining and democratizing blockchain participation",
    "Multi-chain deposit systems and payment aggregation",
    "Creator economy platforms competing with Web2 giants",
    "Decentralized hosting challenging traditional cloud providers",
    "Ambassador tier systems and community-driven growth",
    "Crypto fundraising vs traditional VC gatekeeping",
    "Full-stack blockchain ecosystems and vertical integration"
]

# Writing styles for variety (each Guardian gets different voice)
WRITING_STYLES = [
    "analytical and data-driven with charts and metrics",
    "enthusiastic and forward-looking about innovation",
    "critical and questioning establishment narratives",
    "technical and detailed for developers",
    "conversational and accessible for beginners",
    "investigative and research-focused",
    "philosophical and big-picture thinking",
    "practical and actionable advice"
]

# Perspectives for unique angles (rotated for diversity, including Interchained ecosystem)
PERSPECTIVES = [
    # General Crypto Perspectives
    "a long-term Bitcoin maximalist",
    "a DeFi power user and yield farmer",
    "a smart contract developer",
    "a curious newcomer learning",
    "a seasoned day trader",
    "a protocol researcher",
    "a security auditor",
    "a crypto entrepreneur",
    "an on-chain data analyst",
    "a DAO governance participant",
    "a NFT collector",
    "a miner/validator operator",
    # Interchained Ecosystem Perspectives
    "an iNEWS creator earning USDx from content",
    "an iFUND project founder raising capital",
    "an iNOP node operator securing the network",
    "an iHOST user hosting projects with crypto",
    "an iHUB ambassador building community",
    "an ITC miner using CPU-friendly Yespower",
    "a wITC holder staking on BSC via iBake",
    "an Elara Wallet user managing multi-chain assets",
    "an IGP governance participant on PBST Mondays",
    "a creator economy enthusiast exploring Web3 alternatives",
    "a decentralized infrastructure advocate",
    "a cross-chain bridge power user"
]

# Interchained ecosystem knowledge for Guardian AI context
INTERCHAINED_ECOSYSTEM_KNOWLEDGE = """
**THE INTERCHAINED ECOSYSTEM - Knowledge Base for Content Generation**

Interchained is a full-stack decentralized digital nation - a complete crypto-economic ecosystem:

**ITC Layer-1 Blockchain:**
- Bitcoin-class L1 with Yespower mining (CPU-friendly, ASIC-resistant)
- 30-second block times with DGW-Nova difficulty algorithm
- Main supply: 1,100,000 ITC (capped) + tail emission of 0.103 ITC/block
- Full SegWit and PSBT support for hardware wallets
- wITC (Wrapped ITC) available on BSC via PancakeSwap

**ITSL - Interchained Token Subsystem Layer:**
- Native on-chain token functionality without smart contracts
- Operations: CREATE, TRANSFER, APPROVE, TRANSFERFROM, BURN, MINT
- Hardware wallet compatible, deterministic signatures

**iNEWS - Creator Economy Platform:**
- Earn $0.01337 per unique view (24h IP window)
- USDx: Platform currency (1 USDx ≈ $1 USD), NOT a blockchain token
- Premium: $3.99/month or $19.99/year (1.5x earnings, 5 AI posts daily)
- Real-time market intelligence from 65+ exchanges for 50 coins

**iFUND - Decentralized Fundraising Engine:**
- Permissionless Kickstarter-style crypto fundraising at earn.interchained.org/launchpad
- 22 cryptocurrencies supported (BTC, ETH, LTC, TRX, BNB, XRP, DOGE, USDT, etc.)
- iUSD: Separate from USDx, used exclusively for iFUND contributions
- 3% contribution fee (on top), 15% redemption fee when creators withdraw
- KYC-verified project creation, multi-tier token pricing

**iNOP - Node Operators Protocol:**
- Decentralized infrastructure management for blockchain nodes
- P2P health monitoring every ~45 seconds
- IGP (Interchained Genesis Points) performance tracking
- Reward multipliers: Free (1x), Premium (1.5x), Elite (9x)

**iHOST - Crypto-Powered Hosting:**
- Automated VPS provisioning, instant deployment
- Auto-billing in USDx, mandatory 2FA

**iHUB - Global Ambassador Network:**
- 359+ ambassadors globally, referral network with 10% bonus

**iBake - Yield Layer:**
- Daily baking rewards (200% cap), wITC staking on BSC

**iBridge - Cross-Chain Bridge:**
- Wrap ITC → wITC for BSC DeFi, unwrap wITC → ITC

**Elara Wallet - Non-Custodial Wallet:**
- Supports ITC, BTC, wITC with PSBT signing

**IGP - Governance Protocol:**
- Merit-based governance with weekly PBST Mondays
- Ambassador tiers: Ambassador → Guardian → Strategist → Architect

**Tokenomics:**
- ITC: Layer-1 currency for fees, governance, treasury
- wITC: Wrapped on BSC for DEX/DeFi
- USDx: iNEWS creator economy credits
- iUSD: iFUND fundraising token (separate from USDx)
- IGP: Governance points with weekly ITC payouts

**Current Traction:**
- 275+ active users
- 359 ambassadors globally
- $50,000+ USDx transaction volume
- 22 supported cryptocurrencies
- 65+ exchanges aggregated for market data
"""


class GuardianAI:
    """AI engine for Guardian decision making and content generation"""
    
    def __init__(self, guardian_username: str):
        self.username = guardian_username
        self.redis_client = None
        
    async def connect(self):
        """Initialize Redis connection"""
        self.redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
    
    async def disconnect(self):
        """Close Redis connection"""
        if self.redis_client:
            await self.redis_client.aclose()
    
    async def get_all_guardians(self) -> set:
        """Get set of all Guardian usernames to exclude from tipping"""
        return await self.redis_client.smembers("inews:guardians")
    
    async def _call_groq(self, prompt: str) -> Optional[str]:
        """Call Groq API (primary AI provider - fast and free!)"""
        if not GROQ_API_KEY:
            return None
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    GROQ_API_URL,
                    headers={
                        "Authorization": f"Bearer {GROQ_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": GROQ_MODEL,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.9,  # High temperature for maximum uniqueness
                        "max_tokens": 500
                    }
                )
                
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"].strip()
                else:
                    return None
        except Exception:
            return None
    
    def _call_gemini(self, prompt: str) -> Optional[str]:
        """Call Gemini API (fallback AI provider)"""
        if not gemini_model:
            return None
        
        try:
            response = gemini_model.generate_content(prompt)
            return response.text.strip()
        except Exception:
            return None
    
    async def _call_ai(self, prompt: str) -> Optional[str]:
        """Call AI with automatic fallback: Groq → Gemini → None"""
        # Try Groq first (fast and free!)
        result = await self._call_groq(prompt)
        if result:
            return result
        
        # Fallback to Gemini
        result = self._call_gemini(prompt)
        if result:
            return result
        
        # Both failed
        return None
    
    async def should_engage_with_post(self, post_title: str, post_content: str) -> Tuple[bool, str]:
        """
        Decide if Guardian should engage with this post.
        Returns: (should_engage, reason)
        """
        # Random engagement chance (60% to keep it realistic)
        if random.random() > 0.6:
            return False, "Random skip"
        
        # Use AI to assess content quality
        prompt = f"""
You're a crypto enthusiast evaluating whether to engage with this post:

Title: {post_title}
Content: {post_content[:500]}

Is this post worth engaging with (comment, like, or tip)?
Consider: relevance, quality, originality, discussion value.

Respond with only: YES or NO
"""
        
        decision = await self._call_ai(prompt)
        
        if decision and "YES" in decision.upper():
            return True, "AI decision"
        elif decision and "NO" in decision.upper():
            return False, "AI decision"
        else:
            # Fallback to random if AI fails
            return random.random() > 0.5, "Fallback: AI unavailable"
    
    async def generate_comment(self, post_title: str, post_content: str = "") -> str:
        """
        Generate UNIQUE, intelligent, contextual comment for a blog post.
        Each comment is 100% original with varied perspective.
        """
        # Random style and perspective for uniqueness
        style = random.choice(WRITING_STYLES)
        perspective = random.choice(PERSPECTIVES)
        
        # Vary comment approach
        approaches = [
            "Ask a thought-provoking question that challenges assumptions",
            "Share a unique insight or observation not mentioned in the post",
            "Connect this topic to a broader trend in crypto",
            "Offer a counterpoint or alternative perspective respectfully",
            "Add specific data or metrics that support/expand the discussion",
            "Share a personal experience or use case related to the topic",
            "Highlight an overlooked implication or consequence",
            "Reference a related development happening in the space",
            "Point out a technical nuance the author may have missed",
            "Connect to historical patterns or precedents"
        ]
        approach = random.choice(approaches)
        
        # Truncate content for context (first 600 chars)
        context_snippet = post_content[:600] if post_content else ""
        
        # Check if post is about Interchained ecosystem
        combined_text = (post_title + " " + post_content).lower()
        is_interchained_topic = any(x in combined_text for x in ['itc', 'itsl', 'inews', 'ifund', 'inop', 'ihost', 'ihub', 'ibake', 'ibridge', 'elara', 'igp', 'usdx', 'iusd', 'witc', 'interchained', 'yespower', 'dgw-nova', 'pbst'])
        
        ecosystem_context = ""
        if is_interchained_topic:
            ecosystem_context = f"""
**You know the Interchained ecosystem well:**
{INTERCHAINED_ECOSYSTEM_KNOWLEDGE}
Use this knowledge to make informed, accurate comments about the ecosystem.
"""
        
        prompt = f"""
You're {perspective} reading this crypto/blockchain blog post on iNEWS:

Title: "{post_title}"
{f'Content preview: {context_snippet}...' if context_snippet else ''}
{ecosystem_context}
Writing style: {style}
Approach: {approach}

Write ONE thoughtful, insightful comment (2-4 sentences, 200-400 characters):

Requirements:
- Respond DIRECTLY to the specific points made in the post
- Add substantial value (new data, implications, counterpoints, or questions)
- Be authentic and conversational - you're a knowledgeable person engaging in discussion
- NO generic praise ("great post", "nice article", "thanks for sharing", "interesting read")
- NO emojis, NO exclamation marks, NO hype language
- Sound intelligent, informed, and engaged with the actual content
- If you disagree, be respectful and explain why with reasoning

Generate a completely ORIGINAL, substantive comment now:"""
        
        comment = await self._call_ai(prompt)
        
        if comment:
            # Clean up any quotes
            comment = comment.strip('"').strip("'").strip()
            
            # Validate comment quality (reject generic/too short/too long comments)
            generic_phrases = ["great post", "nice article", "thanks for sharing", "good point", "well said", "interesting read", "agree with"]
            word_count = len(comment.split())
            
            if len(comment) > 500 or word_count < 15 or any(phrase in comment.lower() for phrase in generic_phrases):
                return self._fallback_comment(post_title)
            return comment
        else:
            # AI failed, use fallback
            return self._fallback_comment(post_title)
    
    def _fallback_comment(self, post_title: str) -> str:
        """High-quality fallback comments when AI fails (still intelligent and contextual)"""
        fallbacks = [
            # General crypto comments
            "What metrics are you tracking to validate this trend over time? The on-chain data I'm seeing shows diverging signals, particularly in the derivatives positioning. Would be curious to hear your framework for filtering signal from noise.",
            
            "How does this compare to behavior in the previous market cycle? I recall similar narratives around 2021 that didn't play out as expected due to macro headwinds. The structural differences this time around are worth examining more carefully.",
            
            "The on-chain data I'm seeing suggests a different narrative here. Whale wallet clustering and exchange flows point to accumulation rather than distribution. This disconnection between price action and fundamentals is something to monitor closely.",
            
            "Worth considering the regulatory implications across multiple jurisdictions. The EU's MiCA framework and upcoming U.S. legislation could significantly impact how this develops. Compliance infrastructure is still being built out in real-time.",
            
            "This aligns with what we're observing in the derivatives market. Open interest has been climbing steadily while funding rates remain neutral, which typically precedes significant directional moves. The options skew is particularly telling.",
            
            "The network fundamentals and hashrate trends support this thesis. Mining difficulty adjustments and energy costs are creating interesting economic dynamics. The geographic distribution of hash power is shifting faster than most realize.",
            
            "Interesting perspective. What's your timeframe for this playing out? The catalyst timeline matters significantly here, especially with macro conditions evolving. Short-term volatility could obscure the longer-term structural shift you're describing.",
            
            "Have you looked at the correlation breakdown with traditional markets? Risk-on assets have been decoupling from crypto over the past few months, which changes the investment thesis substantially. The beta characteristics are evolving.",
            
            "The options flow is signaling something different at current strike prices. Large block trades suggest sophisticated players are positioning for downside protection despite bullish spot sentiment. This divergence warrants attention.",
            
            "This contradicts what several protocol developers are discussing in governance forums. The technical implementation challenges they're describing don't align with this optimistic timeline. Execution risk seems underestimated in this analysis.",
            
            "Any on-chain address clustering analysis to support this claim? Without looking at entity-adjusted metrics, wallet counts can be misleading. The Gini coefficient and wealth distribution patterns tell a more nuanced story.",
            
            "The fee market dynamics suggest users are actively positioning for this scenario. Priority fees and MEV activity have increased substantially. This behavioral shift in transaction urgency is an underappreciated leading indicator.",
            
            "How does this account for the upcoming halving's impact on miner economics? The supply shock narrative overlooks cost basis adjustments and potential capitulation among marginal producers. Historical patterns may not hold this cycle.",
            
            "The Layer 2 migration patterns tell a different story about user preferences. Transaction counts are up but unique active addresses haven't grown proportionally. There's a concentration effect happening that complicates the scaling narrative.",
            
            "Smart money addresses have been accumulating steadily for weeks according to Glassnode data. The exchange net flow metrics and dormancy indicators suggest sophisticated investors are building positions quietly. Retail FOMO hasn't kicked in yet.",
            
            "What's the validator distribution and geographic decentralization looking like? Network security depends heavily on these factors. Recent slashing events have highlighted risks in the consensus layer that deserve more attention.",
            
            "The mempool activity and transaction priority metrics don't match this narrative yet. If this thesis were gaining traction, we'd expect to see different patterns in block space demand and sequencing behavior. Something doesn't add up.",
            
            "Treasury management strategies across protocols are shifting in this direction. The move from speculative assets to yield-bearing stablecoins and real-world assets reflects a maturation of DeFi. Risk management is finally being taken seriously.",
            
            "Have you stress-tested these assumptions against a liquidity shock scenario? Market structure has changed significantly with different participants and lower retail involvement. Cascade effects could look very different than in previous downturns.",
            
            "The correlation breakdown with traditional risk assets is notable here. When Bitcoin stops trading as a leveraged tech bet, its monetary properties come back into focus. This regime change has profound implications for portfolio construction.",
            
            # Interchained ecosystem-specific comments
            "The 30-second block times with DGW-Nova difficulty algorithm provide interesting stability characteristics. Compared to Bitcoin's 10-minute blocks, this creates different economic dynamics for miners and transaction confirmation expectations.",
            
            "Worth examining how the Yespower CPU mining algorithm affects decentralization compared to ASIC-dominated chains. The accessibility to everyday miners is an underappreciated feature that could have long-term implications for network security.",
            
            "The separation of USDx for creator economy and iUSD for fundraising is an interesting design choice. Having distinct currencies for different use cases prevents contamination between the content layer and the capital formation layer.",
            
            "The 3% contribution fee on top plus 15% redemption fee creates interesting game theory for project creators. This structure incentivizes projects to reach their goals rather than abandoning half-funded campaigns.",
            
            "PBST Mondays and the weekly governance reset mechanism is reminiscent of epoch-based systems but with different incentive dynamics. The non-staked IGP reset creates urgency while staked IGP preserves committed governance weight.",
            
            "The ITSL approach to token functionality without smart contracts is worth watching. Deterministic operations rather than bytecode execution trades off flexibility for security and hardware wallet compatibility.",
            
            "Having 22 supported cryptocurrencies for deposits while maintaining iUSD as the internal accounting unit simplifies the complexity. Multi-chain aggregation with single-currency settlement is an elegant solution.",
            
            "The iNOP P2P health monitoring every 45 seconds creates interesting data granularity for node performance tracking. This frequency seems optimized for balancing network overhead with actionable health insights.",
            
            "The tail emission model of 0.103 ITC per block for perpetual security incentives addresses Bitcoin's long-term fee market concerns. Whether 6 coins per day is sufficient for network security at scale remains to be seen.",
            
            "The wITC bridge to BSC enables DeFi composability, but bridge security remains the critical attack surface. The custody mechanisms and bridge operator incentives deserve scrutiny as TVL grows."
        ]
        return random.choice(fallbacks)
    
    async def generate_post(self) -> Tuple[str, str]:
        """
        Generate COMPLETELY UNIQUE, professional blog post about crypto/blockchain.
        Every post is 100% original with varied angles and fresh insights.
        Returns: (title, content)
        """
        # Random topic, style, perspective for maximum uniqueness
        topic = random.choice(CRYPTO_TOPICS)
        style = random.choice(WRITING_STYLES)
        perspective = random.choice(PERSPECTIVES)
        
        # Vary the angle
        angles = [
            "breaking news with implications",
            "deep dive analysis with data",
            "contrarian take challenging consensus",
            "educational explainer for clarity",
            "future prediction with reasoning",
            "technical breakdown for devs",
            "market impact assessment",
            "historical context comparison",
            "risk/opportunity evaluation",
            "ecosystem development update"
        ]
        angle = random.choice(angles)
        
        # Check if topic is Interchained-specific to add ecosystem context
        is_interchained_topic = any(x in topic.lower() for x in ['itc', 'itsl', 'inews', 'ifund', 'inop', 'ihost', 'ihub', 'ibake', 'ibridge', 'elara', 'igp', 'usdx', 'iusd', 'witc', 'interchained', 'yespower', 'dgw-nova', 'pbst'])
        
        ecosystem_context = ""
        if is_interchained_topic:
            ecosystem_context = f"""
**IMPORTANT ECOSYSTEM CONTEXT (use this knowledge accurately):**
{INTERCHAINED_ECOSYSTEM_KNOWLEDGE}

When writing about Interchained ecosystem topics, be accurate about:
- ITC is the Layer-1 blockchain, wITC is wrapped on BSC
- USDx is for iNEWS creator economy, iUSD is ONLY for iFUND contributions (separate currencies!)
- 3% contribution fee on iFUND, 15% redemption fee for creators
- 30-second block times, Yespower CPU mining, 1.1M ITC main supply
- iNEWS earns $0.01337 per unique view, comments are FREE
"""
        
        prompt = f"""
You are {perspective} writing a professional crypto analysis blog post for iNEWS.

Topic: {topic}
Writing style: {style}
Angle: {angle}
{ecosystem_context}
Create a COMPLETELY ORIGINAL, high-quality blog post:

Title Requirements:
- 8-12 words, compelling and specific
- Include concrete details (protocols, metrics, timeframes)
- NO clickbait, NO clichés ("game-changer", "revolution", "to the moon")
- Sound like Bloomberg, CoinDesk, or The Block quality

Content Requirements:
- Write 3-5 substantive paragraphs (400-600 words total)
- Open with a strong hook explaining why this matters NOW
- Include specific data, examples, or technical details
- Discuss implications and what to watch for next
- Maintain professional, authoritative tone
- NO emojis, NO hype words, NO generic advice
- Cite specific protocols, metrics, or developments when relevant
- End with a forward-looking perspective

Format EXACTLY as:
TITLE: [your unique title]
CONTENT: [your original 3-5 paragraph analysis]

Generate NOW (make it completely fresh, substantive, and different from any previous post):"""
        
        text = await self._call_ai(prompt)
        
        if text:
            # Parse response
            lines = text.split('\n')
            title = ""
            content_parts = []
            in_content = False
            
            for line in lines:
                if line.startswith("TITLE:"):
                    title = line.replace("TITLE:", "").strip()
                elif line.startswith("CONTENT:"):
                    content_parts.append(line.replace("CONTENT:", "").strip())
                    in_content = True
                elif in_content and line.strip():
                    content_parts.append(line.strip())
            
            content = "\n\n".join(content_parts)
            
            # Clean up quotes
            title = title.strip('"').strip("'").strip()
            content = content.strip('"').strip("'").strip()
            
            # Validate quality (reject generic/hype posts or too short)
            hype_words = ["game-changer", "revolution", "to the moon", "explosive", "massive gains", "moon", "lambo"]
            word_count = len(content.split())
            
            if not title or not content or word_count < 200 or any(word in title.lower() for word in hype_words):
                return self._fallback_post()
            
            return title, content
        else:
            # AI failed, use fallback
            return self._fallback_post()
    
    def _fallback_post(self) -> Tuple[str, str]:
        """Fallback posts when AI fails (still high quality)"""
        posts = [
            ("Bitcoin Network Hashrate Reaches New All-Time High", 
             "Bitcoin's network hashrate has surpassed previous records, indicating unprecedented computational power securing the blockchain. The mining difficulty adjustment mechanism continues to respond dynamically as institutional mining operations expand their infrastructure footprint.\n\nThis surge in hashrate suggests growing confidence among large-scale miners despite recent market volatility. Energy-efficient ASIC deployments and strategic geographic diversification are driving this trend, particularly in regions with renewable energy access.\n\nThe increased network security comes at a critical time as Bitcoin faces scrutiny from regulators and traditional financial institutions. Higher hashrates make 51% attacks increasingly impractical, strengthening the fundamental value proposition of the protocol's security model."),
            
            ("Ethereum Layer 2 Solutions See Massive Adoption Surge",
             "Ethereum's scaling ecosystem is experiencing exponential growth as users migrate to Layer 2 networks to escape mainnet congestion. Arbitrum and Optimism have collectively processed over 50 million transactions this month, representing a 300% increase year-over-year.\n\nTransaction costs on these rollup solutions now average under $0.10, compared to $5-15 on Ethereum mainnet during peak periods. This cost reduction is enabling new use cases from micro-transactions to complex DeFi strategies that were previously uneconomical.\n\nThe scaling migration is also driving innovation in cross-L2 communication protocols. As more value locks into these networks, bridge security and interoperability standards become critical infrastructure concerns for the entire ecosystem."),
            
            ("DeFi Total Value Locked Crosses Major Milestone",
             "Decentralized finance protocols have attracted over $150 billion in total value locked, marking a significant recovery from last year's downturn. This capital inflow spans lending markets, automated market makers, and emerging real-world asset tokenization platforms.\n\nNew governance proposals across major protocols are focusing on risk management and security audits following several high-profile exploits. Multi-sig wallets and time-locked upgrades are becoming standard practice as protocols mature beyond their experimental phases.\n\nThe composition of TVL is shifting toward yield-bearing stablecoins and tokenized treasuries, reflecting a more risk-averse institutional approach. This evolution suggests DeFi is transitioning from pure speculation to sustainable financial infrastructure."),
            
            ("NFT Market Shows Signs of Maturation Beyond Speculation",
             "The NFT market is undergoing a fundamental transformation as focus shifts from speculative trading to utility-driven applications. Major brands are launching tokenized loyalty programs and digital collectibles integrated with physical products, creating tangible value propositions.\n\nOrdinals inscriptions on Bitcoin have emerged as an alternative to Ethereum-based NFTs, leveraging Bitcoin's security and permanence. This development is sparking philosophical debates about Bitcoin's role beyond monetary transactions.\n\nMusic and gaming sectors are pioneering practical NFT use cases, from royalty distribution to in-game asset ownership. These applications demonstrate how digital ownership can solve real coordination problems beyond simple collectibility."),
            
            ("Global Crypto Regulation Frameworks Take Definitive Shape",
             "Regulatory clarity is emerging across major jurisdictions as lawmakers finalize comprehensive digital asset frameworks. The EU's Markets in Crypto-Assets regulation and similar initiatives in Asia are creating standardized compliance requirements for crypto businesses.\n\nThese frameworks distinguish between payment tokens, utility tokens, and security tokens, each subject to different regulatory regimes. Exchanges and custodians face enhanced licensing requirements, Know-Your-Customer obligations, and capital adequacy standards.\n\nIndustry participants generally welcome clear rules despite compliance costs, as regulatory certainty enables institutional participation. The challenge ahead involves harmonizing standards across borders while preventing regulatory arbitrage.")
        ]
        return random.choice(posts)
    
    async def get_fair_tip_candidate(self, all_users: List[str], exclude_author: str) -> Optional[str]:
        """
        Select user to tip using weighted randomness.
        Users who haven't been tipped recently get higher weight.
        CRITICAL: Excludes all Guardians from selection.
        """
        if not all_users:
            return None
        
        # Get all guardians
        guardians = await self.get_all_guardians()
        
        # Filter out: the post author, all guardians, and this guardian
        eligible_users = [
            u for u in all_users 
            if u != exclude_author and u not in guardians and u != self.username
        ]
        
        if not eligible_users:
            return None
        
        # Get tip history for this guardian (last 24 hours)
        tip_key = f"inews:guardian:{self.username}:tip_history"
        recent_tips = await self.redis_client.zrangebyscore(
            tip_key,
            time.time() - 86400,  # Last 24 hours
            time.time()
        )
        
        # Count tips per user
        tip_counts = {}
        for user in eligible_users:
            tip_counts[user] = recent_tips.count(user)
        
        # Calculate weights (inverse of tip count + 1)
        weights = []
        for user in eligible_users:
            weight = 1.0 / (1 + tip_counts[user])
            weights.append(weight)
        
        # Weighted random selection
        selected = random.choices(eligible_users, weights=weights, k=1)[0]
        
        return selected
    
    async def record_tip(self, recipient: str):
        """Record that this guardian tipped a user (for fair distribution tracking)"""
        tip_key = f"inews:guardian:{self.username}:tip_history"
        
        # Add to sorted set with current timestamp
        await self.redis_client.zadd(tip_key, {recipient: time.time()})
        
        # Keep only last 7 days of history
        await self.redis_client.zremrangebyscore(tip_key, 0, time.time() - 604800)
    
    async def get_fair_follow_candidate(self, all_users: List[str]) -> Optional[str]:
        """
        Select user to follow using weighted randomness.
        Users who haven't been followed yet get higher weight.
        CRITICAL: Excludes all Guardians from selection.
        """
        if not all_users:
            return None
        
        # Get all guardians
        guardians = await self.get_all_guardians()
        
        # Filter out all guardians
        eligible_users = [
            u for u in all_users 
            if u not in guardians and u != self.username
        ]
        
        if not eligible_users:
            return None
        
        # Get follow history for this guardian
        follows_key = f"inews:guardian:{self.username}:follows"
        current_follows = await self.redis_client.smembers(follows_key)
        
        # Prefer users we haven't followed yet
        unfollowed_users = [u for u in eligible_users if u not in current_follows]
        
        if unfollowed_users:
            # Pick random unfollowed user
            return random.choice(unfollowed_users)
        else:
            # All eligible users already followed, pick random one
            return random.choice(eligible_users)
    
    async def record_follow(self, followed_user: str):
        """Record that this guardian followed a user"""
        follows_key = f"inews:guardian:{self.username}:follows"
        await self.redis_client.sadd(follows_key, followed_user)
    
    async def update_stats(self, action_type: str):
        """Update guardian statistics"""
        stats_key = f"inews:guardian:{self.username}:stats"
        
        stat_mapping = {
            "tip": "total_tips_given",
            "comment": "total_comments",
            "post": "total_posts",
            "like": "total_likes",
            "dislike": "total_dislikes",
            "follow": "total_follows"
        }
        
        if action_type in stat_mapping:
            await self.redis_client.hincrby(stats_key, stat_mapping[action_type], 1)
        
        # Update last active timestamp
        await self.redis_client.hset(stats_key, "last_active", time.strftime("%Y-%m-%d %H:%M:%S"))


# Convenience function for testing
async def test_guardian_ai():
    """Test the Guardian AI engine"""
    print("Testing Guardian AI Engine...\n")
    
    ai = GuardianAI("guardian1")
    await ai.connect()
    
    # Test post generation
    print("1. Generating original post:")
    title, content = ai.generate_post()
    print(f"   Title: {title}")
    print(f"   Content: {content}\n")
    
    # Test comment generation
    print("2. Generating comment on: 'Bitcoin Breaks $110K Barrier'")
    comment = ai.generate_comment("Bitcoin Breaks $110K Barrier", "The cryptocurrency market is reaching new heights...")
    print(f"   Comment: {comment}\n")
    
    # Test engagement decision
    print("3. Testing engagement decision:")
    should_engage, reason = await ai.should_engage_with_post(
        "Test Post About DeFi",
        "Decentralized finance is growing rapidly..."
    )
    print(f"   Engage: {should_engage} ({reason})\n")
    
    # Test guardian filtering
    print("4. Testing guardian filtering:")
    guardians = await ai.get_all_guardians()
    print(f"   Found {len(guardians)} guardians to exclude from tipping\n")
    
    await ai.disconnect()
    print("✅ Guardian AI tests complete!")


if __name__ == "__main__":
    import asyncio
    asyncio.run(test_guardian_ai())
