import asyncio
import redis.asyncio as redis
from models import User, Node, NodePoints, InviteCode, Subscription, SubscriptionTier
from auth import get_password_hash
from database import RedisDB
from datetime import datetime, timedelta
import uuid
import os

async def seed_database():
    redis_db = int(os.getenv("REDIS_DB", "0"))
    r = await redis.Redis(host='localhost', port=6379, db=redis_db, decode_responses=True)
    db = RedisDB(r)
    
    print("🌱 Seeding database with mock data...")
    
    # Create subscription tiers
    tiers = [
        SubscriptionTier(
            id="elite",
            name="ELITE",
            duration_days=90,
            price_usd=150.0,
            points_boost_percentage=5.0,
            daily_airdrop_amount=300.0,
            max_nodes=25,
            is_active=True,
            created_at=datetime.utcnow().isoformat()
        ),
        SubscriptionTier(
            id="vip",
            name="VIP",
            duration_days=30,
            price_usd=60.0,
            points_boost_percentage=5.0,
            daily_airdrop_amount=100.0,
            max_nodes=10,
            is_active=True,
            created_at=datetime.utcnow().isoformat()
        ),
        SubscriptionTier(
            id="basic",
            name="BASIC",
            duration_days=7,
            price_usd=15.0,
            points_boost_percentage=5.0,
            daily_airdrop_amount=25.0,
            max_nodes=3,
            is_active=True,
            created_at=datetime.utcnow().isoformat()
        )
    ]
    
    for tier in tiers:
        await db.create_subscription_tier(tier)
    print("✓ Created subscription tiers")
    
    # Create users
    users_data = [
        {"username": "operator1", "display_name": "Operator1", "email": "op1@interchained.org", "password": "password123", "referred_by": None},
        {"username": "operator2", "display_name": "Operator2", "email": "op2@interchained.org", "password": "password123", "referred_by": "operator1"},
        {"username": "testuser", "display_name": "TestUser", "email": "test@interchained.org", "password": "password123", "referred_by": "operator1"},
        {"username": "noderunner", "display_name": "NodeRunner", "email": "runner@interchained.org", "password": "password123", "referred_by": None},
    ]
    
    users = {}
    for user_data in users_data:
        invite_code = f"INV{user_data['username'][:5].upper()}"
        
        user = User(
            username=user_data["username"],
            display_name=user_data["display_name"],
            email=user_data["email"],
            role="operator",
            hashed_password=get_password_hash(user_data["password"]),
            created_at=datetime.utcnow().isoformat(),
            is_active=True,
            invite_code=invite_code,
            referred_by=user_data["referred_by"]
        )
        await db.create_user(user)
        users[user_data["username"]] = user
        
        invite = InviteCode(
            code=invite_code,
            owner_username=user.username,
            created_at=datetime.utcnow().isoformat(),
            uses=0,
            is_active=True
        )
        await db.create_invite_code(invite)
        
        print(f"✓ Created user: {user_data['username']} (password: password123)")
    
    # Give operator1 a subscription
    subscription = Subscription(
        id=str(uuid.uuid4()),
        username="operator1",
        tier_id="vip",
        tier_name="VIP",
        start_date=datetime.utcnow().isoformat(),
        end_date=(datetime.utcnow() + timedelta(days=30)).isoformat(),
        is_active=True,
        points_boost=5.0,
        daily_airdrop_amount=100.0,
        created_at=datetime.utcnow().isoformat()
    )
    await db.create_subscription(subscription)
    print("✓ Created VIP subscription for operator1")
    
    # Create nodes for each user
    nodes_data = [
        {"username": "operator1", "name": "node-alpha", "wallet": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"},
        {"username": "operator1", "name": "node-beta", "wallet": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"},
        {"username": "operator2", "name": "node-gamma", "wallet": "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"},
        {"username": "testuser", "name": "test-node", "wallet": "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"},
        {"username": "noderunner", "name": "production-1", "wallet": "bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0g"},
        {"username": "noderunner", "name": "production-2", "wallet": "bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0g"},
    ]
    
    for node_data in nodes_data:
        node_id = str(uuid.uuid4())
        node = Node(
            id=node_id,
            operator_username=node_data["username"],
            node_name=node_data["name"],
            rpc_host="seed.interchained.org",
            rpc_port=17101 + len(await db.get_all_nodes()),
            p2p_host="seed.interchained.org",
            p2p_port=17171 + len(await db.get_all_nodes()),
            wallet_address=node_data["wallet"],
            created_at=datetime.utcnow().isoformat(),
            is_active=True
        )
        await db.create_node(node)
        
        # Create IGP for node
        IGP = NodePoints(
            node_id=node_id,
            operator_username=node_data["username"],
            p2p_points=120.5,
            rpc_points=45.3,
            total_points=165.8,
            cycle_points=82.4,
            uptime_percentage_p2p=95.5,
            uptime_percentage_rpc=88.2
        )
        await db.update_node_points(IGP)
        
        print(f"✓ Created node: {node_data['name']} for {node_data['username']}")
    
    # Set pool balance
    from models import PoolBalance
    pool = PoolBalance(
        total_pool=10000.0,
        total_node_points=995.4,
        last_updated=datetime.utcnow().isoformat(),
        updated_by="admin"
    )
    await db.set_pool_balance(pool)
    print("✓ Set pool balance: 10,000 INTC")
    
    # Add a few chat messages
    await db.add_chat_message("admin", "Welcome to Interchained Node Operators Protocol!", "super_admin")
    await db.add_chat_message("operator1", "Just set up my first node! 🚀", "operator")
    await db.add_chat_message("noderunner", "Running smoothly with 99% uptime", "operator")
    print("✓ Added chat messages")
    
    await r.close()
    print("\n🎉 Database seeded successfully!")
    print("\nTest Accounts:")
    print("  admin / admin123 (super_admin)")
    print("  operator1 / password123 (has VIP subscription)")
    print("  operator2 / password123")
    print("  testuser / password123")
    print("  noderunner / password123")

if __name__ == "__main__":
    asyncio.run(seed_database())
