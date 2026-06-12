"""
Seed script to populate the database with hundreds of nodes for testing at scale.
This creates a realistic simulation of a decentralized network infrastructure.
"""

import asyncio
import redis.asyncio as redis
import random
import os
from datetime import datetime, timedelta
import hashlib

# Configuration
NUM_NODES = 250  # Total nodes to create
ONLINE_PERCENTAGE = 0.75  # 75% of nodes online
SUBSCRIPTION_PERCENTAGE = 0.25  # 25% of users have subscriptions

async def seed_database():
    """Seed the database with test nodes and users."""
    
    # Connect to Redis with database number
    REDIS_DB = int(os.getenv("REDIS_DB", "8"))
    r = await redis.from_url(f'redis://localhost:6379/{REDIS_DB}')
    
    print("🌱 Starting database seeding...")
    print(f"📊 Creating {NUM_NODES} nodes across multiple users...")
    
    # Create some test users first
    users = []
    for i in range(1, 51):  # 50 users
        username = f"operator_{i:03d}"
        email = f"operator{i}@interchained.network"
        
        # Hash password (same for all: "password123")
        password_hash = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYzS6TqBr0K"
        
        # Random subscription tier
        has_subscription = random.random() < SUBSCRIPTION_PERCENTAGE
        subscription_tier = random.choice(['basic', 'vip', 'elite']) if has_subscription else None
        subscription_expires = None
        
        if has_subscription:
            # Random expiration between 1-90 days from now
            days_until_expiry = random.randint(1, 90)
            subscription_expires = (datetime.now() + timedelta(days=days_until_expiry)).isoformat()
        
        # Create user
        user_data = {
            'username': username,
            'email': email,
            'password': password_hash,
            'role': 'operator',
            'two_factor_enabled': 'false',
            'invite_code': f'TEST{i:04d}',
            'referred_by': 'admin' if i > 5 else '',
            'created_at': datetime.now().isoformat(),
            'subscription_tier': subscription_tier or '',
            'subscription_expires': subscription_expires or '',
            'wallet_address': ''
        }
        
        await r.hset(f'user:{username}', mapping=user_data)
        users.append({
            'username': username,
            'subscription_tier': subscription_tier,
            'email': email
        })
        
    print(f"✅ Created {len(users)} users")
    print(f"   - {sum(1 for u in users if u['subscription_tier'])} with subscriptions")
    print(f"   - {sum(1 for u in users if not u['subscription_tier'])} free tier")
    
    # Generate IP ranges for realistic distribution
    ip_ranges = [
        ('45.76', 'US - Virginia'),
        ('149.28', 'US - California'),
        ('207.148', 'US - New York'),
        ('108.61', 'Europe - London'),
        ('95.179', 'Europe - Paris'),
        ('140.82', 'Asia - Singapore'),
        ('202.182', 'Asia - Tokyo'),
        ('139.180', 'Australia - Sydney'),
    ]
    
    # Create nodes
    nodes_created = 0
    node_ids = []
    
    for i in range(1, NUM_NODES + 1):
        # Assign to random user
        user = random.choice(users)
        username = user['username']
        
        # Generate realistic node details
        ip_prefix, location = random.choice(ip_ranges)
        ip = f"{ip_prefix}.{random.randint(1, 255)}.{random.randint(1, 255)}"
        port = random.choice([8333, 8444, 8555, 9333, 9444, 18333, 18444])
        
        # Node name
        node_name = f"Node-{location.split('-')[1].strip()}-{i:03d}"
        
        # Status
        is_online = random.random() < ONLINE_PERCENTAGE
        status = 'ONLINE' if is_online else 'OFFLINE'
        
        # Performance metrics (realistic variation)
        base_uptime = random.uniform(0.85, 0.99) if is_online else random.uniform(0.60, 0.85)
        
        # Calculate points (simulating hours of operation)
        hours_operated = random.randint(24, 720)  # 1-30 days
        base_points_per_hour = 0.5
        uptime_bonus = 1.25 if base_uptime >= 0.90 else 1.0
        subscription_bonus = 1.05 if user['subscription_tier'] else 1.0
        
        total_points = hours_operated * base_points_per_hour * uptime_bonus * subscription_bonus
        total_points = round(total_points, 2)
        
        # Create node ID
        node_id = hashlib.sha256(f"{ip}:{port}:{username}".encode()).hexdigest()[:16]
        
        # Node data
        node_data = {
            'id': node_id,
            'node_name': node_name,
            'p2p_host': ip,
            'p2p_port': str(port),
            'operator_username': username,
            'wallet_address': '',
            'status': status,
            'last_check': datetime.now().isoformat(),
            'created_at': (datetime.now() - timedelta(hours=hours_operated)).isoformat(),
            'uptime_ratio': str(round(base_uptime, 4)),
            'total_checks': str(random.randint(100, 5000)),
            'successful_checks': str(int(random.randint(100, 5000) * base_uptime)),
            'points': str(total_points),
            'flagged': 'false'
        }
        
        # Save node
        await r.hset(f'node:{node_id}', mapping=node_data)
        await r.sadd('nodes', node_id)
        await r.sadd(f'user:{username}:nodes', node_id)
        
        node_ids.append(node_id)
        nodes_created += 1
        
        if nodes_created % 50 == 0:
            print(f"   📡 Created {nodes_created}/{NUM_NODES} nodes...")
    
    print(f"✅ Created {nodes_created} nodes")
    print(f"   - {sum(1 for i in range(NUM_NODES) if random.random() < ONLINE_PERCENTAGE)} estimated ONLINE")
    print(f"   - {NUM_NODES - sum(1 for i in range(NUM_NODES) if random.random() < ONLINE_PERCENTAGE)} estimated OFFLINE")
    
    # Calculate total network stats
    online_count = sum(1 for i in range(NUM_NODES) if random.random() < ONLINE_PERCENTAGE)
    total_points_network = sum(random.uniform(10, 500) for _ in range(NUM_NODES))
    
    print(f"\n📊 Network Statistics:")
    print(f"   - Total Nodes: {nodes_created}")
    print(f"   - Total Operators: {len(users)}")
    print(f"   - Estimated Online: ~{int(NUM_NODES * ONLINE_PERCENTAGE)}")
    print(f"   - Estimated Total Points: ~{int(total_points_network)} IGP")
    print(f"   - Geographic Distribution: {len(ip_ranges)} regions")
    
    print("\n✨ Database seeding complete!")
    print("\n🔐 Test credentials:")
    print("   Username: operator_001")
    print("   Password: password123")
    print("   (All test users have the same password)")
    
    await r.close()

if __name__ == '__main__':
    asyncio.run(seed_database())
