#!/usr/bin/env python3
"""
Generate comprehensive Developer Documentation PDF for INOP platform
"""

from weasyprint import HTML
from datetime import datetime
import os

# Comprehensive Developer Guide Content
content = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>INOP Developer Documentation</title>
    <style>
        @page {
            size: A4;
            margin: 2cm;
            @bottom-center {
                content: "Page " counter(page);
                font-size: 10px;
                color: #666;
            }
        }
        
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            font-size: 10pt;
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
            font-size: 9pt;
        }
        
        pre {
            background: #f5f5f5;
            padding: 12px;
            border-left: 4px solid #F59E0B;
            overflow-x: auto;
            font-size: 8pt;
            line-height: 1.4;
        }
        
        .note {
            background: #FEF3C7;
            border-left: 4px solid #F59E0B;
            padding: 12px;
            margin: 12px 0;
            font-size: 9pt;
        }
        
        .warning {
            background: #FEE2E2;
            border-left: 4px solid #DC2626;
            padding: 12px;
            margin: 12px 0;
            font-size: 9pt;
        }
        
        .tip {
            background: #DBEAFE;
            border-left: 4px solid #3B82F6;
            padding: 12px;
            margin: 12px 0;
            font-size: 9pt;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 9pt;
        }
        
        th, td {
            border: 1px solid #ddd;
            padding: 8px;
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
            margin: 8px 0;
            padding-left: 25px;
        }
        
        li {
            margin: 6px 0;
        }
        
        .footer {
            margin-top: 40px;
            padding-top: 15px;
            border-top: 2px solid #F59E0B;
            font-size: 9pt;
            color: #666;
        }
        
        .endpoint {
            background: #F3F4F6;
            border: 1px solid #D1D5DB;
            border-radius: 4px;
            padding: 10px;
            margin: 10px 0;
            font-family: 'Courier New', monospace;
            font-size: 9pt;
        }
        
        .method {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 3px;
            color: white;
            font-weight: bold;
            margin-right: 8px;
        }
        
        .get { background: #10B981; }
        .post { background: #3B82F6; }
        .put { background: #F59E0B; }
        .delete { background: #EF4444; }
    </style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
    <h1>Developer Documentation</h1>
    <div class="subtitle">Interchained Node Operators Protocol</div>
    <div class="subtitle">API Reference & Integration Guide</div>
    <div class="version">Version 1.0 | """ + datetime.now().strftime("%B %Y") + """</div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc">
    <h2>Table of Contents</h2>
    <ul>
        <li>1. Introduction & Getting Started</li>
        <li>2. Architecture Overview</li>
        <li>3. Authentication & Security</li>
        <li>4. API Reference</li>
        <li>5. Frontend Integration</li>
        <li>6. Database Schema</li>
        <li>7. Deployment Guide</li>
        <li>8. Development Workflow</li>
        <li>9. Testing & QA</li>
        <li>10. Appendix: Code Examples</li>
    </ul>
</div>

<!-- CHAPTER 1 -->
<div class="section">
    <h2>1. Introduction & Getting Started</h2>
    
    <h3>1.1 Overview</h3>
    <p>
        INOP is a full-stack monitoring and management platform for blockchain node operators. This documentation 
        covers the technical architecture, API endpoints, integration patterns, and development workflows.
    </p>
    
    <h3>1.2 Technology Stack</h3>
    
    <h4>Backend (Python):</h4>
    <ul>
        <li><strong>Framework:</strong> FastAPI (async-first, high-performance)</li>
        <li><strong>Database:</strong> Redis (in-memory with persistence)</li>
        <li><strong>Authentication:</strong> JWT (JSON Web Tokens)</li>
        <li><strong>2FA:</strong> TOTP (Time-based One-Time Password)</li>
        <li><strong>Payments:</strong> NowPayments API integration</li>
        <li><strong>AI:</strong> Google Gemini 2.0 Flash</li>
    </ul>
    
    <h4>Frontend (JavaScript/TypeScript):</h4>
    <ul>
        <li><strong>Framework:</strong> Next.js 15 (App Router)</li>
        <li><strong>UI Library:</strong> React 19</li>
        <li><strong>Language:</strong> TypeScript (type safety)</li>
        <li><strong>Styling:</strong> Tailwind CSS v4</li>
        <li><strong>HTTP Client:</strong> Axios</li>
        <li><strong>State Management:</strong> React hooks (useState, useEffect)</li>
    </ul>
    
    <h3>1.3 Development Setup</h3>
    
    <h4>Backend Setup:</h4>
    <pre># Clone repository
git clone https://github.com/your-org/inop.git
cd inop

# Install Python dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your values

# Start Redis
redis-server

# Run backend
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000</pre>
    
    <h4>Frontend Setup:</h4>
    <pre># Install Node.js dependencies
npm install

# Configure API URL
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Run development server
npm run dev

# Access at: http://localhost:3000</pre>
    
    <h3>1.4 Environment Variables</h3>
    
    <h4>Backend (.env):</h4>
    <pre>REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

SESSION_SECRET=your_secret_key_here

ITC_RPC_USERNAME=your_rpc_user
ITC_RPC_PASSWORD=your_rpc_password
ITC_BROADCAST_NODE=http://node.interchained.org:5888

NOWPAYMENTS_API_KEY=your_nowpayments_key
NOWPAYMENTS_PASSWORD=your_ipc_password

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your_email
SMTP_PASSWORD=your_app_password
SMTP_FROM_EMAIL=noreply@interchained.org

GOOGLE_GEMINI_API_KEY=your_gemini_api_key</pre>
    
    <h4>Frontend (.env.local):</h4>
    <pre>NEXT_PUBLIC_API_URL=http://localhost:8000
# Or for production:
# NEXT_PUBLIC_API_URL=https://ix-api.interchained.org</pre>
</div>

<!-- CHAPTER 2 -->
<div class="section">
    <h2>2. Architecture Overview</h2>
    
    <h3>2.1 System Architecture</h3>
    
    <h4>High-Level Components:</h4>
    <pre>┌─────────────────┐
│   Next.js 15    │  Frontend (React, TypeScript, Tailwind)
│   Client App    │
└────────┬────────┘
         │
         │ HTTPS/API Calls
         │
         ▼
┌─────────────────┐
│   FastAPI       │  Backend (Python, async)
│   REST API      │
└────────┬────────┘
         │
         │ Redis Protocol
         │
         ▼
┌─────────────────┐
│     Redis       │  Database (in-memory + persistence)
│   Data Store    │
└─────────────────┘

External Services:
- NowPayments (crypto payments)
- Google Gemini (AI assistant)
- ITC RPC Node (blockchain interaction)
- SMTP Server (email notifications)</pre>
    
    <h3>2.2 Backend Architecture</h3>
    
    <h4>Directory Structure:</h4>
    <pre>backend/
├── main.py                     # FastAPI app entry point
├── api/
│   ├── auth.py                 # Authentication routes
│   ├── nodes.py                # Node management routes
│   ├── rewards.py              # Reward system routes
│   ├── subscriptions.py        # Subscription routes
│   ├── admin.py                # Admin panel routes
│   ├── oracle.py               # AI assistant routes
│   └── network_stats.py        # Network statistics API
├── core/
│   ├── security.py             # JWT, password hashing, 2FA
│   ├── database.py             # Redis connection
│   ├── monitoring.py           # P2P health check system
│   └── middleware.py           # CORS, security headers
├── models/
│   └── schemas.py              # Pydantic data models
├── scripts/
│   └── generate_*.py           # PDF generation scripts
└── oracle/
    ├── oracle_knowledge.py     # INOP platform knowledge
    └── oracle_itc_knowledge.py # ITC technical knowledge</pre>
    
    <h3>2.3 Frontend Architecture</h3>
    
    <h4>Directory Structure:</h4>
    <pre>app/
├── page.tsx                    # Landing page
├── login/page.tsx              # Login page
├── dashboard/page.tsx          # Main dashboard
├── hub/page.tsx                # Ecosystem hub
├── oracle/page.tsx             # AI assistant
├── resources/page.tsx          # Documentation downloads
├── components/
│   ├── AnimatedPattern.tsx    # Background animations
│   ├── MobileBottomNav.tsx    # Mobile navigation
│   ├── ToastProvider.tsx      # Toast notifications
│   └── ThemeProvider.tsx      # Light/dark mode
├── lib/
│   ├── api.ts                  # API helper functions
│   └── auth.ts                 # Client-side auth utils
└── styles/
    └── globals.css             # Global styles + Tailwind

public/
├── docs/                       # Generated PDF guides
├── music/                      # ITC Radio music files
├── sw.js                       # Service worker (PWA)
└── manifest.json               # PWA manifest</pre>
    
    <h3>2.4 Data Flow</h3>
    
    <h4>Typical Request Flow:</h4>
    <pre>1. User Action (Frontend)
   ↓
2. Axios API Call → lib/api.ts
   ↓
3. HTTP Request with JWT token
   ↓
4. FastAPI Route Handler
   ↓
5. JWT Validation & RBAC Check
   ↓
6. Business Logic Processing
   ↓
7. Redis Data Operations
   ↓
8. Response (JSON)
   ↓
9. Frontend State Update
   ↓
10. UI Re-render</pre>
    
    <h3>2.5 Monitoring System Flow</h3>
    
    <h4>P2P Health Check Cycle:</h4>
    <pre>1. Background Task (every 30 seconds)
   ↓
2. Fetch All Registered Nodes from Redis
   ↓
3. For Each Node:
   ├─ Open TCP Socket Connection
   ├─ Send Bitcoin Protocol VERSION Message
   ├─ Await VERACK Response (5-second timeout)
   ├─ Success → Award Points
   └─ Failure → Record Downtime
   ↓
4. Update Redis with Results
   ↓
5. Calculate Uptime Ratios
   ↓
6. Apply Subscription Multipliers
   ↓
7. Update Leaderboards/Stats
   ↓
8. Sleep Until Next Cycle</pre>
</div>

<!-- CHAPTER 3 -->
<div class="section">
    <h2>3. Authentication & Security</h2>
    
    <h3>3.1 JWT Authentication</h3>
    
    <h4>Token Generation:</h4>
    <pre># backend/core/security.py

from jose import jwt
from datetime import datetime, timedelta

SECRET_KEY = os.getenv("SESSION_SECRET")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)</pre>
    
    <h4>Token Validation:</h4>
    <pre>def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401)
        return username
    except JWTError:
        raise HTTPException(status_code=401)</pre>
    
    <h4>Frontend Usage:</h4>
    <pre>// lib/api.ts

const token = localStorage.getItem("token");

axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

// Auto-logout on 401
axios.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);</pre>
    
    <h3>3.2 Two-Factor Authentication (2FA)</h3>
    
    <h4>Setup Process:</h4>
    <pre># Generate 2FA secret
import pyotp
import qrcode

secret = pyotp.random_base32()
totp = pyotp.TOTP(secret)
provisioning_uri = totp.provisioning_uri(
    name=username,
    issuer_name="INOP"
)

# Generate QR code
qr = qrcode.make(provisioning_uri)
qr.save(f"qr_{username}.png")</pre>
    
    <h4>Verification:</h4>
    <pre>def verify_2fa(secret: str, code: str) -> bool:
    totp = pyotp.TOTP(secret)
    return totp.verify(code, valid_window=1)  # Allow 30s drift</pre>
    
    <h3>3.3 Role-Based Access Control (RBAC)</h3>
    
    <h4>User Roles:</h4>
    <pre>ROLES = {
    "operator": {
        "can_add_nodes": True,
        "can_view_own_data": True,
        "can_access_admin": False
    },
    "moderator": {
        "can_add_nodes": True,
        "can_manage_users": True,
        "can_flag_nodes": True,
        "can_access_admin": True
    },
    "super_admin": {
        "can_do_everything": True,
        "can_manage_pool": True,
        "can_process_payouts": True,
        "can_toggle_maintenance": True
    }
}</pre>
    
    <h4>Decorator for Protection:</h4>
    <pre>from functools import wraps

def require_role(role: str):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            token = get_token_from_request()
            user = verify_token(token)
            user_role = get_user_role(user)
            
            if user_role != role and user_role != "super_admin":
                raise HTTPException(status_code=403, detail="Insufficient permissions")
            
            return await func(*args, **kwargs)
        return wrapper
    return decorator

# Usage
@app.post("/admin/manage-pool")
@require_role("super_admin")
async def manage_pool():</pre>
    
    <h3>3.4 Security Headers</h3>
    
    <h4>Middleware Implementation:</h4>
    <pre>@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000"
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    
    return response</pre>
    
    <h3>3.5 Rate Limiting</h3>
    
    <h4>Implementation:</h4>
    <pre># Using slowapi
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.get("/api/stats")
@limiter.limit("100/minute")
async def get_stats():
    ...</pre>
</div>

<!-- CHAPTER 4 -->
<div class="section">
    <h2>4. API Reference</h2>
    
    <h3>4.1 Authentication Endpoints</h3>
    
    <h4>POST /auth/register</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /auth/register
    </div>
    <p>Register a new user account.</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "username": "string",
  "email": "string",
  "password": "string",
  "wallet_address": "string",
  "invite_code": "string (optional)",
  "subscription_tier": "string (optional)"
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "success": true,
  "message": "Registration successful",
  "username": "string"
}</pre>
    
    <h4>POST /auth/login</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /auth/login
    </div>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "username": "string",
  "password": "string",
  "totp_code": "string (if 2FA enabled)"
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "token": "eyJhbGciOiJIUzI1...",
  "username": "string",
  "role": "operator|moderator|super_admin",
  "has_2fa": boolean
}</pre>
    
    <h3>4.2 Node Management Endpoints</h3>
    
    <h4>GET /nodes</h4>
    <div class="endpoint">
        <span class="method get">GET</span> /nodes
    </div>
    <p>Get all nodes for authenticated user.</p>
    
    <p><strong>Headers:</strong></p>
    <pre>Authorization: Bearer {token}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "nodes": [
    {
      "ip": "123.45.67.89",
      "port": 5889,
      "status": "healthy|offline|degraded",
      "points": 1234.56,
      "uptime": 98.5,
      "last_check": "2025-10-24T12:34:56Z",
      "flagged": false
    }
  ],
  "total": 1
}</pre>
    
    <h4>POST /nodes/add</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /nodes/add
    </div>
    <p>Register a new node (requires 2FA).</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "ip": "123.45.67.89",
  "port": 5889,
  "totp_code": "123456"
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "success": true,
  "message": "Node registered successfully",
  "node": {
    "ip": "123.45.67.89",
    "port": 5889,
    "status": "healthy"
  }
}</pre>
    
    <h4>DELETE /nodes/remove</h4>
    <div class="endpoint">
        <span class="method delete">DELETE</span> /nodes/remove
    </div>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "ip": "123.45.67.89",
  "port": 5889
}</pre>
    
    <h3>4.3 Rewards Endpoints</h3>
    
    <h4>GET /rewards</h4>
    <div class="endpoint">
        <span class="method get">GET</span> /rewards
    </div>
    <p>Get pending rewards and history.</p>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "pending_rewards": 12.34567890,
  "total_earned": 100.12345678,
  "history": [
    {
      "amount": 5.0,
      "date": "2025-10-20",
      "txid": "abc123..."
    }
  ]
}</pre>
    
    <h4>POST /rewards/claim-airdrop</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /rewards/claim-airdrop
    </div>
    <p>Claim daily subscriber airdrop (requires 2FA).</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "totp_code": "123456"
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "success": true,
  "amount": 2.0,
  "psbt": "cHNidP8BA...",
  "message": "Airdrop claimed, pending admin processing"
}</pre>
    
    <h3>4.4 Subscription Endpoints</h3>
    
    <h4>GET /subscriptions</h4>
    <div class="endpoint">
        <span class="method get">GET</span> /subscriptions
    </div>
    <p>Get available subscription tiers and prices.</p>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "tiers": [
    {
      "name": "Basic",
      "price_usd": 15,
      "multiplier": 1.25,
      "daily_airdrop": 0.5,
      "features": ["Priority support", "Airdrop access"]
    },
    {
      "name": "Pro",
      "price_usd": 40,
      "multiplier": 1.50,
      "daily_airdrop": 1.0,
      "features": [...]
    }
  ]
}</pre>
    
    <h4>POST /subscriptions/purchase</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /subscriptions/purchase
    </div>
    <p>Initiate subscription purchase.</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "tier": "Pro",
  "duration_months": 1
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "payment_url": "https://nowpayments.io/payment/...",
  "payment_id": "12345678",
  "amount_usd": 40
}</pre>
    
    <h3>4.5 Oracle AI Endpoints</h3>
    
    <h4>POST /oracle/chat</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /oracle/chat
    </div>
    <p>Send message to Oracle AI assistant.</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "message": "How do I register a node?",
  "conversation_history": [
    {
      "role": "user",
      "content": "Previous message"
    },
    {
      "role": "assistant",
      "content": "Previous response"
    }
  ]
}</pre>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "response": "To register a node, follow these steps...",
  "conversation_id": "uuid",
  "remaining_requests": 95
}</pre>
    
    <h3>4.6 Admin Endpoints</h3>
    
    <h4>GET /admin/stats</h4>
    <div class="endpoint">
        <span class="method get">GET</span> /admin/stats
    </div>
    <p>Get platform-wide statistics (admin only).</p>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "total_users": 1500,
  "total_nodes": 3200,
  "total_points": 1000000,
  "pool_balance": 500.0,
  "pending_rewards": 245.67,
  "active_subscriptions": 450
}</pre>
    
    <h4>POST /admin/manage-pool</h4>
    <div class="endpoint">
        <span class="method post">POST</span> /admin/manage-pool
    </div>
    <p>Update reward pool balance (super admin only, requires 2FA).</p>
    
    <p><strong>Request Body:</strong></p>
    <pre>{
  "new_balance": 1000.0,
  "totp_code": "123456"
}</pre>
    
    <h3>4.7 Network Stats Endpoints</h3>
    
    <h4>GET /network/stats</h4>
    <div class="endpoint">
        <span class="method get">GET</span> /network/stats
    </div>
    <p>Get real-time blockchain network statistics.</p>
    
    <p><strong>Response (200):</strong></p>
    <pre>{
  "block_height": 123456,
  "volume_24h": 1234567.89,
  "circulating_supply": 10000000,
  "hashrate": "15.5 MH/s"
}</pre>
    
    <h3>4.8 Error Responses</h3>
    
    <h4>Standard Error Format:</h4>
    <pre>{
  "detail": "Error message describing what went wrong"
}</pre>
    
    <h4>Common Status Codes:</h4>
    <table>
        <tr>
            <th>Code</th>
            <th>Meaning</th>
            <th>Common Cause</th>
        </tr>
        <tr>
            <td>400</td>
            <td>Bad Request</td>
            <td>Invalid input data, validation failed</td>
        </tr>
        <tr>
            <td>401</td>
            <td>Unauthorized</td>
            <td>Missing or invalid JWT token</td>
        </tr>
        <tr>
            <td>403</td>
            <td>Forbidden</td>
            <td>Insufficient permissions (RBAC)</td>
        </tr>
        <tr>
            <td>404</td>
            <td>Not Found</td>
            <td>Resource doesn't exist</td>
        </tr>
        <tr>
            <td>429</td>
            <td>Too Many Requests</td>
            <td>Rate limit exceeded</td>
        </tr>
        <tr>
            <td>500</td>
            <td>Internal Server Error</td>
            <td>Server-side issue</td>
        </tr>
        <tr>
            <td>503</td>
            <td>Service Unavailable</td>
            <td>Maintenance mode active</td>
        </tr>
    </table>
</div>

<!-- CHAPTER 5 -->
<div class="section">
    <h2>5. Frontend Integration</h2>
    
    <h3>5.1 API Helper (lib/api.ts)</h3>
    
    <pre>import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto-attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;</pre>
    
    <h3>5.2 Example Component</h3>
    
    <pre>"use client";

import { useState, useEffect } from 'react';
import api from '@/lib/api';

interface Node {
  ip: string;
  port: number;
  status: string;
  points: number;
}

export default function NodesList() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNodes();
  }, []);

  const fetchNodes = async () => {
    try {
      const response = await api.get('/nodes');
      setNodes(response.data.nodes);
    } catch (error) {
      console.error('Failed to fetch nodes:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {nodes.map((node) => (
        <div key={`${node.ip}:${node.port}`}>
          <h3>{node.ip}:{node.port}</h3>
          <p>Status: {node.status}</p>
          <p>Points: {node.points}</p>
        </div>
      ))}
    </div>
  );
}</pre>
    
    <h3>5.3 Toast Notifications</h3>
    
    <pre>import { useToast } from '@/components/ToastProvider';

function MyComponent() {
  const { showToast } = useToast();

  const handleAction = async () => {
    try {
      await api.post('/nodes/add', { ... });
      showToast('Node registered successfully!', 'success');
    } catch (error) {
      showToast('Failed to register node', 'error');
    }
  };
}</pre>
    
    <h3>5.4 Protected Routes</h3>
    
    <pre>"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProtectedPage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
    }
  }, [router]);

  return <div>Protected Content</div>;
}</pre>
</div>

<!-- CHAPTER 6 -->
<div class="section">
    <h2>6. Database Schema (Redis)</h2>
    
    <h3>6.1 Data Structures</h3>
    
    <h4>Users (Hash):</h4>
    <pre>Key: user:{username}
Fields:
  email: string
  password_hash: string
  wallet_address: string
  role: operator|moderator|super_admin
  totp_secret: string (if 2FA enabled)
  created_at: timestamp
  referrer: username (who invited)
  invite_code: unique_code</pre>
    
    <h4>Nodes (Hash):</h4>
    <pre>Key: node:{ip}:{port}
Fields:
  username: owner
  status: healthy|offline|degraded
  last_check: timestamp
  total_checks: integer
  successful_checks: integer
  points: float
  flagged: boolean
  registered_at: timestamp</pre>
    
    <h4>Subscriptions (Hash):</h4>
    <pre>Key: subscription:{username}
Fields:
  tier: Basic|Pro|Elite
  active: boolean
  expires_at: timestamp
  purchased_at: timestamp
  payment_id: string</pre>
    
    <h4>Points Leaderboard (Sorted Set):</h4>
    <pre>Key: leaderboard:points
Members: username
Scores: total_points

# Top 10 users
ZREVRANGE leaderboard:points 0 9 WITHSCORES</pre>
    
    <h3>6.2 Common Operations</h3>
    
    <h4>Get User:</h4>
    <pre>import redis.asyncio as redis

async def get_user(username: str):
    r = redis.Redis(...)
    user_data = await r.hgetall(f"user:{username}")
    return user_data</pre>
    
    <h4>Add Node:</h4>
    <pre>async def add_node(username: str, ip: str, port: int):
    node_key = f"node:{ip}:{port}"
    await r.hset(node_key, mapping={
        "username": username,
        "status": "offline",
        "points": 0,
        "registered_at": datetime.now().isoformat()
    })
    await r.sadd(f"user:{username}:nodes", f"{ip}:{port}")</pre>
    
    <h4>Award Points:</h4>
    <pre>async def award_points(username: str, points: float):
    await r.hincrbyfloat(f"user:{username}", "points", points)
    await r.zadd("leaderboard:points", {username: points})</pre>
</div>

<!-- CHAPTER 7 -->
<div class="section">
    <h2>7. Deployment Guide</h2>
    
    <h3>7.1 Production Architecture</h3>
    
    <pre>┌──────────────────────┐
│   Cloudflare CDN     │  (Static assets, SSL, DDoS protection)
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  earn.interchained   │  Next.js (Frontend)
│  .org                │  Vercel / VPS
└──────────────────────┘
           │
           │ API Calls
           ▼
┌──────────────────────┐
│  ix-api.interchained │  FastAPI (Backend)
│  .org                │  VPS / Cloud Server
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  Redis Database      │  Persistent storage
│  (with RDB/AOF)      │  Same server or Redis Cloud
└──────────────────────┘</pre>
    
    <h3>7.2 Backend Deployment (Systemd)</h3>
    
    <pre># /etc/systemd/system/inop-backend.service

[Unit]
Description=INOP Backend API
After=network.target redis.service

[Service]
Type=simple
User=inop
WorkingDirectory=/home/inop/inop/backend
Environment="PATH=/home/inop/.venv/bin"
ExecStart=/home/inop/.venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target

# Commands:
# sudo systemctl daemon-reload
# sudo systemctl enable inop-backend
# sudo systemctl start inop-backend
# sudo systemctl status inop-backend</pre>
    
    <h3>7.3 Frontend Deployment</h3>
    
    <h4>Option 1: Vercel (Recommended):</h4>
    <pre># Deploy to Vercel
vercel --prod

# Set environment variable in Vercel dashboard:
NEXT_PUBLIC_API_URL=https://ix-api.interchained.org</pre>
    
    <h4>Option 2: Self-Hosted:</h4>
    <pre># Build for production
npm run build

# Start with PM2
pm2 start npm --name "inop-frontend" -- start
pm2 save
pm2 startup</pre>
    
    <h3>7.4 Nginx Reverse Proxy</h3>
    
    <pre># /etc/nginx/sites-available/inop

# Backend API
server {
    listen 80;
    server_name ix-api.interchained.org;
    
    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# Frontend (if self-hosting)
server {
    listen 80;
    server_name earn.interchained.org;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
    }
}

# SSL with Certbot:
# sudo certbot --nginx -d ix-api.interchained.org
# sudo certbot --nginx -d earn.interchained.org</pre>
    
    <h3>7.5 Redis Persistence</h3>
    
    <pre># /etc/redis/redis.conf

# Enable RDB snapshots
save 900 1      # After 900 sec if at least 1 key changed
save 300 10     # After 300 sec if at least 10 keys changed
save 60 10000   # After 60 sec if at least 10000 keys changed

# Enable AOF
appendonly yes
appendfsync everysec

# Backup location
dir /var/lib/redis/

# Regular backups
# 0 2 * * * cp /var/lib/redis/dump.rdb /backup/redis/dump-$(date +\%Y\%m\%d).rdb</pre>
</div>

<!-- CHAPTER 8 -->
<div class="section">
    <h2>8. Development Workflow</h2>
    
    <h3>8.1 Git Workflow</h3>
    
    <pre># Create feature branch
git checkout -b feature/new-feature

# Make changes, commit
git add .
git commit -m "feat: add new feature"

# Push to remote
git push origin feature/new-feature

# Create pull request
# After review and merge, delete branch</pre>
    
    <h3>8.2 Code Style</h3>
    
    <h4>Backend (Python):</h4>
    <pre># Use Black formatter
black backend/

# Type hints
def get_user(username: str) -> dict:
    ...

# Async by default
async def process_data():
    ...</pre>
    
    <h4>Frontend (TypeScript):</h4>
    <pre>// Use Prettier
npm run format

// Type safety
interface User {
  username: string;
  role: string;
}

// Functional components
export default function Component(): JSX.Element {
  ...
}</pre>
    
    <h3>8.3 Environment Management</h3>
    
    <pre># Development
.env.local

# Staging
.env.staging

# Production
.env.production

# Never commit .env files!
# Use .env.example as template</pre>
</div>

<!-- CHAPTER 9 -->
<div class="section">
    <h2>9. Testing & QA</h2>
    
    <h3>9.1 Backend Testing</h3>
    
    <pre># Install pytest
pip install pytest pytest-asyncio httpx

# Test file: tests/test_auth.py
import pytest
from httpx import AsyncClient
from main import app

@pytest.mark.asyncio
async def test_register():
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post("/auth/register", json={
            "username": "testuser",
            "email": "test@example.com",
            "password": "testpass123",
            "wallet_address": "ITCxxx..."
        })
        assert response.status_code == 200

# Run tests
pytest tests/</pre>
    
    <h3>9.2 Frontend Testing</h3>
    
    <pre># Install testing libraries
npm install -D @testing-library/react @testing-library/jest-dom jest

# Test file: __tests__/components/NodeList.test.tsx
import { render, screen } from '@testing-library/react';
import NodesList from '@/components/NodesList';

test('renders node list', () => {
  render(<NodesList />);
  expect(screen.getByText('Nodes')).toBeInTheDocument();
});

# Run tests
npm test</pre>
    
    <h3>9.3 Manual Testing Checklist</h3>
    
    <ul>
        <li>☑ User registration (with/without invite code)</li>
        <li>☑ Login with correct/incorrect credentials</li>
        <li>☑ 2FA setup and verification</li>
        <li>☑ Node registration and monitoring</li>
        <li>☑ Points accumulation</li>
        <li>☑ Subscription purchase flow</li>
        <li>☑ Airdrop claiming</li>
        <li>☑ Admin panel access control</li>
        <li>☑ Mobile responsiveness</li>
        <li>☑ PWA installation</li>
    </ul>
</div>

<!-- CHAPTER 10 -->
<div class="section">
    <h2>10. Appendix: Code Examples</h2>
    
    <h3>10.1 Complete API Route Example</h3>
    
    <pre># backend/api/nodes.py

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from core.security import verify_token, verify_2fa_required
from core.database import get_redis

router = APIRouter()

class AddNodeRequest(BaseModel):
    ip: str
    port: int
    totp_code: str

@router.post("/nodes/add")
async def add_node(
    request: AddNodeRequest,
    username: str = Depends(verify_token),
    r = Depends(get_redis)
):
    # Verify 2FA
    user = await r.hgetall(f"user:{username}")
    if user.get("totp_secret"):
        if not verify_2fa(user["totp_secret"], request.totp_code):
            raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Check if node already exists
    node_key = f"node:{request.ip}:{request.port}"
    if await r.exists(node_key):
        raise HTTPException(status_code=400, detail="Node already registered")
    
    # Register node
    await r.hset(node_key, mapping={
        "username": username,
        "status": "offline",
        "points": 0,
        "registered_at": datetime.now().isoformat()
    })
    
    await r.sadd(f"user:{username}:nodes", f"{request.ip}:{request.port}")
    
    return {
        "success": True,
        "message": "Node registered successfully",
        "node": {
            "ip": request.ip,
            "port": request.port,
            "status": "offline"
        }
    }</pre>
    
    <h3>10.2 Complete React Component Example</h3>
    
    <pre>"use client";

import { useState } from 'react';
import api from '@/lib/api';
import { useToast } from '@/components/ToastProvider';

export default function AddNodeForm() {
  const [ip, setIp] = useState('');
  const [port, setPort] = useState('5889');
  const [totpCode, setTotpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post('/nodes/add', {
        ip,
        port: parseInt(port),
        totp_code: totpCode
      });

      showToast(response.data.message, 'success');
      setIp('');
      setPort('5889');
      setTotpCode('');
    } catch (error: any) {
      showToast(
        error.response?.data?.detail || 'Failed to add node',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          IP Address
        </label>
        <input
          type="text"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="123.45.67.89"
          required
          className="w-full px-4 py-2 border rounded"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Port
        </label>
        <input
          type="number"
          value={port}
          onChange={(e) => setPort(e.target.value)}
          required
          className="w-full px-4 py-2 border rounded"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          2FA Code
        </label>
        <input
          type="text"
          value={totpCode}
          onChange={(e) => setTotpCode(e.target.value)}
          placeholder="123456"
          maxLength={6}
          required
          className="w-full px-4 py-2 border rounded"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-yellow-500 text-black py-2 rounded font-bold"
      >
        {loading ? 'Adding...' : 'Add Node'}
      </button>
    </form>
  );
}</pre>
    
    <h3>10.3 Monitoring System Core Logic</h3>
    
    <pre># backend/core/monitoring.py

import asyncio
import socket
from datetime import datetime

async def check_node_health(ip: str, port: int, timeout: int = 5) -> bool:
    # Perform Bitcoin protocol P2P handshake
    # Returns True if node is healthy, False otherwise
    try:
        # Create socket connection
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(timeout)
        
        # Connect
        sock.connect((ip, port))
        
        # Send VERSION message (Bitcoin protocol)
        version_msg = create_version_message()
        sock.sendall(version_msg)
        
        # Wait for VERACK response
        response = sock.recv(1024)
        
        sock.close()
        
        # Validate response
        return validate_verack(response)
        
    except Exception as e:
        print(f"Health check failed for {ip}:{port} - {e}")
        return False

async def monitoring_loop():
    # Main monitoring loop - runs every 30 seconds
    while True:
        # Get all nodes
        nodes = await get_all_nodes()
        
        # Check each node
        for node in nodes:
            healthy = await check_node_health(node['ip'], node['port'])
            
            if healthy:
                await award_points(node['username'], 1.0)
                await update_node_status(node, 'healthy')
            else:
                await update_node_status(node, 'offline')
        
        # Calculate uptime bonuses
        await calculate_uptime_bonuses()
        
        # Sleep until next cycle
        await asyncio.sleep(30)</pre>
</div>

<!-- FOOTER -->
<div class="footer">
    <h3>Developer Resources</h3>
    <p>
        <strong>GitHub Repository:</strong> https://github.com/interchained/inop<br>
        <strong>API Documentation:</strong> https://ix-api.interchained.org/docs<br>
        <strong>Telegram Developer Chat:</strong> https://t.me/Interchained<br>
        <strong>INOP Platform:</strong> https://earn.interchained.org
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
    
    output_path = os.path.join(output_dir, "DEVELOPER_GUIDE.pdf")
    
    print("📄 Generating Developer Documentation PDF...")
    HTML(string=content).write_pdf(output_path)
    print(f"✅ Developer Guide generated: {output_path}")
    
    # Get file size
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"📊 File size: {size_mb:.2f} MB")

if __name__ == "__main__":
    generate_pdf()
