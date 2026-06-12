from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from contextlib import asynccontextmanager
import redis.asyncio as redis
from api import auth, nodes, admin, monitoring, points_config, subscriptions, chat, oauth, analytics, oracle, network_stats, crash, blog, market, support, payouts, managed_nodes, hosting, hosting_admin, hosting_blog, hosting_support, news, inews_auth, inews_blog, inews_oracle, inews_aggregator, inews_comments, inews_admin, inews_profiles, inews_dashboard, inews_tipping, inews_notifications, inews_ledger, inews_profile_posts, inews_crash, inews_subscriptions, inews_wallet, inews_threads, inews_search, inews_bookmarks, exchange_explorer, otc_manager, inews_quests, inews_analytics, inews_ads, inews_ads_analytics, launchpad, launchpad_admin_iusd, trading_arena
from routes import about_oracle
from config import settings
from crash_game.game_engine import CrashGameEngine
from inews_crash_game.game_engine import CrashGameEngine as iNEWSCrashGameEngine
from trading_arena.game_engine import TradingArenaEngine
import asyncio

redis_client = None
monitoring_task = None
crash_game_task = None
inews_crash_game_task = None
managed_node_monitor_task = None
subscription_expiration_task = None
node_health_monitor_task = None
payment_reconciliation_task = None
server_status_sync_task = None
billing_worker_task = None
news_redis_listener_task = None
inews_subscription_renewal_task = None
usdx_supply_sync_task = None

# Security Headers Middleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        # Prevent clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        # Prevent MIME sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        # Enable XSS protection
        response.headers["X-XSS-Protection"] = "1; mode=block"
        # Strict Transport Security (HTTPS only in production)
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        # Content Security Policy - restrictive for XSS protection
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https:; "
            "font-src 'self' data:; "
            "connect-src 'self' https://explorer.interchained.org; "
            "frame-ancestors 'none';"
        )
        # Referrer Policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # Permissions Policy
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        return response

@asynccontextmanager
async def lifespan(app: FastAPI):
    global redis_client, monitoring_task, crash_game_task, inews_crash_game_task, managed_node_monitor_task, subscription_expiration_task, node_health_monitor_task, payment_reconciliation_task, server_status_sync_task, billing_worker_task, news_redis_listener_task, inews_subscription_renewal_task, usdx_supply_sync_task
    
    redis_client = redis.Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        db=settings.REDIS_DB,
        decode_responses=True
    )
    app.state.redis = redis_client
    
    from monitoring.node_monitor import start_monitoring
    monitoring_task = asyncio.create_task(start_monitoring(redis_client))
    
    # Initialize and start crash game engine (INOP)
    crash.game_engine = CrashGameEngine(redis_client)
    await crash.game_engine.initialize()
    crash_game_task = asyncio.create_task(crash.game_engine.start())
    print("🎮 INOP Crash game engine started!")
    
    # Initialize and start iNEWS crash game engine
    inews_crash.inews_game_engine = iNEWSCrashGameEngine(redis_client)
    await inews_crash.inews_game_engine.initialize()
    inews_crash_game_task = asyncio.create_task(inews_crash.inews_game_engine.start())
    print("🎮 iNEWS Crash game engine started (USDx)!")
    
    # Start managed node expiration monitor
    from services.managed_node_monitor import start_managed_node_monitor
    managed_node_monitor_task = asyncio.create_task(start_managed_node_monitor(redis_client))
    print("📡 Managed node monitor started!")
    
    # Start subscription expiration monitor
    from services.subscription_expiration import start_subscription_expiration_worker
    await start_subscription_expiration_worker(redis_client)
    print("⏰ Subscription expiration monitor started!")
    
    # Start node health monitor (auto-flag unresponsive nodes)
    from services.node_health_monitor import start_node_health_monitor
    node_health_monitor_task = asyncio.create_task(start_node_health_monitor(redis_client))
    print("🏥 Node health monitor started (auto-flag unresponsive nodes)!")
    
    # Start payment reconciliation worker for hosting platform
    from hosting.payment_reconciliation import PaymentReconciliationWorker
    payment_reconciliation_worker = PaymentReconciliationWorker(redis_client, poll_interval=60)
    payment_reconciliation_task = asyncio.create_task(payment_reconciliation_worker.start())
    print("💰 Payment reconciliation worker started (polling every 60s)!")
    
    # Start server status sync worker for hosting platform
    from hosting.server_status_sync import ServerStatusSyncWorker
    server_status_sync_worker = ServerStatusSyncWorker(redis_client, sync_interval=120)
    server_status_sync_task = asyncio.create_task(server_status_sync_worker.start())
    print("🔄 Server status sync worker started (syncing every 120s)!")
    
    # Start billing worker for hosting platform (auto-renewal, suspension, deletion)
    from hosting.billing_worker import BillingWorker
    billing_worker = BillingWorker(redis_client, check_interval=60)  # Check every 60 seconds (1 minute)
    billing_worker_task = asyncio.create_task(billing_worker.start())
    print("💰 Billing worker started (checking every 60 seconds)!")
    
    # Start server integrity worker (repairs hosting:servers set)
    from hosting.server_integrity_worker import ServerIntegrityWorker
    integrity_worker = ServerIntegrityWorker(redis_client)
    # Run initial repair on startup
    await integrity_worker.repair_server_set()
    # Start periodic checks every 5 minutes
    integrity_worker_task = asyncio.create_task(integrity_worker.run_periodic_check(interval_seconds=300))
    print("🔧 Server integrity worker started (checking every 5 minutes)!")
    
    # Start iNEWS WebSocket listener only (worker runs separately)
    from news.live_feed import redis_listener
    
    # Connect to Redis and start listener (NO polling worker - that runs separately!)
    await redis_listener.connect()
    news_redis_listener_task = asyncio.create_task(redis_listener.listen())
    
    print("📰 iNEWS WebSocket listener started (worker runs as separate process)!")
    
    # Start iNEWS subscription renewal worker (checks every hour)
    from news.subscription_renewal_worker import start_subscription_renewal_worker
    inews_subscription_renewal_task = asyncio.create_task(start_subscription_renewal_worker(redis_client, check_interval=3600))
    print("🔄 iNEWS subscription renewal worker started (checking every hour)!")
    
    # Initialize OTC Rate Management System
    from api.otc_manager import initialize_otc_system
    await initialize_otc_system(redis_client)
    print("💱 OTC Rate Management System initialized!")
    
    # Start USDx supply sync worker (syncs every 10 seconds)
    from services.usdx_supply_sync_worker import start_usdx_supply_sync_worker
    usdx_supply_sync_task = asyncio.create_task(start_usdx_supply_sync_worker(redis_client, sync_interval=10))
    print("💱 USDx supply sync worker started (syncing every 10s)!")
    
    # Initialize LaunchPad Lua scripts
    from launchpad.lua_loader import lua_loader
    lua_loader.load_all_scripts()
    await lua_loader.register_scripts(redis_client)
    print("🚀 LaunchPad Lua scripts loaded and registered!")
    
    # Initialize Trading Arena engine and restore active games
    app.state.trading_arena = TradingArenaEngine(redis_client)
    await app.state.trading_arena.initialize_games()
    print("🏟️ Trading Arena engine initialized!")
    
    yield
    
    if subscription_expiration_task:
        subscription_expiration_task.cancel()
    if managed_node_monitor_task:
        managed_node_monitor_task.cancel()
    if crash_game_task:
        crash_game_task.cancel()
    if inews_crash_game_task:
        inews_crash_game_task.cancel()
    if monitoring_task:
        monitoring_task.cancel()
    if payment_reconciliation_task:
        payment_reconciliation_task.cancel()
    if server_status_sync_task:
        server_status_sync_task.cancel()
    if billing_worker_task:
        billing_worker_task.cancel()
    if integrity_worker_task:
        integrity_worker_task.cancel()
    if news_redis_listener_task:
        news_redis_listener_task.cancel()
    if inews_subscription_renewal_task:
        inews_subscription_renewal_task.cancel()
    if usdx_supply_sync_task:
        usdx_supply_sync_task.cancel()
    if redis_client:
        await redis_client.close()

app = FastAPI(title="Interchained Node Operators Panel", lifespan=lifespan)

# Production-ready CORS configuration
# Split, strip whitespace, remove duplicates, and filter empty strings
allowed_origins = list(set([
    origin.strip() 
    for origin in settings.CORS_ORIGINS.split(",") 
    if origin.strip()
]))
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH"],
    allow_headers=["Content-Type", "Authorization", "X-CSRF-Token"],
    expose_headers=["Content-Type"],
    max_age=600,
)

# Add security headers middleware
app.add_middleware(SecurityHeadersMiddleware)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(oauth.router, prefix="/api", tags=["OAuth"])
app.include_router(nodes.router, prefix="/api/nodes", tags=["Nodes"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(monitoring.router, prefix="/api/monitoring", tags=["Monitoring"])
app.include_router(points_config.router, prefix="/api/points", tags=["IGP Configuration"])
app.include_router(subscriptions.router, prefix="/api/subscriptions", tags=["Subscriptions"])
app.include_router(chat.router, prefix="/api", tags=["Chat"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(oracle.router, prefix="/api", tags=["Oracle AI"])
app.include_router(network_stats.router, prefix="/api", tags=["Network Stats"])
app.include_router(crash.router, prefix="/api", tags=["Crash Game"])
app.include_router(blog.router, prefix="/api/blog", tags=["Blog"])
app.include_router(market.router, tags=["Market"])
app.include_router(exchange_explorer.router, tags=["Exchange Explorer"])
app.include_router(support.router, prefix="/api/support", tags=["Support"])
app.include_router(payouts.router, prefix="/api/payouts", tags=["Payouts"])
app.include_router(managed_nodes.router, prefix="/api/managed-nodes", tags=["Managed Nodes"])
app.include_router(hosting.router, tags=["Hosting Platform"])
app.include_router(hosting_admin.router, tags=["Hosting Admin"])
app.include_router(hosting_blog.router, tags=["Hosting Blog"])
app.include_router(hosting_support.router, tags=["Hosting Support"])
app.include_router(news.router, tags=["iNEWS"])
app.include_router(inews_auth.router, tags=["iNEWS Auth"])
app.include_router(inews_blog.router, tags=["iNEWS Blog"])
app.include_router(inews_comments.router, tags=["iNEWS Comments"])
app.include_router(inews_oracle.router, tags=["iNEWS Oracle AI"])
app.include_router(inews_aggregator.router, tags=["iNEWS Aggregator"])
app.include_router(inews_admin.router, prefix="/api", tags=["iNEWS Admin"])
app.include_router(inews_profiles.router, prefix="/api", tags=["iNEWS Profiles"])
app.include_router(inews_profile_posts.router, tags=["iNEWS Profile Posts"])
app.include_router(inews_dashboard.router, tags=["iNEWS Dashboard"])  # Router has /api/inews/dashboard prefix already
app.include_router(inews_tipping.router, prefix="/api", tags=["iNEWS Tipping"])
app.include_router(inews_notifications.router, tags=["iNEWS Notifications"])
app.include_router(inews_ledger.router, tags=["iNEWS Ledger"])
app.include_router(inews_crash.router, prefix="/api/inews", tags=["iNEWS Crash Game"])
app.include_router(inews_subscriptions.router, prefix="/api/inews/subscription", tags=["iNEWS Subscriptions"])
app.include_router(inews_wallet.router, prefix="/api/inews/wallet", tags=["iNEWS Wallet"])
app.include_router(otc_manager.router, tags=["OTC Manager"])
app.include_router(inews_threads.router, prefix="/api", tags=["iNEWS Threads"])
app.include_router(inews_search.router, tags=["iNEWS Search"])
app.include_router(inews_bookmarks.router, tags=["iNEWS Bookmarks"])
app.include_router(inews_quests.router, tags=["iNEWS Quest"])
app.include_router(inews_analytics.router, tags=["iNEWS Analytics"])
app.include_router(inews_ads.router, prefix="/api/inews", tags=["iNEWS Advertising"])
app.include_router(inews_ads_analytics.router, prefix="/api/inews", tags=["iNEWS Ad Analytics"])
app.include_router(launchpad.router, tags=["iNEWS LaunchPad"])
app.include_router(launchpad_admin_iusd.router, tags=["LaunchPad Admin iUSD"])
app.include_router(about_oracle.router, tags=["About Oracle AI"])
app.include_router(trading_arena.router, prefix="/api", tags=["Trading Arena"])

@app.get("/")
async def root():
    return {"message": "Interchained Node Operators Panel API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# iNEWS WebSocket endpoint
from fastapi import WebSocket
from news.live_feed import websocket_endpoint as news_websocket

@app.websocket("/ws/news")
async def websocket_news(websocket: WebSocket):
    """WebSocket endpoint for iNEWS live data streaming"""
    await news_websocket(websocket)
