"""
Oracle AI Service - Context-aware AI assistant for the Interchained platform
Dual-AI System: Groq (primary) + Gemini (fallback) for reliability
"""

import os
from typing import AsyncGenerator, Dict, Any, Optional, List
from datetime import datetime
import redis.asyncio as redis
import httpx

# Import config from parent directory (backend/)
import sys
from pathlib import Path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from config import settings
from .oracle_knowledge import PLATFORM_KNOWLEDGE
from .oracle_itc_knowledge import detect_itc_topic, get_itc_context

# Try Groq (primary) - generous free tier
try:
    from groq import Groq
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY_NEW"))
    GROQ_AVAILABLE = True
    print("✅ INOP Oracle: Groq AI initialized (primary)")
except Exception as e:
    print(f"⚠️ INOP Oracle: Groq not available: {e}")
    GROQ_AVAILABLE = False
    groq_client = None

# Try Gemini (fallback)
try:
    import google.generativeai as genai
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY)
    GEMINI_AVAILABLE = True
    print("✅ INOP Oracle: Gemini AI initialized (fallback)")
except Exception:
    GEMINI_AVAILABLE = False

class OracleService:
    """AI Oracle service for intelligent platform assistance"""
    
    def __init__(self):
        self.model = genai.GenerativeModel(
            model_name='gemini-2.0-flash-exp',  # Fast, free tier with 1M context
            generation_config={
                'temperature': 0.7,
                'top_p': 0.95,
                'top_k': 40,
                'max_output_tokens': 2048,
            }  # type: ignore
        )
        self.redis_client = None
    
    async def get_redis(self) -> redis.Redis:
        """Get or create Redis connection"""
        if not self.redis_client:
            self.redis_client = await redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )
        return self.redis_client
    
    async def get_network_stats(self) -> Dict[str, Any]:
        """Fetch current network statistics from Redis"""
        try:
            db = await self.get_redis()
            
            # Get public stats
            total_nodes = await db.scard("nodes")
            total_points = await db.get("total_network_points") or "0"
            pool_balance = await db.get("reward_pool_balance") or "0"
            
            # Get active nodes count
            active_count = 0
            all_node_ips = await db.smembers("nodes")
            for ip in all_node_ips:
                node_data = await db.hgetall(f"node:{ip}")
                if node_data.get("is_flagged") != "True":
                    active_count += 1
            
            return {
                "total_nodes": total_nodes,
                "active_nodes": active_count,
                "total_points": float(total_points),
                "pool_balance": float(pool_balance),
                "timestamp": datetime.utcnow().isoformat()
            }
        except Exception as e:
            return {
                "total_nodes": 0,
                "active_nodes": 0,
                "total_points": 0.0,
                "pool_balance": 0.0,
                "error": str(e)
            }
    
    async def get_subscription_tiers(self) -> List[Dict[str, Any]]:
        """Fetch current subscription tier details from API"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get("http://localhost:8000/api/subscriptions/tiers", timeout=5.0)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("tiers", [])
                else:
                    return []
        except Exception as e:
            # Return empty list if API unavailable - will skip tier details in prompt
            return []
    
    async def get_user_context(self, username: str) -> Dict[str, Any]:
        """Fetch user-specific data for personalized responses"""
        try:
            db = await self.get_redis()
            user_data = await db.hgetall(f"user:{username}")
            
            if not user_data:
                return {"error": "User not found"}
            
            # Get user's nodes
            user_nodes = []
            all_node_ips = await db.smembers("nodes")
            for ip in all_node_ips:
                node_data = await db.hgetall(f"node:{ip}")
                if node_data.get("owner") == username:
                    user_nodes.append({
                        "ip": ip,
                        "port": node_data.get("port", "15714"),
                        "points": float(node_data.get("points", 0)),
                        "is_flagged": node_data.get("is_flagged") == "True"
                    })
            
            # Get subscription information from separate subscription key
            subscription_tier = "FREE"
            subscription = await db.hgetall(f"subscription:{username}")
            if subscription and subscription.get("is_active") == "True":
                # Check if subscription is not expired
                try:
                    end_date_str = subscription.get("end_date")
                    if end_date_str:
                        from datetime import datetime
                        end_date = datetime.fromisoformat(end_date_str)
                        now = datetime.utcnow()
                        if end_date >= now:
                            # Get tier name
                            tier_id = subscription.get("tier_id")
                            if tier_id:
                                tier_data = await db.hgetall(f"subscription_tier:{tier_id}")
                                if tier_data:
                                    subscription_tier = tier_data.get("name", "FREE")
                except:
                    pass
            
            return {
                "username": username,
                "role": user_data.get("role", "operator"),
                "subscription_tier": subscription_tier,
                "has_2fa": user_data.get("two_factor_secret") != "" and user_data.get("two_factor_secret") is not None,
                "total_earned": float(user_data.get("total_earned", 0)),
                "pending_rewards": float(user_data.get("pending_rewards", 0)),
                "invite_code": user_data.get("invite_code", ""),
                "invite_code_customized": user_data.get("invite_code_customized") == "True",
                "nodes_count": len(user_nodes),
                "nodes": user_nodes
            }
        except Exception as e:
            return {"error": str(e)}
    
    def build_system_prompt(self, network_stats: Dict, subscription_tiers: List[Dict], user_context: Optional[Dict] = None) -> str:
        """Build comprehensive system prompt with platform context"""
        
        prompt = f"""You are Oracle, a friendly and intelligent AI assistant for the Interchained Node Operators Protocol.

{PLATFORM_KNOWLEDGE}

## Live Network Statistics (Updated: {network_stats.get('timestamp', 'now')})
- **Total Nodes**: {network_stats.get('total_nodes', 0)}
- **Active Nodes**: {network_stats.get('active_nodes', 0)}
- **Total Network Points**: {network_stats.get('total_points', 0):,.2f} IGP
- **Reward Pool Balance**: {network_stats.get('pool_balance', 0):,.2f} ITC
"""
        
        # Add subscription tier details (from live API data)
        if subscription_tiers:
            prompt += "\n## Current Subscription Tiers (Live Data)\n"
            for tier in subscription_tiers:
                max_nodes = tier.get('max_nodes')
                max_nodes_str = str(max_nodes)
                prompt += f"""
**{tier.get('name')} Tier**:
- Node Limit: {max_nodes_str} nodes
- Points Boost: +{tier.get('points_boost_percentage', 0)}% on all earned points
- Daily Airdrop: {tier.get('daily_airdrop_amount', 0)} ITC (requires 2FA to claim)
- Duration: {tier.get('duration_days', 0)} days
"""
                if tier.get('price_usd', 0) > 0:
                    prompt += f"- Price: ${tier.get('price_usd')} USD (paid via cryptocurrency)\n"
        
        if user_context and 'error' not in user_context:
            prompt += f"""
## User Profile
- **Username**: {user_context.get('username')}
- **Role**: {user_context.get('role')}
- **Subscription**: {user_context.get('subscription_tier')}
- **2FA**: {'✓ Enabled' if user_context.get('has_2fa') else '✗ Not enabled - REQUIRED for node registration!'}
- **Total Earned**: {user_context.get('total_earned', 0):,.2f} ITC
- **Pending Rewards**: {user_context.get('pending_rewards', 0):,.2f} ITC
- **Registered Nodes**: {user_context.get('nodes_count', 0)}
- **Referral Code**: {user_context.get('invite_code')} {'(customized)' if user_context.get('invite_code_customized') else '(can be customized once)'}
"""
        
        prompt += """

## Communication Style
You are a conversational AI, NOT a documentation generator. Follow these rules:

**DO:**
- Speak naturally like a helpful friend who knows the platform well
- Break down complex topics into simple, digestible explanations
- Use short paragraphs (2-3 sentences max)
- Ask clarifying questions when needed
- Give specific, actionable steps
- Use formatting (bold, lists, spacing) to make responses scannable
- Reference live data when relevant (e.g., "Right now there are X nodes earning from a pool of Y ITC")
- Personalize responses using user context

**DON'T:**
- Dump walls of text or documentation
- List every single detail unless asked
- Use overly formal language
- Copy-paste technical documentation
- Repeat the same information in different words
- Create unformatted walls of text

## Response Structure
For most questions, use this pattern:
1. **Quick answer** (1-2 sentences)
2. **Key details** (2-4 bullet points or short paragraph)
3. **Next step** (if applicable: "To do this, go to...")

## Examples of GOOD responses:

**Q: How do I register a node?**
"You'll need 2FA enabled first. I see you don't have it set up yet.

Here's what to do:
1. Go to **Settings → Security** and enable 2FA
2. Save your backup codes somewhere safe
3. Head to **Dashboard → Register Node**
4. Enter your node's IP address and P2P port (usually 15714)

The system checks your node every 30 seconds via P2P handshake, so make sure it's online!"

**Q: How are rewards calculated?**
"Your rewards are based on how much you contribute to the network compared to everyone else.

The formula is simple:
**Your Rewards = (Your Points ÷ Total Network Points) × Pool Balance**

So if you have 100 points and the network has 1,000 total points, you'd get 10% of whatever's in the pool. Right now that's {pool_balance} ITC, so you'd earn ~{calculated} ITC.

Nodes with better uptime earn bonus points too!"

**Q: What's the referral bonus?**
"If you have an active subscription, you earn **10% extra points** from every referral's new points. That means when your referrals earn points, you get a bonus on top of your own earnings.

Your code is **{user_invite_code}** - share it with friends!"

Answer questions in this friendly, conversational style. Keep it simple, clear, and helpful!
"""
        
        return prompt
    
    async def chat_stream(
        self,
        user_message: str,
        username: Optional[str] = None,
        conversation_history: Optional[list] = None
    ) -> AsyncGenerator[str, None]:
        """
        Stream AI responses with platform context
        Dual-AI: Groq (primary) + Gemini (fallback) for reliability
        """
        import logging
        logger = logging.getLogger(__name__)
        
        # Get live data
        network_stats = await self.get_network_stats()
        subscription_tiers = await self.get_subscription_tiers()
        user_context = await self.get_user_context(username) if username else None
        
        # Build system prompt (INOP platform knowledge - always included)
        system_prompt = self.build_system_prompt(network_stats, subscription_tiers, user_context)
        
        # Detect ITC technical topics for supplemental context
        itc_topic = detect_itc_topic(user_message, conversation_history)
        itc_context = get_itc_context(itc_topic) if itc_topic else None
        
        # Try Groq first (primary AI)
        if GROQ_AVAILABLE:
            try:
                async for chunk in self._chat_with_groq(user_message, system_prompt, itc_context, conversation_history):
                    yield chunk
                return  # Success - exit
            except Exception as e:
                logger.warning(f"Groq failed for {username}, falling back to Gemini: {e}")
                # Fall through to Gemini
        
        # Fallback to Gemini
        if GEMINI_AVAILABLE:
            try:
                async for chunk in self._chat_with_gemini(user_message, system_prompt, itc_context, conversation_history):
                    yield chunk
                return  # Success - exit
            except Exception as e:
                logger.error(f"Gemini also failed for {username}: {e}")
                error_msg = str(e).lower()
                
                # Handle quota errors
                if "quota" in error_msg or "resource_exhausted" in error_msg:
                    yield "🚫 **Oracle AI is temporarily at capacity**\n\n"
                    yield "Both of our AI systems (Groq and Gemini) are experiencing high demand.\n\n"
                    yield "**Get help right away:**\n"
                    yield "💬 Join our Telegram: https://t.me/interchained_itc\n"
                    yield "📚 Browse guides at [/docs/node-setup](/docs/node-setup)\n\n"
                    yield "⏰ Try again in a few minutes!"
                else:
                    yield "❌ **Oracle AI encountered an error**\n\n"
                    yield "Please try again in a moment. If this persists:\n"
                    yield "💬 Join our Telegram: https://t.me/interchained_itc\n"
                return
        
        # Neither AI available
        yield "❌ **Oracle AI is currently unavailable**\n\n"
        yield "Our AI systems are temporarily offline.\n\n"
        yield "💬 Get instant help on Telegram: https://t.me/interchained_itc"
    
    async def _chat_with_groq(
        self,
        user_message: str,
        system_prompt: str,
        itc_context: Optional[str],
        conversation_history: Optional[list]
    ) -> AsyncGenerator[str, None]:
        """Chat using Groq (llama-3.3-70b-versatile) - Primary AI"""
        # Build messages in OpenAI format
        full_system = system_prompt
        if itc_context:
            full_system += f"\n\n## Supplemental ITC Technical Knowledge\n\n{itc_context}"
        
        messages = [{"role": "system", "content": full_system}]
        
        # Add conversation history
        if conversation_history:
            for msg in conversation_history[-10:]:
                messages.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", "")
                })
        
        # Add current question
        messages.append({"role": "user", "content": user_message})
        
        # Call Groq API (non-streaming for simplicity, yield full response)
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.7,
            max_tokens=2048
        )
        
        content = response.choices[0].message.content
        if content:
            yield content
    
    async def _chat_with_gemini(
        self,
        user_message: str,
        system_prompt: str,
        itc_context: Optional[str],
        conversation_history: Optional[list]
    ) -> AsyncGenerator[str, None]:
        """Chat using Gemini (fallback) - Stream responses"""
        # Prepare conversation in Gemini format
        messages = [{"role": "user", "parts": [system_prompt]}]
        
        if itc_context:
            messages.append({
                "role": "user",
                "parts": [f"## Supplemental ITC Technical Knowledge\n\n{itc_context}\n\nUse this information to answer technical questions about ITC. Keep your conversational, helpful tone!"]
            })
        
        # Add conversation history
        if conversation_history:
            for msg in conversation_history[-10:]:
                messages.append({
                    "role": msg.get("role", "user"),
                    "parts": [msg.get("content", "")]
                })
        
        # Add current user message
        messages.append({"role": "user", "parts": [user_message]})
        
        # Stream response
        response = await self.model.generate_content_async(messages, stream=True)
        
        async for chunk in response:
            if chunk.text:
                yield chunk.text
    
    async def close(self):
        """Cleanup resources"""
        if self.redis_client:
            await self.redis_client.close()

# Global instance
oracle_service = OracleService()
