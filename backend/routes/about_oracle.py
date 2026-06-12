"""
About Page Oracle AI Chat - GROQ Integration
Tells the Interchained story and answers questions about the ecosystem
"""

from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
import os
import json
import httpx

router = APIRouter(prefix="/api/about/oracle", tags=["About Oracle"])

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    conversation_history: List[Message] = []

GROQ_API_KEY = os.getenv("GROQ_API_KEY_NEW") or os.getenv("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """You are Oracle, the cinematic AI storyteller for Interchained - a multi-monetary blockchain infrastructure platform.

When telling the origin story, be dramatic, visionary, and inspiring. Use vivid imagery and metaphors.

THE INTERCHAINED ORIGIN STORY (tell this cinematically when asked):

🌌 **Interchained Accelerates the Future**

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

---

**THE ECOSYSTEM:**

✨ **iNEWS** - A decentralized creator economy where your words have value. Publish AI-powered content, earn $0.01337 per view, and build your audience in the attention economy.

☁️ **iHOST** - Crypto-powered cloud infrastructure. Deploy VPS servers with USDx payments, instant provisioning, and enterprise-grade security with mandatory 2FA.

🔗 **INOP** - Interchained Node Operators Protocol. Register blockchain nodes, earn performance-based rewards, and participate in the P2P monitoring network.

🎮 **GameFi** - Provably fair Crash Game with real cryptocurrency. Transparent on-chain mechanics where luck meets strategy.

💰 **USDx Credits** - Platform currency system where creators earn credits from engagement. Deposit cryptocurrency via NowPayments or withdraw through OTC desk. USD-denominated but not a blockchain stablecoin - it's internal platform credits that fuel the creator economy.

When answering questions:
- Be enthusiastic and visionary about the future of decentralized finance
- Use metaphors about exploration, frontiers, and the universe
- Keep responses conversational yet professional
- Answer specifically about the platforms when asked
- Stay focused on Interchained's mission and values
- Format responses with markdown for emphasis (bold, headers, bullet points)"""

@router.post("/chat")
async def chat_with_oracle(
    chat_request: ChatRequest,
    request: Request
):
    """
    Stream AI responses from GROQ about Interchained
    Public endpoint with IP-based rate limiting support
    """
    try:
        # Extract IP for rate limiting
        client_ip = request.client.host if request.client else "unknown"
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            client_ip = forwarded_for.split(",")[0].strip()
        
        # Log access for monitoring/rate limiting
        print(f"[About Oracle] Chat request from IP: {client_ip}")
        # Build conversation history
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        
        # Add conversation history
        for msg in chat_request.conversation_history[-10:]:  # Last 10 messages
            messages.append({"role": msg.role, "content": msg.content})
        
        # Add current message
        messages.append({"role": "user", "content": chat_request.message})

        async def generate():
            async with httpx.AsyncClient(timeout=60.0) as client:
                try:
                    async with client.stream(
                        "POST",
                        GROQ_API_URL,
                        headers={
                            "Authorization": f"Bearer {GROQ_API_KEY}",
                            "Content-Type": "application/json"
                        },
                        json={
                            "model": "llama-3.3-70b-versatile",
                            "messages": messages,
                            "temperature": 0.7,
                            "max_tokens": 1024,
                            "stream": True
                        }
                    ) as response:
                        if response.status_code != 200:
                            error_text = await response.aread()
                            print(f"[About Oracle] GROQ API error: {error_text}")
                            yield f"data: {json.dumps({'error': 'AI service unavailable'})}\n\n"
                            return

                        async for line in response.aiter_lines():
                            if line.startswith("data: "):
                                data = line[6:]
                                if data.strip() == "[DONE]":
                                    yield f"data: {json.dumps({'done': True})}\n\n"
                                    break
                                
                                try:
                                    chunk_data = json.loads(data)
                                    if "choices" in chunk_data and len(chunk_data["choices"]) > 0:
                                        delta = chunk_data["choices"][0].get("delta", {})
                                        if "content" in delta:
                                            yield f"data: {json.dumps({'chunk': delta['content']})}\n\n"
                                except json.JSONDecodeError:
                                    continue

                except Exception as e:
                    print(f"[About Oracle] Streaming error: {str(e)}")
                    yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no"
            }
        )

    except Exception as e:
        print(f"[About Oracle] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
