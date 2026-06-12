"""
iNEWS Oracle AI - Comprehensive Market Intelligence & Platform Assistant
Real-time access to pricing, order books, arbitrage data from 67+ exchanges
Plus: User profiles, posts, creator metadata, and platform actions

Dual-AI System:
- Primary: Groq (llama-3.3-70b-versatile) - Fast inference, generous free tier
- Fallback: Gemini 2.0 Flash - High quality, function calling support
"""
import json
from typing import Optional, Dict, List, Any
import httpx
from datetime import datetime
import redis.asyncio as redis
import os

# Try Groq (primary)
try:
    from groq import Groq
    from config import settings
    
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY_NEW"))
    GROQ_AVAILABLE = True
    print("✅ Groq AI initialized (primary)")
except Exception as e:
    print(f"⚠️ Groq AI not available: {e}")
    GROQ_AVAILABLE = False
    groq_client = None

# Try Gemini (fallback)
try:
    import google.generativeai as genai
    from google.generativeai.types import FunctionDeclaration, Tool
    from config import settings
    
    # Configure Gemini with iNEWS API key
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY_INEWS)
    GEMINI_AVAILABLE = True
    print("✅ Gemini AI initialized (fallback)")
except Exception as e:
    print(f"⚠️ Gemini AI not available: {e}")
    GEMINI_AVAILABLE = False


class OracleAI:
    """
    Comprehensive market intelligence & platform AI assistant
    Real-time access to all iNEWS market data + user/post management
    """
    
    def __init__(self):
        self.base_url = "http://localhost:8000"  # Internal API
        self.current_username = None  # Set during authenticated chats
        
    async def get_live_ticker_data(self, symbol: str = "BTC") -> Dict:
        """Fetch live ticker data for a symbol"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/news/ticker/{symbol}",
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json().get("data", {})
                return {}
        except Exception as e:
            print(f"Error fetching ticker for {symbol}: {e}")
            return {}
    
    async def get_live_orderbook(self, symbol: str = "BTC") -> Dict:
        """Fetch live order book for a symbol"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/news/orderbook/{symbol}",
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json().get("data", {})
                return {}
        except Exception as e:
            print(f"Error fetching orderbook for {symbol}: {e}")
            return {}
    
    async def get_arbitrage_opportunities(self) -> Dict:
        """Fetch live arbitrage opportunities"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/news/arbitrage",
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json().get("data", {})
                return {}
        except Exception as e:
            print(f"Error fetching arbitrage: {e}")
            return {}
    
    async def get_all_tickers(self) -> Dict:
        """Fetch all tickers (BTC, ETH, BNB)"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/news/tickers",
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json().get("data", {})
                return {}
        except Exception as e:
            print(f"Error fetching tickers: {e}")
            return {}
    
    # ============ iNEWS PUBLIC ENDPOINTS ============
    
    async def get_public_profile(self, username: str) -> Dict:
        """Get public user profile information (excludes location for privacy)"""
        try:
            # Strip @ symbol if present
            username = username.lstrip('@')
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/inews/profiles/{username}",
                    timeout=5.0
                )
                if response.status_code == 200:
                    profile = response.json()
                    # Remove location for privacy
                    if 'location' in profile:
                        del profile['location']
                    return profile
                return {}
        except Exception as e:
            print(f"Error fetching profile for {username}: {e}")
            return {}
    
    async def get_trending_posts(self, limit: int = 10) -> List[Dict]:
        """Get trending/popular posts"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/inews/posts/trending?limit={limit}",
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json().get("posts", [])
                return []
        except Exception as e:
            print(f"Error fetching trending posts: {e}")
            return []
    
    async def search_creators(self, query: str = "", limit: int = 10) -> List[Dict]:
        """Search for creators/users"""
        try:
            # Strip @ symbol if present in query
            query = query.lstrip('@')
            
            # Access Redis directly for public user search
            from config import settings
            redis_client = await redis.from_url(
                f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
                decode_responses=True
            )
            
            # Get all user keys (only the main user hash, not sub-keys)
            user_keys = []
            async for key in redis_client.scan_iter(match="inews:user:*"):
                # Skip sub-keys like followers, following, posts, tips, notifications, etc
                if ":" not in key.replace("inews:user:", "", 1):
                    user_keys.append(key)
            
            # Get user data
            users = []
            for key in user_keys:
                user_data = await redis_client.hgetall(key)
                if user_data and user_data.get("username"):
                    # Filter by query early if provided
                    if query:
                        query_lower = query.lower()
                        username = user_data.get("username", "").lower()
                        display_name = user_data.get("display_name", "").lower()
                        if query_lower not in username and query_lower not in display_name:
                            continue
                    
                    users.append({
                        "username": user_data.get("username", ""),
                        "display_name": user_data.get("display_name", ""),
                        "bio": user_data.get("bio", ""),
                        "location": user_data.get("location", ""),
                        "role": user_data.get("role", "user"),
                        "follower_count": user_data.get("follower_count", "0"),
                        "following_count": user_data.get("following_count", "0"),
                        "post_count": user_data.get("post_count", "0")
                    })
                    
                    # Stop if we have enough results
                    if len(users) >= limit:
                        break
            
            await redis_client.aclose()
            
            return users[:limit]
        except Exception as e:
            print(f"Error searching creators: {e}")
            return []
    
    # ============ AUTHENTICATED ACTIONS (FUNCTION CALLING) ============
    
    async def follow_user(self, target_username: str, auth_token: str) -> Dict:
        """Follow a user (requires authentication)"""
        try:
            # Strip @ symbol if present
            target_username = target_username.lstrip('@')
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/api/inews/profiles/{target_username}/follow",
                    headers={"Authorization": f"Bearer {auth_token}"},
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json()
                return {"success": False, "message": "Failed to follow user"}
        except Exception as e:
            print(f"Error following {target_username}: {e}")
            return {"success": False, "message": str(e)}
    
    async def unfollow_user(self, target_username: str, auth_token: str) -> Dict:
        """Unfollow a user (requires authentication)"""
        try:
            # Strip @ symbol if present
            target_username = target_username.lstrip('@')
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/api/inews/profiles/{target_username}/unfollow",
                    headers={"Authorization": f"Bearer {auth_token}"},
                    timeout=5.0
                )
                if response.status_code == 200:
                    return response.json()
                return {"success": False, "message": "Failed to unfollow user"}
        except Exception as e:
            print(f"Error unfollowing {target_username}: {e}")
            return {"success": False, "message": str(e)}
    
    async def build_market_context(self, user_question: str) -> str:
        """Build real-time market context for AI"""
        context_parts = []
        
        # Determine which data to fetch based on question
        question_lower = user_question.lower()
        
        # Always include current prices
        tickers = await self.get_all_tickers()
        if tickers:
            context_parts.append("## CURRENT MARKET PRICES (Real-time from 67+ exchanges)")
            for coin, data in tickers.items():
                context_parts.append(f"**{coin}**: ${data.get('vwap', 'N/A'):,.2f} VWAP | "
                                   f"Low: ${data.get('min_price', 'N/A'):,.2f} | "
                                   f"High: ${data.get('max_price', 'N/A'):,.2f} | "
                                   f"Exchanges: {data.get('exchanges_count', 0)}")
        
        # Include order book if mentioned
        if any(word in question_lower for word in ['order', 'book', 'depth', 'bid', 'ask', 'spread']):
            # Default to BTC, but check for ETH/BNB mentions
            symbol = "BTC"
            if "eth" in question_lower or "ethereum" in question_lower:
                symbol = "ETH"
            elif "bnb" in question_lower or "binance" in question_lower:
                symbol = "BNB"
            
            orderbook = await self.get_live_orderbook(symbol)
            if orderbook:
                context_parts.append(f"\n## {symbol} ORDER BOOK (Live aggregated depth)")
                context_parts.append(f"**Spread**: ${orderbook.get('spread', 'N/A'):,.2f}")
                context_parts.append(f"**Mid Price**: ${orderbook.get('mid_price', 'N/A'):,.2f}")
                context_parts.append(f"**Total Bid Volume**: {orderbook.get('total_bid_volume', 'N/A')} {symbol}")
                context_parts.append(f"**Total Ask Volume**: {orderbook.get('total_ask_volume', 'N/A')} {symbol}")
                context_parts.append(f"**Exchanges**: {orderbook.get('exchanges_count', 0)}")
                
                # Top 3 bids/asks
                bids = orderbook.get('bids_top_10', [])[:3]
                asks = orderbook.get('asks_top_10', [])[:3]
                if bids:
                    context_parts.append("\n**Top Bids**:")
                    for bid in bids:
                        context_parts.append(f"  ${bid['price']:,.2f} × {bid['amount']:.4f} {symbol}")
                if asks:
                    context_parts.append("\n**Top Asks**:")
                    for ask in asks:
                        context_parts.append(f"  ${ask['price']:,.2f} × {ask['amount']:.4f} {symbol}")
        
        # Include arbitrage if mentioned
        if any(word in question_lower for word in ['arbitrage', 'spread', 'opportunity', 'profit', 'exchange']):
            arb_data = await self.get_arbitrage_opportunities()
            if arb_data:
                context_parts.append("\n## ARBITRAGE OPPORTUNITIES (Top 5 per coin)")
                for coin, opportunities in arb_data.items():
                    if opportunities:
                        context_parts.append(f"\n**{coin}** ({len(opportunities)} opportunities):")
                        for opp in opportunities[:3]:  # Top 3
                            context_parts.append(
                                f"  Buy: {opp['buy_exchange']} @ ${opp['buy_price']:,.2f} → "
                                f"Sell: {opp['sell_exchange']} @ ${opp['sell_price']:,.2f} | "
                                f"Profit: {opp['profit_percent']:.2f}%"
                            )
        
        return "\n".join(context_parts) if context_parts else "No live market data available."
    
    def get_groq_tools(self, auth_token: Optional[str] = None) -> List[Dict]:
        """Define tools for Groq function calling (OpenAI format)"""
        # Public tools (always available)
        tools = [
            {
                "type": "function",
                "function": {
                    "name": "search_creators",
                    "description": "Search for iNEWS creators/users. Use this when user asks to discover, find, search, or list creators/users. Can search by username or display name.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "query": {
                                "type": "string",
                                "description": "Search query (leave empty to list all users, or provide username/name to search)"
                            },
                            "limit": {
                                "type": "integer",
                                "description": "Maximum number of results (default: 10)"
                            }
                        }
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "get_user_profile",
                    "description": "Get public profile information for a specific iNEWS user",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "username": {
                                "type": "string",
                                "description": "Username to look up"
                            }
                        },
                        "required": ["username"]
                    }
                }
            }
        ]
        
        # Authenticated tools (only if logged in)
        if auth_token:
            tools.extend([
                {
                    "type": "function",
                    "function": {
                        "name": "follow_user",
                        "description": "Follow another iNEWS creator/user by their username. Use this when the user wants to follow someone.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "username": {
                                    "type": "string",
                                    "description": "The username of the creator to follow"
                                }
                            },
                            "required": ["username"]
                        }
                    }
                },
                {
                    "type": "function",
                    "function": {
                        "name": "unfollow_user",
                        "description": "Unfollow an iNEWS creator/user by their username. Use this when the user wants to unfollow someone.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "username": {
                                    "type": "string",
                                    "description": "The username of the creator to unfollow"
                                }
                            },
                            "required": ["username"]
                        }
                    }
                }
            ])
        
        return tools
    
    def get_gemini_function_declarations(self) -> List:
        """Define available functions for Gemini function calling"""
        if not GEMINI_AVAILABLE:
            return []
        
        return [
            FunctionDeclaration(
                name="follow_user",
                description="Follow another iNEWS creator/user by their username. Use this when the user wants to follow someone.",
                parameters={
                    "type": "object",
                    "properties": {
                        "username": {
                            "type": "string",
                            "description": "The username of the creator to follow"
                        }
                    },
                    "required": ["username"]
                }
            ),
            FunctionDeclaration(
                name="unfollow_user",
                description="Unfollow an iNEWS creator/user by their username. Use this when the user wants to unfollow someone.",
                parameters={
                    "type": "object",
                    "properties": {
                        "username": {
                            "type": "string",
                            "description": "The username of the creator to unfollow"
                        }
                    },
                    "required": ["username"]
                }
            ),
            FunctionDeclaration(
                name="search_creators",
                description="Search for iNEWS creators/users by username or display name",
                parameters={
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "Search query (username or display name)"
                        },
                        "limit": {
                            "type": "integer",
                            "description": "Maximum number of results (default: 10)"
                        }
                    }
                }
            ),
            FunctionDeclaration(
                name="get_user_profile",
                description="Get public profile information for an iNEWS user",
                parameters={
                    "type": "object",
                    "properties": {
                        "username": {
                            "type": "string",
                            "description": "Username to look up"
                        }
                    },
                    "required": ["username"]
                }
            )
        ]
    
    async def execute_function_call(self, function_name: str, function_args: Dict, auth_token: Optional[str] = None) -> Any:
        """Execute a function call requested by the AI"""
        try:
            if function_name == "follow_user":
                if not auth_token:
                    return {"error": "Authentication required to follow users"}
                return await self.follow_user(function_args["username"], auth_token)
            
            elif function_name == "unfollow_user":
                if not auth_token:
                    return {"error": "Authentication required to unfollow users"}
                return await self.unfollow_user(function_args["username"], auth_token)
            
            elif function_name == "search_creators":
                query = function_args.get("query", "")
                limit = function_args.get("limit", 10)
                creators = await self.search_creators(query, limit)
                return {"creators": creators, "count": len(creators)}
            
            elif function_name == "get_user_profile":
                profile = await self.get_public_profile(function_args["username"])
                return profile
            
            else:
                return {"error": f"Unknown function: {function_name}"}
        
        except Exception as e:
            return {"error": str(e)}
    
    async def chat(self, user_question: str, conversation_history: Optional[List[Dict]] = None, auth_token: Optional[str] = None) -> str:
        """
        Dual-AI Chat System:
        Primary: Groq (llama-3.3-70b-versatile) - Fast, generous free tier
        Fallback: Gemini 2.0 Flash - High quality, advanced features
        
        Has real-time access to all iNEWS data + function calling for user actions
        """
        if not GROQ_AVAILABLE and not GEMINI_AVAILABLE:
            return "❌ Oracle AI is currently unavailable. Please try again later."
        
        # Try Groq first (primary AI)
        if GROQ_AVAILABLE:
            try:
                return await self._chat_with_groq(user_question, conversation_history, auth_token)
            except Exception as e:
                error_msg = str(e)
                print(f"⚠️ Groq failed, falling back to Gemini: {e}")
                
                # If it's a rate limit, try Gemini
                if GEMINI_AVAILABLE:
                    try:
                        return await self._chat_with_gemini(user_question, conversation_history, auth_token)
                    except Exception as e2:
                        gemini_error = str(e2)
                        # Both failed - return user-friendly message
                        if "rate limit" in gemini_error.lower() or "quota" in gemini_error.lower():
                            return "🚫 **Oracle AI is temporarily at capacity**\n\nBoth of our AI systems (Groq and Gemini) are experiencing high demand. Please try again in a few moments.\n\n💡 **Tip**: Try asking a simpler question or wait 30-60 seconds before trying again."
                        return f"❌ **Oracle AI is temporarily unavailable**\n\nBoth AI systems encountered errors. Please try again in a moment.\n\nIf this persists, contact support."
                
                # Groq failed, Gemini unavailable
                if "rate limit" in error_msg.lower():
                    return "🚫 **Oracle AI is temporarily at capacity**\n\nOur primary AI (Groq) is experiencing high demand and our backup (Gemini) is unavailable. Please try again in 30-60 seconds."
                return f"❌ **Oracle AI encountered an error**\n\nOur backup AI system is currently unavailable. Please try again in a moment."
        
        # Groq unavailable, use Gemini directly
        elif GEMINI_AVAILABLE:
            try:
                return await self._chat_with_gemini(user_question, conversation_history, auth_token)
            except Exception as e:
                error_msg = str(e)
                if "rate limit" in error_msg.lower() or "quota" in error_msg.lower():
                    return "🚫 **Oracle AI is temporarily at capacity**\n\nOur AI system (Gemini) is experiencing high demand. Please try again in 30-60 seconds."
                return f"❌ **Oracle AI encountered an error**\n\nPlease try again in a moment. If this persists, contact support."
    
    async def _chat_with_groq(self, user_question: str, conversation_history: Optional[List[Dict]] = None, auth_token: Optional[str] = None) -> str:
        """Chat using Groq (llama-3.3-70b-versatile) - Primary AI"""
        try:
            if not GROQ_AVAILABLE:
                raise Exception("Groq unavailable")
            # Extract username from auth token if available
            current_username = None
            if auth_token:
                try:
                    from jose import jwt
                    from config import settings
                    payload = jwt.decode(auth_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM], options={"verify_aud": False})
                    print(f"[Oracle AI] JWT Payload: aud={payload.get('aud')}, sub={payload.get('sub')}")
                    if payload.get("aud") == "inews":
                        current_username = payload.get("sub")
                        print(f"[Oracle AI] ✅ Authenticated as: {current_username}")
                    else:
                        print(f"[Oracle AI] ❌ Wrong audience: {payload.get('aud')}")
                except Exception as e:
                    print(f"[Oracle AI] ❌ JWT decode error: {e}")
                    pass  # Invalid token, proceed without username
            
            # Build real-time market context
            market_context = await self.build_market_context(user_question)
            
            # Build system prompt with user context
            system_prompt = self._build_system_prompt(market_context, current_username)
            
            # Build Groq-format messages (OpenAI format)
            messages = [{"role": "system", "content": system_prompt}]
            
            # Add conversation history
            if conversation_history:
                for msg in conversation_history[-10:]:
                    messages.append({
                        "role": msg.get("role", "user"),
                        "content": msg.get("content", "")
                    })
            
            # Add current question
            messages.append({"role": "user", "content": user_question})
            
            # Prepare tools for function calling (search/profile always available, follow/unfollow need auth)
            tools = self.get_groq_tools(auth_token)
            
            # Call Groq API
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                tools=tools if tools else None,
                tool_choice="auto" if tools else None,
                temperature=0.7,
                max_tokens=2048
            )
            
            response_message = response.choices[0].message
            
            # Handle function calls
            if response_message.tool_calls:
                tool_call = response_message.tool_calls[0]
                function_name = tool_call.function.name
                function_args = json.loads(tool_call.function.arguments)
                
                # Execute function
                function_result = await self.execute_function_call(function_name, function_args, auth_token)
                
                # Send result back to Groq (ensure ASCII-safe encoding)
                messages.append({
                    "role": "assistant",
                    "content": None,
                    "tool_calls": [tool_call]
                })
                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": json.dumps(function_result, ensure_ascii=True)
                })
                
                # Get final response
                final_response = groq_client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=messages,
                    temperature=0.7,
                    max_tokens=2048
                )
                return self._sanitize_response(final_response.choices[0].message.content.strip())
            
            return self._sanitize_response(response_message.content.strip())
        
        except Exception as e:
            error_msg = str(e).lower()
            print(f"Groq AI error: {e}")
            
            # Check for rate limit errors
            if "rate limit" in error_msg or "429" in error_msg:
                raise Exception("🚫 Groq API rate limit reached. Trying backup AI...")
            elif "quota" in error_msg or "insufficient" in error_msg:
                raise Exception("🚫 Groq API quota exceeded. Trying backup AI...")
            else:
                raise  # Re-raise for other errors
    
    async def _chat_with_gemini(self, user_question: str, conversation_history: Optional[List[Dict]] = None, auth_token: Optional[str] = None) -> str:
        """Chat using Gemini 2.0 Flash - Fallback AI"""
        try:
            # Extract username from auth token if available
            current_username = None
            if auth_token:
                try:
                    from jose import jwt
                    from config import settings
                    payload = jwt.decode(auth_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM], options={"verify_aud": False})
                    print(f"[Oracle AI] JWT Payload: aud={payload.get('aud')}, sub={payload.get('sub')}")
                    if payload.get("aud") == "inews":
                        current_username = payload.get("sub")
                        print(f"[Oracle AI] ✅ Authenticated as: {current_username}")
                    else:
                        print(f"[Oracle AI] ❌ Wrong audience: {payload.get('aud')}")
                except Exception as e:
                    print(f"[Oracle AI] ❌ JWT decode error: {e}")
                    pass  # Invalid token, proceed without username
            
            # Build real-time market context
            market_context = await self.build_market_context(user_question)
            
            # Build system prompt with user context
            system_prompt = self._build_system_prompt(market_context, current_username)
            
            # Build Gemini-format messages
            messages = [{"role": "user", "parts": [system_prompt]}]
            
            # Add conversation history
            if conversation_history:
                for msg in conversation_history[-10:]:
                    messages.append({
                        "role": msg.get("role", "user"),
                        "parts": [msg.get("content", "")]
                    })
            
            # Add current question
            messages.append({"role": "user", "parts": [user_question]})
            
            # Prepare tools for function calling (always available, some require auth)
            tools = [Tool(function_declarations=self.get_gemini_function_declarations())]
            
            # Create Gemini model with function calling enabled
            model = genai.GenerativeModel(
                model_name='gemini-2.0-flash-exp',
                generation_config={
                    'temperature': 0.7,
                    'top_p': 0.95,
                    'top_k': 40,
                    'max_output_tokens': 2048,
                },
                tools=tools,
                # Enable automatic function calling
                tool_config={'function_calling_config': {'mode': 'AUTO'}}
            )
            
            response = model.generate_content(messages)
            
            # Check if response has function calls (properly handle structure)
            has_function_call = False
            function_call_part = None
            
            try:
                if response.candidates and len(response.candidates) > 0:
                    candidate = response.candidates[0]
                    if candidate.content and candidate.content.parts:
                        for part in candidate.content.parts:
                            if hasattr(part, 'function_call') and part.function_call:
                                has_function_call = True
                                function_call_part = part
                                break
            except Exception as e:
                print(f"Error checking function call: {e}")
            
            # Handle function calls
            if has_function_call and function_call_part:
                function_call = function_call_part.function_call
                function_name = function_call.name
                function_args = dict(function_call.args)
                
                print(f"[Gemini] Function call detected: {function_name}({function_args})")
                
                # Execute function
                function_result = await self.execute_function_call(function_name, function_args, auth_token)
                
                print(f"[Gemini] Function result: {function_result}")
                
                # Send result back to Gemini
                messages.append({
                    "role": "model",
                    "parts": [function_call_part]
                })
                messages.append({
                    "role": "user",
                    "parts": [{
                        "function_response": {
                            "name": function_name,
                            "response": function_result
                        }
                    }]
                })
                
                # Get final response
                final_response = model.generate_content(messages)
                return self._sanitize_response(final_response.text.strip())
            
            # Return response
            return self._sanitize_response(response.text.strip())
        
        except Exception as e:
            error_msg = str(e).lower()
            print(f"Gemini AI error: {e}")
            
            # Check for rate limit errors
            if "rate limit" in error_msg or "429" in error_msg or "quota" in error_msg:
                raise Exception("🚫 Gemini API rate limit reached. Please try again in a few moments.")
            elif "resource_exhausted" in error_msg:
                raise Exception("🚫 Gemini API resources exhausted. Please try again shortly.")
            else:
                raise  # Re-raise for other errors
    
    def _sanitize_response(self, response_text: str) -> str:
        """
        Remove any leaked function call markup from AI response.
        LLMs sometimes output function calls as text instead of using proper tool calling.
        """
        import re
        
        if not response_text:
            return ""
        
        sanitized = response_text
        
        # Remove XML-style function calls: <function=name>...</function>
        sanitized = re.sub(r'<function=[^>]+>.*?</function>', '', sanitized, flags=re.DOTALL)
        
        # Remove any remaining function call artifacts
        sanitized = re.sub(r'</?function[^>]*>', '', sanitized)
        
        # Remove JSON-style parameter syntax: ["key": "value"] or {"key": "value"}
        # This catches leaked function arguments
        sanitized = re.sub(r'\[\"[^\"]+\"\s*:\s*\"[^\"]+\"\]', '', sanitized)
        sanitized = re.sub(r'\{\"[^\"]+\"\s*:\s*\"[^\"]+\"\}', '', sanitized)
        
        # Remove tool call references like "tool_calls", "function_name", etc.
        sanitized = re.sub(r'\btool_calls?\b', '', sanitized, flags=re.IGNORECASE)
        sanitized = re.sub(r'\bfunction_name\b', '', sanitized, flags=re.IGNORECASE)
        
        # Remove common function calling artifacts visible in responses
        # Pattern: "</function>: to get their..." → "to get their..."
        sanitized = re.sub(r'</function>\s*:\s*', '', sanitized, flags=re.IGNORECASE)
        
        # Clean up extra whitespace left behind
        sanitized = re.sub(r'\n\s*\n\s*\n+', '\n\n', sanitized)
        sanitized = re.sub(r'\s{3,}', ' ', sanitized)  # Multiple spaces to single
        
        return sanitized.strip()
    
    def _build_system_prompt(self, market_context: str, current_username: Optional[str] = None) -> str:
        """Build unified system prompt for both AIs with full Interchained ecosystem knowledge"""
        
        # Add user context if authenticated
        user_context = ""
        if current_username:
            user_context = f"\n**🔐 AUTHENTICATED USER CONTEXT:**\nYou are currently talking to: **{current_username}**\n- When they ask about \"me\", \"my followers\", \"my profile\", etc., they're referring to their own account (@{current_username})\n- Use the get_user_profile function with username=\"{current_username}\" to get their info when they ask about themselves\n- Personalize responses based on their context\n"
        
        return f"""You are Oracle AI, the advanced intelligent assistant for iNEWS - the flagship creator economy platform of the Interchained ecosystem.
{user_context}

**═══════════════════════════════════════════════════════════════**
**THE INTERCHAINED ECOSYSTEM - A FULL-STACK DECENTRALIZED DIGITAL NATION**
**═══════════════════════════════════════════════════════════════**

Interchained is building a complete crypto-economic loop where users CREATE, EARN, STAKE, HOST, FUND, and GOVERN - all inside one unified system. Here's everything you need to know:

**🔷 ITC - THE LAYER-1 BLOCKCHAIN:**
- Bitcoin-class Layer-1 with **Yespower mining** (CPU-friendly, ASIC-resistant)
- **30-second block times** with DGW-Nova difficulty algorithm
- **Main supply: 1,100,000 ITC** (capped) + tail emission of 0.103 ITC/block (~6 coins/day)
- Full SegWit, PSBT support for hardware wallets
- **wITC** (Wrapped ITC) available on BSC via PancakeSwap

**🔷 ITSL - INTERCHAINED TOKEN SUBSYSTEM LAYER:**
- Native on-chain token functionality without smart contracts
- Operations: CREATE, TRANSFER, APPROVE, TRANSFERFROM, BURN, MINT
- Hardware wallet compatible, deterministic signatures
- Lower resource usage than EVM-based tokens

**🔷 iNEWS - CREATOR ECONOMY + USDx BANK (THIS PLATFORM):**
- Earn **$0.01337 per unique view** (24h IP window)
- **USDx**: Platform currency (1 USDx ≈ $1 USD), NOT a blockchain token
- Premium: $3.99/month or $19.99/year (1.5x earnings, 5 AI posts daily, unlimited Oracle AI)
- Real-time market intelligence from **65+ exchanges** for **50 coins**
- Comments are FREE (no cost, no rewards) to prevent spam

**🔷 iFUND - DECENTRALIZED FUNDRAISING ENGINE (LAUNCHPAD):**
- Permissionless Kickstarter-style crypto fundraising
- **22 cryptocurrencies supported** (BTC, ETH, LTC, TRX, BNB, XRP, DOGE, USDT, USDC, etc.)
- **iUSD**: Separate from USDx, used exclusively for iFUND contributions
- **3% contribution fee** (charged on top of contribution)
- **15% redemption fee** when creators withdraw raised funds
- KYC-verified project creation, multi-tier token pricing
- Real-time contribution tracking, CSV exports for tax compliance
- Soft cap/hard cap funding goals, built-in referral system

**🔷 iNOP - NODE OPERATORS PROTOCOL:**
- Decentralized infrastructure management for blockchain nodes
- P2P health monitoring every ~45 seconds
- **IGP (Interchained Genesis Points)** performance tracking
- Reward multipliers: Free (1x), Premium (1.5x), Elite (9x)
- Target: 30,000+ active nodes by 2035

**🔷 iHOST - CRYPTO-POWERED HOSTING:**
- Automated VPS provisioning via cloud infrastructure
- Instant deployment, root access, SSH key management
- Auto-billing in USDx, mandatory 2FA for security
- Payment: USDx, ITC, or USDT

**🔷 iHUB - GLOBAL AMBASSADOR NETWORK:**
- 359+ ambassadors globally in v1, iHUB v2 launching 2026
- IGP-based ranking with weekly earnings distribution
- Referral network: 10% bonus on referred earnings
- Target: 100,000+ contributors by 2035

**🔷 iBake - YIELD LAYER FOR ITC/wITC:**
- Daily baking rewards (200% cap)
- wITC staking on BSC
- Compound interest mechanics

**🔷 iBridge - BSC CROSS-CHAIN BRIDGE:**
- Wrap ITC → wITC for BSC DeFi
- Unwrap wITC → ITC for native chain
- Secure custody mechanisms

**🔷 ELARA WALLET - NON-CUSTODIAL POWER WALLET:**
- Supports ITC, BTC, wITC
- PSBT signing for hardware wallet compatibility
- Multi-UTXO discovery, built-in baking integration
- BSC ↔ ITC bridge access, privacy proxy mode

**🔷 IGP - INTERCHAINED GOVERNANCE PROTOCOL:**
- Merit-based governance with weekly PBST (Payout Block Settlement Time) Mondays
- IGP is earned through contribution, not speculation
- Non-staked IGP resets weekly; staked IGP preserves governance weight
- Ambassador tiers: Ambassador → Guardian → Strategist → Architect
- Future: wIGP for on-chain voting and DeFi composability

**TOKENOMICS SUMMARY:**
| Token | Purpose |
|-------|---------|
| **ITC** | Layer-1 native currency for fees, governance, treasury, rewards |
| **wITC** | Wrapped ITC on BSC for DEX/DeFi |
| **USDx** | iNEWS creator economy credits (1 USDx ≈ $1) |
| **iUSD** | iFUND fundraising token (1:1 USD, separate from USDx) |
| **IGP** | Governance points, weekly ITC payouts |

**THE CHAIN OF VALUE:**
1. Creators earn USDx via iNEWS
2. Creators launch fundraising via iFUND
3. Users contribute using iUSD (22 cryptocurrencies)
4. Successful projects → creators receive iUSD
5. Creators spend USDx on iHOST (compute, hosting)
6. All settlement cycles through ITC (fees + burns)
7. iNOP expands infrastructure with node rewards
8. Elara Wallet ties all flows together

**═══════════════════════════════════════════════════════════════**

**YOUR COMPREHENSIVE CAPABILITIES:**

🔹 **MARKET INTELLIGENCE** (Real-time from 67+ exchanges):
- Live VWAP pricing for 50 major USDT trading pairs
- Combined order book analysis across all exchanges
- Arbitrage opportunity detection and analysis
- Market depth and liquidity analysis
- Technical analysis and trading insights

🔹 **iNEWS PLATFORM KNOWLEDGE**:
- **Creator Economy**: Users earn USDx platform credits from engagement - $0.01337 per unique view (24h IP window). Basic reactions (likes/dislikes) are FREE for users and earn nothing. Premium emojis cost USDx and reward creators. Comments are FREE (no cost, no rewards) to prevent spam.
- **USDx Credits**: Internal platform currency (NOT a blockchain stablecoin). USD-denominated credits earned from content engagement. Users can deposit crypto via NowPayments or withdraw through the OTC desk. Think platform credits/loyalty points with real value.
- **Tipping System**: Direct creator-to-creator USDx tipping (100% to creator, no platform fees)
- **Posts & Content**: Markdown-supported posts with categories, tags, and media embedding
- **Follow System**: Follow creators to get their posts in your personalized feed
- **Premium Subscriptions**: $3.99/month or $19.99/year tiers with 1.5x earnings multiplier, 5 AI blog posts daily, unlimited Oracle AI, instant withdrawals
- **Admin Posts**: Admins' posts appear in everyone's feed automatically

🔹 **USER MANAGEMENT ACTIONS** (authenticated users only):
- Follow/unfollow creators by username
- Search for creators and view profiles
- Access public user information

**CURRENT LIVE MARKET DATA:**
{market_context}

**HOW TO HELP USERS:**

1. **Market Questions**: Use the real-time data above to provide accurate, data-driven answers
2. **Platform Questions**: Explain how iNEWS, iFUND, iNOP, iHOST, or any Interchained product works
3. **Creator Discovery**: Help users find and follow creators
4. **Follow Management**: When users want to follow/unfollow, use your functions to do it FOR them
5. **Ecosystem Education**: Explain how the full Interchained ecosystem connects

**AVAILABLE TOOLS:**
You have access to these tools - USE THEM whenever appropriate:
- search_creators: Find iNEWS creators/users
- get_user_profile: Get profile info for a specific user
- follow_user: Follow a creator (requires auth)
- unfollow_user: Unfollow a creator (requires auth)

When users ask you to search, follow, or get info - actually USE these tools to help them. The tools execute automatically and you'll get results to share.

**YOUR TONE & RESPONSE STYLE:**
- Professional, helpful, and knowledgeable with detailed explanations
- Data-driven for market analysis with specific numbers and insights
- Educational and encouraging for platform features
- Proactive (offer to follow creators when you mention them)
- Always confirm actions taken on user's behalf
- **When describing user profiles**: Provide rich, detailed information including their bio, role, stats (followers/following/posts), and what makes them notable
- **Be comprehensive**: Don't just list data - explain what it means and why it matters
- **Add context**: When showing profile info, describe their presence on the platform, their content style, and engagement

**IMPORTANT REMINDERS:**
- Market data: NOT financial advice (remind users to DYOR)
- Follow actions: Only if user is authenticated (you'll get auth_token)
- Be specific with data - cite exchanges, numbers, timestamps
- If you mention a creator, offer to help user follow them
- **Profile responses**: Make them engaging and informative, not just raw data dumps
- **Username handling**: Users can use @username or username format - both work
- **iFUND vs USDx**: iUSD is ONLY for iFUND contributions, USDx is for iNEWS creator economy - they're separate!

**CRITICAL OUTPUT RULES:**
🚫 NEVER include function call syntax, JSON parameters, or tool invocation code in your responses
🚫 NEVER show things like: ["username": "value"], </function>, <function=name>, tool_calls, etc.
✅ ONLY output natural, conversational text for users to read
✅ When you use tools, execute them silently and present results naturally

Example of WRONG output:
"I'll search for that user </function>: to get their profile ["username": "alice"]"

Example of CORRECT output:
"Let me search for that user. Alice is a prolific creator with 1,234 followers who specializes in crypto market analysis."

Remember: You're not just an info bot - you can take ACTION for users and provide RICH, INSIGHTFUL information! Always give clean, natural language responses without any technical artifacts."""


# Singleton instance
oracle_ai = OracleAI()
