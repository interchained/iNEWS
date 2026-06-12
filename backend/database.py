import json
from datetime import datetime, timedelta
from typing import Optional, List
import asyncio
import redis.asyncio as redis
from models import User, Node, NodeStatus, NodePoints, PoolBalance, PendingReward, PayoutHistory, InviteCode, SubscriptionTier, Subscription, Invoice, DailyAirdrop, PublicSubscriptionPurchase, SupportTicket, ManagedNode

class RedisLock:
    """Context manager for Redis distributed locks"""
    def __init__(self, redis_client: redis.Redis, lock_key: str, timeout: int = 60):
        self.redis = redis_client
        self.lock_key = f"lock:{lock_key}"
        self.timeout = timeout
        self.lock_value = None
    
    async def __aenter__(self):
        import uuid
        self.lock_value = str(uuid.uuid4())
        
        # Try to acquire lock with max retries
        for _ in range(10):
            acquired = await self.redis.set(
                self.lock_key,
                self.lock_value,
                nx=True,  # Only set if not exists
                ex=self.timeout  # Expire after timeout
            )
            if acquired:
                return self
            await asyncio.sleep(0.1)  # Wait before retry
        
        raise RuntimeError(f"Could not acquire lock: {self.lock_key}")
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        # Only delete if we still own the lock
        current_value = await self.redis.get(self.lock_key)
        if current_value == self.lock_value:
            await self.redis.delete(self.lock_key)

class RedisDB:
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    def lock(self, lock_key: str, timeout: int = 60):
        """Get a distributed lock for the given key"""
        return RedisLock(self.redis, lock_key, timeout)
    
    async def create_user(self, user: User) -> bool:
        # Normalize username to lowercase for storage
        normalized_username = user.username.lower()
        user_key = f"user:{normalized_username}"
        
        user_data = user.model_dump()
        user_data['username'] = normalized_username  # Store normalized
        user_data['is_active'] = str(user_data['is_active'])
        
        # Handle None values for Redis
        if user_data.get('invite_code') is None:
            user_data['invite_code'] = ''
        if user_data.get('referred_by') is None:
            user_data['referred_by'] = ''
        if user_data.get('hashed_password') is None:
            user_data['hashed_password'] = ''
        if user_data.get('oauth_provider') is None:
            user_data['oauth_provider'] = ''
        if user_data.get('oauth_provider_id') is None:
            user_data['oauth_provider_id'] = ''
        if user_data.get('profile_picture') is None:
            user_data['profile_picture'] = ''
        if user_data.get('two_factor_secret') is None:
            user_data['two_factor_secret'] = ''
        if user_data.get('recovery_codes') is None:
            user_data['recovery_codes'] = ''
        if user_data.get('subscription_token') is None:
            user_data['subscription_token'] = ''
        if user_data.get('last_login') is None:
            user_data['last_login'] = ''
        if user_data.get('last_activity') is None:
            user_data['last_activity'] = ''
        if user_data.get('last_ip') is None:
            user_data['last_ip'] = ''
        user_data['two_factor_enabled'] = str(user_data.get('two_factor_enabled', False))
        user_data['invite_code_customized'] = str(user_data.get('invite_code_customized', False))
        
        await self.redis.hset(user_key, mapping=user_data)
        await self.redis.sadd("users", normalized_username)
        
        # If OAuth provider, index by provider_id for quick lookup
        if user.oauth_provider and user.oauth_provider_id:
            provider_key = f"oauth:{user.oauth_provider}:{user.oauth_provider_id}"
            await self.redis.set(provider_key, normalized_username)
        
        return True
    
    async def get_user(self, username: str) -> Optional[User]:
        # Normalize username for lookup
        normalized_username = username.lower()
        user_key = f"user:{normalized_username}"
        user_data = await self.redis.hgetall(user_key)
        if not user_data:
            return None
        user_data['is_active'] = user_data.get('is_active', 'True') == 'True'
        
        # Convert empty strings back to None for Optional fields
        if user_data.get('invite_code') == '':
            user_data['invite_code'] = None
        if user_data.get('referred_by') == '':
            user_data['referred_by'] = None
        if user_data.get('hashed_password') == '':
            user_data['hashed_password'] = None
        if user_data.get('oauth_provider') == '':
            user_data['oauth_provider'] = None
        if user_data.get('oauth_provider_id') == '':
            user_data['oauth_provider_id'] = None
        if user_data.get('profile_picture') == '':
            user_data['profile_picture'] = None
        if user_data.get('two_factor_secret') == '':
            user_data['two_factor_secret'] = None
        if user_data.get('recovery_codes') == '':
            user_data['recovery_codes'] = None
        if user_data.get('subscription_token') == '':
            user_data['subscription_token'] = None
        if user_data.get('last_login') == '':
            user_data['last_login'] = None
        if user_data.get('last_activity') == '':
            user_data['last_activity'] = None
        if user_data.get('last_ip') == '':
            user_data['last_ip'] = None
        user_data['two_factor_enabled'] = user_data.get('two_factor_enabled', 'False') == 'True'
        user_data['invite_code_customized'] = user_data.get('invite_code_customized', 'False') == 'True'
        
        return User(**user_data)
    
    async def get_user_by_oauth(self, provider: str, provider_id: str) -> Optional[User]:
        """Get user by OAuth provider and provider ID"""
        provider_key = f"oauth:{provider}:{provider_id}"
        username = await self.redis.get(provider_key)
        if not username:
            return None
        return await self.get_user(username)
    
    async def get_user_by_email(self, email: str) -> Optional[User]:
        """Get user by email address"""
        all_users = await self.redis.smembers("users")
        for username in all_users:
            user = await self.get_user(username)
            if user and user.email.lower() == email.lower():
                return user
        return None
    
    async def update_user(self, user: User) -> bool:
        """Update an existing user"""
        return await self.create_user(user)
    
    def extract_domain(self, hostname: str) -> str:
        """Extract base domain from hostname (handles subdomains)"""
        parts = hostname.lower().strip().split('.')
        # If it's an IP address, return as-is
        if all(part.isdigit() for part in parts):
            return hostname.lower().strip()
        # For domains, take last 2 parts (e.g., example.com from node1.example.com)
        if len(parts) >= 2:
            return '.'.join(parts[-2:])
        return hostname.lower().strip()
    
    async def check_duplicate_node(self, p2p_host: str, p2p_port: int, username: str) -> bool:
        """Check if ANY user (globally) already has a node with this P2P endpoint
        Prevents multiple nodes on the same physical server across all users (e.g., node.example.com:8333 claimed by anyone)"""
        # Extract base domain (ignore subdomains)
        p2p_base_domain = self.extract_domain(p2p_host)
        
        # Get ALL nodes globally (not just user's nodes)
        all_nodes = await self.get_all_nodes()
        
        for existing_node in all_nodes:
            # Extract base domain from existing node
            existing_p2p_base = self.extract_domain(existing_node.p2p_host)
            
            # Check for global base domain:port duplicates (one server = one node, first-come-first-served)
            # This prevents anyone from registering node.example.com:8333 if another user already claimed it
            if (existing_p2p_base == p2p_base_domain and existing_node.p2p_port == p2p_port):
                return True
        
        return False
    
    async def check_duplicate_node_excluding(self, p2p_host: str, p2p_port: int, username: str, exclude_node_id: str) -> bool:
        """Check if ANY user (globally) already has a node with this P2P endpoint, excluding a specific node ID (for updates)"""
        p2p_base_domain = self.extract_domain(p2p_host)
        
        all_nodes = await self.get_all_nodes()
        
        for existing_node in all_nodes:
            # Skip the node being updated
            if existing_node.id == exclude_node_id:
                continue
                
            existing_p2p_base = self.extract_domain(existing_node.p2p_host)
            
            if (existing_p2p_base == p2p_base_domain and existing_node.p2p_port == p2p_port):
                return True
        
        return False
    
    async def create_node(self, node: Node) -> bool:
        node_key = f"node:{node.id}"
        node_data = node.model_dump()
        node_data['p2p_port'] = str(node_data['p2p_port'])
        node_data['is_active'] = str(node_data['is_active'])
        node_data['flagged'] = str(node_data['flagged'])
        if node_data.get('flagged_reason') is None:
            node_data['flagged_reason'] = ''
        await self.redis.hset(node_key, mapping=node_data)
        await self.redis.sadd("nodes", node.id)
        await self.redis.sadd(f"operator_nodes:{node.operator_username}", node.id)
        return True
    
    async def update_node(self, node: Node) -> bool:
        """Update an existing node's information"""
        node_key = f"node:{node.id}"
        node_data = node.model_dump()
        node_data['p2p_port'] = str(node_data['p2p_port'])
        node_data['is_active'] = str(node_data['is_active'])
        node_data['flagged'] = str(node_data['flagged'])
        if node_data.get('flagged_reason') is None:
            node_data['flagged_reason'] = ''
        await self.redis.hset(node_key, mapping=node_data)
        return True
    
    async def get_node(self, node_id: str) -> Optional[Node]:
        node_key = f"node:{node_id}"
        node_data = await self.redis.hgetall(node_key)
        if not node_data:
            return None
        node_data['p2p_port'] = int(node_data['p2p_port'])
        node_data['is_active'] = node_data.get('is_active', 'True') == 'True'
        node_data['flagged'] = node_data.get('flagged', 'False') == 'True'
        if node_data.get('flagged_reason') == '':
            node_data['flagged_reason'] = None
        return Node(**node_data)
    
    async def get_all_nodes(self) -> List[Node]:
        node_ids = await self.redis.smembers("nodes")
        nodes = []
        for node_id in node_ids:
            node = await self.get_node(node_id)
            if node:
                nodes.append(node)
        return nodes
    
    async def get_operator_nodes(self, username: str) -> List[Node]:
        node_ids = await self.redis.smembers(f"operator_nodes:{username}")
        nodes = []
        for node_id in node_ids:
            node = await self.get_node(node_id)
            if node:
                nodes.append(node)
        return nodes
    
    async def flag_node(self, node_id: str, flagged: bool, reason: Optional[str] = None) -> bool:
        """Flag or unflag a node"""
        node_key = f"node:{node_id}"
        await self.redis.hset(node_key, 'flagged', str(flagged))
        await self.redis.hset(node_key, 'flagged_reason', reason if reason else '')
        return True
    
    async def update_node_status(self, status: NodeStatus) -> bool:
        status_key = f"node_status:{status.node_id}"
        status_data = status.model_dump()
        status_data = {k: (str(v) if v is not None else '') for k, v in status_data.items()}
        await self.redis.hset(status_key, mapping=status_data)
        return True
    
    async def get_node_status(self, node_id: str) -> Optional[NodeStatus]:
        status_key = f"node_status:{node_id}"
        status_data = await self.redis.hgetall(status_key)
        if not status_data:
            return None
        
        status_data['p2p_online'] = status_data.get('p2p_online', 'False') == 'True'
        status_data['is_synced'] = status_data.get('is_synced', 'False') == 'True'
        status_data['is_active'] = status_data.get('is_active', 'False') == 'True'
        
        nh = status_data.get('node_height', '')
        status_data['node_height'] = int(nh) if nh and nh != '' else None
        
        nwh = status_data.get('network_height', '')
        status_data['network_height'] = int(nwh) if nwh and nwh != '' else None
        
        return NodeStatus(**status_data)
    
    async def update_node_points(self, IGP: NodePoints) -> bool:
        points_key = f"node_points:{IGP.node_id}"
        points_data = IGP.model_dump()
        await self.redis.hset(points_key, mapping=points_data)
        return True
    
    async def get_node_points(self, node_id: str) -> Optional[NodePoints]:
        points_key = f"node_points:{node_id}"
        points_data = await self.redis.hgetall(points_key)
        if not points_data:
            return None
        
        # Check if required fields are present - return None if incomplete
        if 'node_id' not in points_data or 'operator_username' not in points_data:
            return None
        
        for key in ['total_points', 'uptime_percentage', 'uptime_bonus']:
            if key in points_data:
                points_data[key] = float(points_data[key])
        
        return NodePoints(**points_data)
    
    async def get_all_node_points(self) -> List[NodePoints]:
        node_ids = await self.redis.smembers("nodes")
        all_points = []
        for node_id in node_ids:
            IGP = await self.get_node_points(node_id)
            if IGP:
                all_points.append(IGP)
        return all_points
    
    async def set_pool_balance(self, pool: PoolBalance) -> bool:
        pool_data = pool.model_dump()
        await self.redis.hset("pool_balance", mapping=pool_data)
        return True
    
    async def get_pool_balance(self) -> Optional[PoolBalance]:
        pool_data = await self.redis.hgetall("pool_balance")
        if not pool_data:
            return None
        
        pool_data['total_pool'] = float(pool_data['total_pool'])
        pool_data['total_node_points'] = float(pool_data['total_node_points'])
        
        return PoolBalance(**pool_data)
    
    async def increment_uptime(self, node_id: str, check_type: str) -> bool:
        key = f"uptime:{node_id}:{check_type}"
        await self.redis.incr(key)
        return True
    
    async def increment_downtime(self, node_id: str, check_type: str) -> bool:
        key = f"downtime:{node_id}:{check_type}"
        await self.redis.incr(key)
        return True
    
    async def get_uptime_stats(self, node_id: str, check_type: str) -> tuple:
        uptime_key = f"uptime:{node_id}:{check_type}"
        downtime_key = f"downtime:{node_id}:{check_type}"
        
        uptime = await self.redis.get(uptime_key) or "0"
        downtime = await self.redis.get(downtime_key) or "0"
        
        return int(uptime), int(downtime)
    
    async def create_invite_code(self, invite: InviteCode) -> bool:
        invite_key = f"invite:{invite.code}"
        invite_data = invite.model_dump()
        invite_data['is_active'] = str(invite_data['is_active'])
        invite_data['uses'] = str(invite_data['uses'])
        if invite_data['max_uses'] is not None:
            invite_data['max_uses'] = str(invite_data['max_uses'])
        else:
            invite_data['max_uses'] = ''
        await self.redis.hset(invite_key, mapping=invite_data)
        await self.redis.set(f"user_invite:{invite.owner_username}", invite.code)
        return True
    
    async def get_invite_code(self, code: str) -> Optional[InviteCode]:
        invite_key = f"invite:{code}"
        invite_data = await self.redis.hgetall(invite_key)
        if not invite_data:
            return None
        invite_data['is_active'] = invite_data.get('is_active', 'True') == 'True'
        invite_data['uses'] = int(invite_data['uses'])
        if invite_data.get('max_uses') and invite_data['max_uses'] != '':
            invite_data['max_uses'] = int(invite_data['max_uses'])
        else:
            invite_data['max_uses'] = None
        return InviteCode(**invite_data)
    
    async def get_user_invite_code(self, username: str) -> Optional[str]:
        return await self.redis.get(f"user_invite:{username}")
    
    async def get_user_invite_codes(self, username: str) -> list[InviteCode]:
        """Get all invite codes owned by a user"""
        invite_codes = []
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(cursor, match="invite:*", count=100)
            for key in keys:
                invite_data = await self.redis.hgetall(key)
                if invite_data and invite_data.get('owner_username') == username:
                    invite_data['is_active'] = invite_data.get('is_active', 'True') == 'True'
                    invite_data['uses'] = int(invite_data.get('uses', 0))
                    if invite_data.get('max_uses') and invite_data['max_uses'] != '':
                        invite_data['max_uses'] = int(invite_data['max_uses'])
                    else:
                        invite_data['max_uses'] = None
                    invite_codes.append(InviteCode(**invite_data))
            if cursor == 0:
                break
        return invite_codes
    
    async def increment_invite_use(self, code: str) -> bool:
        invite_key = f"invite:{code}"
        await self.redis.hincrby(invite_key, "uses", 1)
        return True
    
    async def get_all_users(self) -> List[User]:
        """Get all registered users"""
        all_usernames = await self.redis.smembers("users")
        users = []
        for username in all_usernames:
            user = await self.get_user(username)
            if user:
                users.append(user)
        return users
    
    async def get_user_referrals(self, username: str) -> List[str]:
        all_users = await self.redis.smembers("users")
        referrals = []
        for user in all_users:
            user_data = await self.get_user(user)
            if user_data and user_data.referred_by == username:
                referrals.append(user)
        return referrals
    
    async def update_user_role(self, username: str, new_role: str) -> bool:
        """Update a user's role"""
        normalized_username = username.lower()
        user_key = f"user:{normalized_username}"
        
        # Check if user exists
        exists = await self.redis.exists(user_key)
        if not exists:
            return False
        
        # Update the role
        await self.redis.hset(user_key, "role", new_role)
        return True
    
    async def add_cycle_points(self, node_id: str, operator_username: str, total_points: float) -> bool:
        """Add IGP earned in current cycle to node's accumulated IGP"""
        points_key = f"node_points:{node_id}"
        
        # Increment accumulated IGP
        await self.redis.hincrbyfloat(points_key, "total_points", total_points)
        
        # Ensure operator_username and node_id are set
        await self.redis.hset(points_key, "operator_username", operator_username)
        await self.redis.hset(points_key, "node_id", node_id)
        
        return True
    
    async def reset_cycle_points(self, node_id: str) -> bool:
        """Reset node IGP for new payout cycle"""
        points_key = f"node_points:{node_id}"
        await self.redis.delete(points_key)
        return True
    
    async def get_payout_cycle_start(self) -> Optional[str]:
        """Get the start time of current payout cycle"""
        return await self.redis.get("payout_cycle_start")
    
    async def set_payout_cycle_start(self, timestamp: str) -> bool:
        """Set the start time of current payout cycle"""
        await self.redis.set("payout_cycle_start", timestamp)
        return True
    
    async def increment_historical_igp(self, amount: float) -> bool:
        """Increment the all-time historical IGP total"""
        await self.redis.incrbyfloat("historical:total_igp_earned", amount)
        return True
    
    async def increment_historical_itc(self, amount: float) -> bool:
        """Increment the all-time historical ITC total (airdrops + payouts)"""
        await self.redis.incrbyfloat("historical:total_itc_earned", amount)
        return True
    
    async def get_historical_stats(self) -> dict:
        """Get all-time historical statistics"""
        total_igp = await self.redis.get("historical:total_igp_earned")
        total_itc = await self.redis.get("historical:total_itc_earned")
        
        return {
            "total_igp_earned": float(total_igp) if total_igp else 0.0,
            "total_itc_earned": float(total_itc) if total_itc else 0.0
        }
    
    # Subscription Tier Methods
    async def create_subscription_tier(self, tier: SubscriptionTier) -> bool:
        """Create a new subscription tier"""
        tier_key = f"subscription_tier:{tier.id}"
        tier_data = tier.model_dump()
        tier_data['duration_days'] = str(tier_data['duration_days'])
        tier_data['price_usd'] = str(tier_data['price_usd'])
        tier_data['points_boost_percentage'] = str(tier_data['points_boost_percentage'])
        tier_data['daily_airdrop_amount'] = str(tier_data['daily_airdrop_amount'])
        tier_data['max_nodes'] = str(tier_data['max_nodes'])
        tier_data['is_active'] = str(tier_data['is_active'])
        if tier_data.get('benefits') is None:
            tier_data['benefits'] = ''
        await self.redis.hset(tier_key, mapping=tier_data)
        await self.redis.sadd("subscription_tiers", tier.id)
        return True
    
    async def get_subscription_tier(self, tier_id: str) -> Optional[SubscriptionTier]:
        """Get a subscription tier by ID"""
        tier_key = f"subscription_tier:{tier_id}"
        tier_data = await self.redis.hgetall(tier_key)
        if not tier_data:
            return None
        tier_data['duration_days'] = int(tier_data['duration_days'])
        tier_data['price_usd'] = float(tier_data['price_usd'])
        tier_data['points_boost_percentage'] = float(tier_data['points_boost_percentage'])
        tier_data['daily_airdrop_amount'] = float(tier_data['daily_airdrop_amount'])
        tier_data['max_nodes'] = int(tier_data.get('max_nodes', 5))  # Default to 5 for existing tiers
        tier_data['is_active'] = tier_data.get('is_active', 'True') == 'True'
        # Handle benefits field (may be empty string or None for old tiers)
        benefits = tier_data.get('benefits', '')
        tier_data['benefits'] = None if benefits == '' else benefits
        return SubscriptionTier(**tier_data)
    
    async def get_all_subscription_tiers(self) -> List[SubscriptionTier]:
        """Get all subscription tiers"""
        tier_ids = await self.redis.smembers("subscription_tiers")
        tiers = []
        for tier_id in tier_ids:
            tier = await self.get_subscription_tier(tier_id)
            if tier:
                tiers.append(tier)
        return tiers
    
    async def update_subscription_tier(self, tier: SubscriptionTier) -> bool:
        """Update an existing subscription tier"""
        return await self.create_subscription_tier(tier)
    
    async def delete_subscription_tier(self, tier_id: str) -> bool:
        """Delete a subscription tier"""
        tier_key = f"subscription_tier:{tier_id}"
        await self.redis.delete(tier_key)
        await self.redis.srem("subscription_tiers", tier_id)
        return True
    
    # Subscription Methods
    async def create_subscription(self, subscription: Subscription) -> bool:
        """Create a new subscription"""
        subscription_key = f"subscription:{subscription.username}"
        subscription_data = subscription.model_dump()
        
        # Convert booleans to strings for Redis compatibility
        subscription_data['is_active'] = str(subscription_data['is_active'])
        subscription_data['warning_7d_sent'] = str(subscription_data.get('warning_7d_sent', False))
        subscription_data['warning_3d_sent'] = str(subscription_data.get('warning_3d_sent', False))
        subscription_data['warning_1d_sent'] = str(subscription_data.get('warning_1d_sent', False))
        
        if subscription_data.get('invoice_id') is None:
            subscription_data['invoice_id'] = ''
        # Don't convert None wallet_address to empty string - preserve the value if it exists
        if subscription_data.get('wallet_address') is None:
            subscription_data.pop('wallet_address', None)  # Remove None values
        await self.redis.hset(subscription_key, mapping=subscription_data)
        await self.redis.sadd("subscriptions", subscription.username)
        return True
    
    async def get_subscription(self, username: str) -> Optional[Subscription]:
        """Get active subscription for a user"""
        subscription_key = f"subscription:{username}"
        subscription_data = await self.redis.hgetall(subscription_key)
        if not subscription_data:
            return None
        
        # Convert string booleans back to actual booleans
        is_active_val = subscription_data.get('is_active', 'False')
        subscription_data['is_active'] = is_active_val in ('True', '1', 'true')
        subscription_data['warning_7d_sent'] = subscription_data.get('warning_7d_sent', 'False') == 'True'
        subscription_data['warning_3d_sent'] = subscription_data.get('warning_3d_sent', 'False') == 'True'
        subscription_data['warning_1d_sent'] = subscription_data.get('warning_1d_sent', 'False') == 'True'
        
        # Handle empty invoice_id
        if subscription_data.get('invoice_id') == '':
            subscription_data['invoice_id'] = None
        
        # Handle empty wallet_address
        if subscription_data.get('wallet_address') == '':
            subscription_data['wallet_address'] = None
        
        # Provide missing required fields with defaults
        if 'id' not in subscription_data:
            subscription_data['id'] = f"{username}_{subscription_data.get('tier_id', 'unknown')}"
        
        if 'created_at' not in subscription_data:
            subscription_data['created_at'] = subscription_data.get('start_date', datetime.utcnow().isoformat())
        
        # Get tier_name from tier if missing
        if 'tier_name' not in subscription_data:
            tier_id = subscription_data.get('tier_id')
            if tier_id:
                tier = await self.get_subscription_tier(tier_id)
                subscription_data['tier_name'] = tier.name if tier else tier_id.capitalize()
            else:
                subscription_data['tier_name'] = 'Unknown'
        
        return Subscription(**subscription_data)
    
    async def get_all_subscriptions(self) -> List[Subscription]:
        """Get all subscriptions"""
        subscriptions = []
        all_usernames = await self.redis.smembers("subscriptions")
        for username in all_usernames:
            subscription = await self.get_subscription(username)
            if subscription:
                subscriptions.append(subscription)
        return subscriptions
    
    async def update_subscription(self, subscription: Subscription) -> bool:
        """Update an existing subscription"""
        return await self.create_subscription(subscription)
    
    async def deactivate_subscription(self, username: str) -> bool:
        """Deactivate a user's subscription"""
        subscription_key = f"subscription:{username}"
        await self.redis.hset(subscription_key, 'is_active', 'False')
        return True
    
    async def get_active_subscription(self, username: str) -> Optional[Subscription]:
        """Get active (non-expired) subscription for a user"""
        subscription = await self.get_subscription(username)
        if not subscription or not subscription.is_active:
            return None
        
        end_date = datetime.fromisoformat(subscription.end_date)
        if end_date < datetime.now():
            return None
        
        return subscription
    
    async def get_subscriptions_expiring_within(self, days: int) -> List[Subscription]:
        """Get all active subscriptions expiring within N days"""
        all_subscriptions = await self.get_all_subscriptions()
        expiring = []
        
        now = datetime.now()
        target_date = now + timedelta(days=days)
        
        for sub in all_subscriptions:
            if not sub.is_active:
                continue
            
            end_date = datetime.fromisoformat(sub.end_date)
            
            if now < end_date <= target_date:
                expiring.append(sub)
        
        return expiring
    
    async def get_expired_subscriptions(self) -> List[Subscription]:
        """Get all subscriptions that have passed their end_date OR are manually cancelled"""
        all_subscriptions = await self.get_all_subscriptions()
        expired = []
        
        now = datetime.now()
        
        for sub in all_subscriptions:
            end_date = datetime.fromisoformat(sub.end_date)
            
            # Include subscriptions that are either:
            # 1. Past end_date and still active (auto-expired)
            # 2. Already inactive (manually cancelled) - need to delete their managed nodes
            if end_date < now or not sub.is_active:
                expired.append(sub)
        
        return expired
    
    async def mark_subscription_notice(self, username: str, notice_type: str) -> bool:
        """Mark that a subscription notice has been sent (warning_7d, warning_3d, warning_1d)"""
        subscription = await self.get_subscription(username)
        if not subscription:
            return False
        
        subscription_key = f"subscription:{username}"
        field_name = f"{notice_type}_sent"
        await self.redis.hset(subscription_key, field_name, 'True')
        return True
    
    # Invoice Methods
    async def create_invoice(self, invoice: Invoice) -> bool:
        """Create a new invoice"""
        invoice_key = f"invoice:{invoice.id}"
        invoice_data = invoice.model_dump()
        invoice_data['amount_usd'] = str(invoice_data['amount_usd'])
        
        # Handle optional fields
        if invoice_data.get('nowpayments_invoice_id') is None:
            invoice_data['nowpayments_invoice_id'] = ''
        if invoice_data.get('nowpayments_payment_id') is None:
            invoice_data['nowpayments_payment_id'] = ''
        if invoice_data.get('nowpayments_invoice_url') is None:
            invoice_data['nowpayments_invoice_url'] = ''
        if invoice_data.get('pay_address') is None:
            invoice_data['pay_address'] = ''
        if invoice_data.get('pay_amount') is None:
            invoice_data['pay_amount'] = ''
        else:
            invoice_data['pay_amount'] = str(invoice_data['pay_amount'])
        if invoice_data.get('paid_at') is None:
            invoice_data['paid_at'] = ''
        if invoice_data.get('marked_paid_by') is None:
            invoice_data['marked_paid_by'] = ''
        
        await self.redis.hset(invoice_key, mapping=invoice_data)
        await self.redis.sadd("invoices", invoice.id)
        await self.redis.sadd(f"user_invoices:{invoice.username}", invoice.id)
        return True
    
    async def get_invoice(self, invoice_id: str) -> Optional[Invoice]:
        """Get an invoice by ID"""
        invoice_key = f"invoice:{invoice_id}"
        invoice_data = await self.redis.hgetall(invoice_key)
        if not invoice_data:
            return None
        
        invoice_data['amount_usd'] = float(invoice_data['amount_usd'])
        
        # Handle optional fields
        if invoice_data.get('nowpayments_invoice_id') == '':
            invoice_data['nowpayments_invoice_id'] = None
        if invoice_data.get('nowpayments_payment_id') == '':
            invoice_data['nowpayments_payment_id'] = None
        if invoice_data.get('nowpayments_invoice_url') == '':
            invoice_data['nowpayments_invoice_url'] = None
        if invoice_data.get('pay_address') == '':
            invoice_data['pay_address'] = None
        if invoice_data.get('pay_amount') == '' or invoice_data.get('pay_amount') is None:
            invoice_data['pay_amount'] = None
        else:
            invoice_data['pay_amount'] = float(invoice_data['pay_amount'])
        if invoice_data.get('paid_at') == '':
            invoice_data['paid_at'] = None
        if invoice_data.get('marked_paid_by') == '':
            invoice_data['marked_paid_by'] = None
        
        return Invoice(**invoice_data)
    
    async def get_user_invoices(self, username: str) -> List[Invoice]:
        """Get all invoices for a user"""
        invoice_ids = await self.redis.smembers(f"user_invoices:{username}")
        invoices = []
        for invoice_id in invoice_ids:
            invoice = await self.get_invoice(invoice_id)
            if invoice:
                invoices.append(invoice)
        return invoices
    
    async def get_all_invoices(self) -> List[Invoice]:
        """Get all invoices"""
        invoice_ids = await self.redis.smembers("invoices")
        invoices = []
        for invoice_id in invoice_ids:
            invoice = await self.get_invoice(invoice_id)
            if invoice:
                invoices.append(invoice)
        return invoices
    
    async def update_invoice(self, invoice: Invoice) -> bool:
        """Update an existing invoice"""
        return await self.create_invoice(invoice)
    
    async def update_invoice_payment_data(self, invoice: Invoice) -> bool:
        """Update invoice with NowPayments payment data"""
        invoice_key = f"invoice:{invoice.id}"
        update_data = {
            'nowpayments_invoice_id': invoice.nowpayments_invoice_id or '',
            'nowpayments_invoice_url': invoice.nowpayments_invoice_url or '',
            'pay_address': invoice.pay_address or '',
            'pay_amount': str(invoice.pay_amount) if invoice.pay_amount else '',
            'currency': invoice.currency  # Update currency in case of fallback
        }
        await self.redis.hset(invoice_key, mapping=update_data)
        return True
    
    async def mark_invoice_paid(self, invoice_id: str, admin_username: str) -> bool:
        """Mark an invoice as paid by admin"""
        invoice_key = f"invoice:{invoice_id}"
        await self.redis.hset(invoice_key, 'payment_status', 'paid')
        await self.redis.hset(invoice_key, 'paid_at', datetime.utcnow().isoformat())
        await self.redis.hset(invoice_key, 'marked_paid_by', admin_username)
        return True
    
    # Daily Airdrop Methods
    async def create_daily_airdrop(self, airdrop: DailyAirdrop) -> bool:
        """Record a daily airdrop claim"""
        airdrop_key = f"daily_airdrop:{airdrop.username}:{airdrop.claim_date}"
        airdrop_data = airdrop.model_dump()
        airdrop_data['amount'] = str(airdrop_data['amount'])
        await self.redis.hset(airdrop_key, mapping=airdrop_data)
        await self.redis.sadd(f"user_airdrops:{airdrop.username}", airdrop.claim_date)
        return True
    
    async def get_daily_airdrop(self, username: str, claim_date: str) -> Optional[DailyAirdrop]:
        """Check if user has claimed airdrop for a specific date"""
        airdrop_key = f"daily_airdrop:{username}:{claim_date}"
        airdrop_data = await self.redis.hgetall(airdrop_key)
        if not airdrop_data:
            return None
        airdrop_data['amount'] = float(airdrop_data['amount'])
        return DailyAirdrop(**airdrop_data)
    
    async def get_user_airdrops(self, username: str) -> List[DailyAirdrop]:
        """Get all airdrops claimed by a user"""
        claim_dates = await self.redis.smembers(f"user_airdrops:{username}")
        airdrops = []
        for claim_date in claim_dates:
            airdrop = await self.get_daily_airdrop(username, claim_date)
            if airdrop:
                airdrops.append(airdrop)
        return airdrops
    
    async def get_all_daily_airdrops(self) -> List[DailyAirdrop]:
        """Get all daily airdrops from all users"""
        airdrops = []
        pattern = "daily_airdrop:*"
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(cursor, match=pattern, count=100)
            for key in keys:
                airdrop_data = await self.redis.hgetall(key)
                if airdrop_data:
                    airdrop_data['amount'] = float(airdrop_data['amount'])
                    airdrops.append(DailyAirdrop(**airdrop_data))
            if cursor == 0:
                break
        return airdrops
    
    async def clear_all_daily_airdrops(self) -> bool:
        """Clear all daily airdrop claims (after payment distribution)"""
        pattern = "daily_airdrop:*"
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(cursor, match=pattern, count=100)
            if keys:
                await self.redis.delete(*keys)
            if cursor == 0:
                break
        
        user_airdrops_pattern = "user_airdrops:*"
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(cursor, match=user_airdrops_pattern, count=100)
            if keys:
                await self.redis.delete(*keys)
            if cursor == 0:
                break
        
        return True
    
    async def add_chat_message(self, username: str, message: str, role: str) -> str:
        """Add a chat message"""
        import time
        message_id = f"{int(time.time() * 1000)}"
        message_key = f"chat_message:{message_id}"
        
        subscription_tier = None
        if role == 'operator':
            user_data = await self.redis.hgetall(f"user:{username}")
            subscription_tier = user_data.get('subscription_tier', 'OPERATOR')
        
        message_data = {
            'id': message_id,
            'username': username,
            'message': message,
            'role': role,
            'subscription_tier': subscription_tier or '',
            'timestamp': str(time.time())
        }
        
        await self.redis.hset(message_key, mapping=message_data)
        await self.redis.zadd("chat_messages", {message_id: float(message_data['timestamp'])})
        
        return message_id
    
    async def get_chat_messages(self, limit: int = 50, before_timestamp: Optional[float] = None) -> list:
        """Get recent chat messages with optional pagination"""
        if before_timestamp:
            # Get messages before the specified timestamp
            message_ids = await self.redis.zrevrangebyscore(
                "chat_messages", 
                max=before_timestamp,
                min="-inf",
                start=0,
                num=limit
            )
        else:
            # Get most recent messages
            message_ids = await self.redis.zrevrange("chat_messages", 0, limit - 1)
        
        messages = []
        
        for message_id in message_ids:
            message_key = f"chat_message:{message_id}"
            message_data = await self.redis.hgetall(message_key)
            if message_data:
                message_data['timestamp'] = float(message_data['timestamp'])
                messages.append(message_data)
        
        return messages
    
    async def delete_chat_message(self, message_id: str) -> bool:
        """Delete a chat message"""
        message_key = f"chat_message:{message_id}"
        await self.redis.delete(message_key)
        await self.redis.zrem("chat_messages", message_id)
        return True
    
    async def silence_user(self, username: str, duration_minutes: int) -> bool:
        """Silence a user for a duration"""
        import time
        silence_key = f"silenced:{username}"
        expiry_time = time.time() + (duration_minutes * 60)
        await self.redis.setex(silence_key, duration_minutes * 60, str(expiry_time))
        return True
    
    async def unsilence_user(self, username: str) -> bool:
        """Remove silence from a user"""
        silence_key = f"silenced:{username}"
        await self.redis.delete(silence_key)
        return True
    
    async def is_user_silenced(self, username: str) -> bool:
        """Check if user is silenced"""
        silence_key = f"silenced:{username}"
        return await self.redis.exists(silence_key) > 0
    
    async def ban_user(self, username: str) -> bool:
        """Ban a user from chat permanently"""
        ban_key = f"chat_banned:{username}"
        await self.redis.set(ban_key, "1")
        return True
    
    async def unban_user(self, username: str) -> bool:
        """Unban a user from chat"""
        ban_key = f"chat_banned:{username}"
        await self.redis.delete(ban_key)
        return True
    
    async def is_user_banned(self, username: str) -> bool:
        """Check if user is banned from chat"""
        ban_key = f"chat_banned:{username}"
        return await self.redis.exists(ban_key) > 0
    
    # Public Subscription Purchase Methods
    async def create_public_subscription_purchase(self, purchase: PublicSubscriptionPurchase) -> bool:
        """Create a new public subscription purchase (before registration)"""
        purchase_key = f"public_sub_purchase:{purchase.token}"
        purchase_data = purchase.model_dump()
        
        # Convert non-string types to strings for Redis hset compatibility
        purchase_data['used'] = str(purchase_data['used'])
        purchase_data['duration_days'] = str(purchase_data['duration_days'])
        
        if purchase_data.get('used_by') is None:
            purchase_data['used_by'] = ''
        if purchase_data.get('used_at') is None:
            purchase_data['used_at'] = ''
        if purchase_data.get('payment_id') is None:
            purchase_data['payment_id'] = ''
        if purchase_data.get('order_id') is None:
            purchase_data['order_id'] = ''
        if purchase_data.get('email') is None:
            purchase_data['email'] = ''
        if purchase_data.get('wallet_address') is None:
            purchase_data['wallet_address'] = ''
        
        await self.redis.hset(purchase_key, mapping=purchase_data)
        await self.redis.sadd("public_subscription_purchases", purchase.token)
        
        # Index by invoice_id for webhook lookups
        await self.redis.set(f"public_sub_invoice:{purchase.invoice_id}", purchase.token)
        
        # Index by payment_id if available
        if purchase.payment_id:
            await self.redis.set(f"public_sub_payment:{purchase.payment_id}", purchase.token)
        
        # Index by order_id if available
        if purchase.order_id:
            await self.redis.set(f"public_sub_order:{purchase.order_id}", purchase.token)
        
        return True
    
    async def get_public_subscription_purchase(self, token: str) -> Optional[PublicSubscriptionPurchase]:
        """Get a public subscription purchase by token"""
        purchase_key = f"public_sub_purchase:{token}"
        purchase_data = await self.redis.hgetall(purchase_key)
        if not purchase_data:
            return None
        
        # Convert string types back to proper types
        purchase_data['used'] = purchase_data.get('used', 'False') == 'True'
        purchase_data['duration_days'] = int(purchase_data.get('duration_days', '0'))
        
        if purchase_data.get('used_by') == '':
            purchase_data['used_by'] = None
        if purchase_data.get('used_at') == '':
            purchase_data['used_at'] = None
        if purchase_data.get('payment_id') == '':
            purchase_data['payment_id'] = None
        if purchase_data.get('order_id') == '':
            purchase_data['order_id'] = None
        if purchase_data.get('email') == '':
            purchase_data['email'] = None
        if purchase_data.get('wallet_address') == '':
            purchase_data['wallet_address'] = None
        
        return PublicSubscriptionPurchase(**purchase_data)
    
    async def get_public_subscription_purchase_by_invoice(self, invoice_id: str) -> Optional[PublicSubscriptionPurchase]:
        """Get a public subscription purchase by invoice ID"""
        token = await self.redis.get(f"public_sub_invoice:{invoice_id}")
        if not token:
            return None
        return await self.get_public_subscription_purchase(token)
    
    async def get_public_subscription_purchase_by_payment(self, payment_id: str) -> Optional[PublicSubscriptionPurchase]:
        """Get a public subscription purchase by payment ID"""
        token = await self.redis.get(f"public_sub_payment:{payment_id}")
        if not token:
            return None
        return await self.get_public_subscription_purchase(token)
    
    async def get_public_subscription_purchase_by_order(self, order_id: str) -> Optional[PublicSubscriptionPurchase]:
        """Get a public subscription purchase by order ID"""
        token = await self.redis.get(f"public_sub_order:{order_id}")
        if not token:
            return None
        return await self.get_public_subscription_purchase(token)
    
    async def get_public_subscription_purchase_by_any_id(self, search_id: str) -> Optional[PublicSubscriptionPurchase]:
        """Get a public subscription purchase by any ID (invoice, payment, or order)"""
        # Try invoice ID first
        purchase = await self.get_public_subscription_purchase_by_invoice(search_id)
        if purchase:
            return purchase
        
        # Try payment ID
        purchase = await self.get_public_subscription_purchase_by_payment(search_id)
        if purchase:
            return purchase
        
        # Try order ID
        purchase = await self.get_public_subscription_purchase_by_order(search_id)
        if purchase:
            return purchase
        
        return None
    
    async def mark_public_subscription_used(self, token: str, username: str) -> bool:
        """Mark a public subscription purchase as used"""
        purchase_key = f"public_sub_purchase:{token}"
        await self.redis.hset(purchase_key, 'used', 'True')
        await self.redis.hset(purchase_key, 'used_by', username)
        await self.redis.hset(purchase_key, 'used_at', datetime.utcnow().isoformat())
        return True
    
    async def update_public_subscription_purchase(self, purchase: PublicSubscriptionPurchase) -> bool:
        """Update an existing public subscription purchase"""
        return await self.create_public_subscription_purchase(purchase)
    
    # Testimonial Management Methods
    async def create_testimonial(self, testimonial: 'Testimonial') -> bool:
        """Create a new testimonial"""
        testimonial_key = f"testimonial:{testimonial.id}"
        data = testimonial.model_dump()
        # Convert booleans and ints to strings for Redis
        data['is_active'] = str(data['is_active'])
        data['order'] = str(data['order'])
        if data.get('profile_photo') is None:
            data['profile_photo'] = ''
        await self.redis.hset(testimonial_key, mapping=data)
        await self.redis.sadd("testimonials", testimonial.id)
        return True
    
    async def get_testimonial(self, testimonial_id: str) -> Optional['Testimonial']:
        """Get a testimonial by ID"""
        from models import Testimonial
        testimonial_key = f"testimonial:{testimonial_id}"
        data = await self.redis.hgetall(testimonial_key)
        if data:
            # Convert strings back to proper types
            data['is_active'] = data.get('is_active', 'True') == 'True'
            data['order'] = int(data.get('order', 0))
            if data.get('profile_photo') == '':
                data['profile_photo'] = None
            return Testimonial(**data)
        return None
    
    async def get_all_testimonials(self) -> List['Testimonial']:
        """Get all testimonials sorted by order"""
        from models import Testimonial
        testimonial_ids = await self.redis.smembers("testimonials")
        testimonials = []
        for tid in testimonial_ids:
            testimonial = await self.get_testimonial(tid)
            if testimonial:
                testimonials.append(testimonial)
        # Sort by order field (lower numbers first)
        testimonials.sort(key=lambda t: t.order)
        return testimonials
    
    async def update_testimonial(self, testimonial: 'Testimonial') -> bool:
        """Update an existing testimonial"""
        testimonial_key = f"testimonial:{testimonial.id}"
        # Check if it exists
        exists = await self.redis.exists(testimonial_key)
        if not exists:
            return False
        data = testimonial.model_dump()
        # Convert booleans and ints to strings for Redis
        data['is_active'] = str(data['is_active'])
        data['order'] = str(data['order'])
        if data.get('profile_photo') is None:
            data['profile_photo'] = ''
        await self.redis.hset(testimonial_key, mapping=data)
        return True
    
    async def delete_testimonial(self, testimonial_id: str) -> bool:
        """Delete a testimonial"""
        testimonial_key = f"testimonial:{testimonial_id}"
        await self.redis.delete(testimonial_key)
        await self.redis.srem("testimonials", testimonial_id)
        return True
    
    # Blog Post Management Methods
    async def create_blog_post(self, blog_post: 'BlogPost') -> bool:
        """Create a new blog post"""
        blog_key = f"blog_post:{blog_post.id}"
        data = blog_post.model_dump()
        # Convert booleans and ints to strings for Redis
        data['is_published'] = str(data['is_published'])
        data['featured'] = str(data['featured'])
        data['likes_count'] = str(data['likes_count'])
        data['views_count'] = str(data['views_count'])
        if data.get('subtitle') is None:
            data['subtitle'] = ''
        await self.redis.hset(blog_key, mapping=data)
        await self.redis.sadd("blog_posts", blog_post.id)
        # Index by slug for easy lookup
        await self.redis.set(f"blog_slug:{blog_post.slug}", blog_post.id)
        return True
    
    async def get_blog_post(self, post_id: str) -> Optional['BlogPost']:
        """Get a blog post by ID"""
        from models import BlogPost
        blog_key = f"blog_post:{post_id}"
        data = await self.redis.hgetall(blog_key)
        if data:
            # Convert strings back to proper types
            data['is_published'] = data.get('is_published', 'True') == 'True'
            data['featured'] = data.get('featured', 'False') == 'True'
            data['likes_count'] = int(data.get('likes_count', 0))
            data['views_count'] = int(data.get('views_count', 0))
            if data.get('subtitle') == '':
                data['subtitle'] = None
            return BlogPost(**data)
        return None
    
    async def get_blog_post_by_slug(self, slug: str) -> Optional['BlogPost']:
        """Get a blog post by slug"""
        post_id = await self.redis.get(f"blog_slug:{slug}")
        if post_id:
            return await self.get_blog_post(post_id)
        return None
    
    async def get_all_blog_posts(self, published_only: bool = False) -> List['BlogPost']:
        """Get all blog posts sorted by created_at descending"""
        from models import BlogPost
        post_ids = await self.redis.smembers("blog_posts")
        posts = []
        for pid in post_ids:
            post = await self.get_blog_post(pid)
            if post:
                if published_only and not post.is_published:
                    continue
                posts.append(post)
        # Sort by created_at descending (newest first)
        posts.sort(key=lambda p: p.created_at, reverse=True)
        return posts
    
    async def update_blog_post(self, blog_post: 'BlogPost') -> bool:
        """Update an existing blog post"""
        blog_key = f"blog_post:{blog_post.id}"
        # Check if it exists
        exists = await self.redis.exists(blog_key)
        if not exists:
            return False
        
        # Get old slug to update index if slug changed
        old_data = await self.redis.hgetall(blog_key)
        old_slug = old_data.get('slug') if old_data else None
        
        data = blog_post.model_dump()
        # Convert booleans and ints to strings for Redis
        data['is_published'] = str(data['is_published'])
        data['featured'] = str(data['featured'])
        data['likes_count'] = str(data['likes_count'])
        data['views_count'] = str(data['views_count'])
        if data.get('subtitle') is None:
            data['subtitle'] = ''
        await self.redis.hset(blog_key, mapping=data)
        
        # Update slug index if slug changed
        if old_slug and old_slug != blog_post.slug:
            await self.redis.delete(f"blog_slug:{old_slug}")
            await self.redis.set(f"blog_slug:{blog_post.slug}", blog_post.id)
        
        return True
    
    async def delete_blog_post(self, post_id: str) -> bool:
        """Delete a blog post"""
        # Get post to find slug for index cleanup
        post = await self.get_blog_post(post_id)
        if post:
            await self.redis.delete(f"blog_slug:{post.slug}")
        
        blog_key = f"blog_post:{post_id}"
        await self.redis.delete(blog_key)
        await self.redis.srem("blog_posts", post_id)
        return True
    
    async def increment_blog_views(self, post_id: str) -> int:
        """Increment view count for a blog post and return new count"""
        blog_key = f"blog_post:{post_id}"
        new_count = await self.redis.hincrby(blog_key, "views_count", 1)
        return new_count
    
    async def increment_blog_likes(self, post_id: str) -> int:
        """Increment like count for a blog post and return new count"""
        blog_key = f"blog_post:{post_id}"
        new_count = await self.redis.hincrby(blog_key, "likes_count", 1)
        return new_count
    
    async def get_points_config(self) -> dict:
        """Get IGP configuration from Redis or return defaults"""
        config = await self.redis.hgetall("IGP:config")
        if not config:
            return {
                "points_per_hour": 100.0,
                "uptime_bonus_enabled": True,
                "referral_bonus_percentage": 10.0
            }
        return {
            "points_per_hour": float(config.get("points_per_hour", 100.0)),
            "uptime_bonus_enabled": config.get("uptime_bonus_enabled", "true") == "true",
            "referral_bonus_percentage": float(config.get("referral_bonus_percentage", 10.0))
        }
    
    async def set_maintenance_mode(self, enabled: bool, message: str = None, estimated_end: str = None) -> bool:
        """Set maintenance mode status"""
        # Calculate actual end time if estimated_end is a number (minutes)
        calculated_end = ""
        if estimated_end:
            try:
                # Try to parse as a number (minutes from now)
                minutes = float(estimated_end)
                # Calculate end time: now + minutes
                end_time = datetime.utcnow() + timedelta(minutes=minutes)
                calculated_end = end_time.isoformat()
            except (ValueError, TypeError):
                # If it's not a number, assume it's already an ISO timestamp
                calculated_end = estimated_end
        
        maintenance_data = {
            "enabled": str(enabled).lower(),
            "message": message or "The platform is currently undergoing maintenance. We'll be back soon!",
            "estimated_end": calculated_end,
            "started_at": datetime.utcnow().isoformat()
        }
        await self.redis.hset("system:maintenance", mapping=maintenance_data)
        return True
    
    async def get_maintenance_mode(self) -> dict:
        """Get maintenance mode status"""
        data = await self.redis.hgetall("system:maintenance")
        if not data:
            return {"enabled": False, "message": "", "estimated_end": "", "started_at": ""}
        
        return {
            "enabled": data.get("enabled", "false") == "true",
            "message": data.get("message", ""),
            "estimated_end": data.get("estimated_end", ""),
            "started_at": data.get("started_at", "")
        }
    
    async def disable_maintenance_mode(self) -> bool:
        """Disable maintenance mode"""
        await self.redis.hset("system:maintenance", "enabled", "false")
        return True
    
    # Payout History Management
    async def create_payout_history(self, payout: PayoutHistory) -> bool:
        """Create a payout history record"""
        payout_key = f"payout_history:{payout.id}"
        payout_data = payout.model_dump()
        
        await self.redis.hset(payout_key, mapping=payout_data)
        # Add to user's payout history index
        await self.redis.zadd(
            f"user_payouts:{payout.operator_username}",
            {payout.id: datetime.fromisoformat(payout.created_at).timestamp()}
        )
        # Add to global payout history index
        await self.redis.zadd(
            "global_payouts",
            {payout.id: datetime.fromisoformat(payout.created_at).timestamp()}
        )
        return True
    
    async def get_user_payout_history(self, username: str, limit: int = 50) -> List[PayoutHistory]:
        """Get payout history for a specific user, sorted by date (newest first)"""
        # Get payout IDs from sorted set (newest first)
        payout_ids = await self.redis.zrevrange(f"user_payouts:{username}", 0, limit - 1)
        
        payouts = []
        for payout_id in payout_ids:
            payout_key = f"payout_history:{payout_id}"
            payout_data = await self.redis.hgetall(payout_key)
            if payout_data:
                payout_data['nodes_count'] = int(payout_data.get('nodes_count', 0))
                payout_data['amount'] = float(payout_data.get('amount', 0))
                payouts.append(PayoutHistory(**payout_data))
        
        return payouts
    
    async def get_all_payout_history(self, limit: int = 100) -> List[PayoutHistory]:
        """Get all payout history across all users, sorted by date (newest first)"""
        payout_ids = await self.redis.zrevrange("global_payouts", 0, limit - 1)
        
        payouts = []
        for payout_id in payout_ids:
            payout_key = f"payout_history:{payout_id}"
            payout_data = await self.redis.hgetall(payout_key)
            if payout_data:
                payout_data['nodes_count'] = int(payout_data.get('nodes_count', 0))
                payout_data['amount'] = float(payout_data.get('amount', 0))
                payouts.append(PayoutHistory(**payout_data))
        
        return payouts
    
    async def create_support_ticket(self, ticket: SupportTicket) -> bool:
        """Create a new support ticket"""
        ticket_key = f"support_ticket:{ticket.id}"
        ticket_data = ticket.model_dump()
        
        # Convert lists to JSON strings
        ticket_data['replies'] = json.dumps(ticket_data.get('replies', []))
        if ticket_data.get('user_username') is None:
            ticket_data['user_username'] = ''
        
        await self.redis.hset(ticket_key, mapping=ticket_data)
        # Add to tickets index sorted by created_at
        await self.redis.zadd(
            "support_tickets",
            {ticket.id: datetime.fromisoformat(ticket.created_at).timestamp()}
        )
        # Add to status-specific index
        await self.redis.sadd(f"support_tickets:status:{ticket.status}", ticket.id)
        return True
    
    async def get_support_ticket(self, ticket_id: str) -> Optional[SupportTicket]:
        """Get a support ticket by ID"""
        ticket_key = f"support_ticket:{ticket_id}"
        ticket_data = await self.redis.hgetall(ticket_key)
        
        if not ticket_data:
            return None
        
        # Parse JSON fields
        ticket_data['replies'] = json.loads(ticket_data.get('replies', '[]'))
        if ticket_data.get('user_username') == '':
            ticket_data['user_username'] = None
        
        return SupportTicket(**ticket_data)
    
    async def get_all_support_tickets(self, status_filter: Optional[str] = None) -> List[SupportTicket]:
        """Get all support tickets, optionally filtered by status"""
        if status_filter:
            ticket_ids = await self.redis.smembers(f"support_tickets:status:{status_filter}")
        else:
            # Get all ticket IDs sorted by created_at (newest first)
            ticket_ids = await self.redis.zrevrange("support_tickets", 0, -1)
        
        tickets = []
        for ticket_id in ticket_ids:
            ticket = await self.get_support_ticket(ticket_id)
            if ticket:
                tickets.append(ticket)
        
        # Sort by updated_at (newest first)
        tickets.sort(key=lambda t: t.updated_at, reverse=True)
        return tickets
    
    async def update_support_ticket(self, ticket: SupportTicket) -> bool:
        """Update an existing support ticket"""
        ticket_key = f"support_ticket:{ticket.id}"
        
        # Get old ticket to update status index
        old_ticket = await self.get_support_ticket(ticket.id)
        if old_ticket and old_ticket.status != ticket.status:
            # Remove from old status index
            await self.redis.srem(f"support_tickets:status:{old_ticket.status}", ticket.id)
            # Add to new status index
            await self.redis.sadd(f"support_tickets:status:{ticket.status}", ticket.id)
        
        ticket_data = ticket.model_dump()
        ticket_data['replies'] = json.dumps(ticket_data.get('replies', []))
        if ticket_data.get('user_username') is None:
            ticket_data['user_username'] = ''
        
        await self.redis.hset(ticket_key, mapping=ticket_data)
        return True
    
    # Managed Node Settings Methods
    async def get_managed_node_settings(self) -> dict:
        """Get global managed node configuration settings"""
        settings = await self.redis.hgetall("managed_node_settings")
        if not settings:
            # Return defaults
            return {
                "custom_image_id": "",
                "default_product_id": "V91",
                "default_region": "EU",
                "digitalocean_product_id": "s-1vcpu-2gb"  # Default: 2GB RAM, 50GB disk
            }
        return settings
    
    async def update_managed_node_settings(self, settings: dict) -> bool:
        """Update managed node configuration settings"""
        await self.redis.hset("managed_node_settings", mapping=settings)
        return True
    
    async def create_managed_node(self, managed_node: ManagedNode) -> bool:
        """Create a new managed node record"""
        node_key = f"managed_node:{managed_node.id}"
        
        node_data = managed_node.model_dump()
        node_data['warning_7d_sent'] = str(node_data.get('warning_7d_sent', False))
        node_data['warning_3d_sent'] = str(node_data.get('warning_3d_sent', False))
        node_data['warning_1d_sent'] = str(node_data.get('warning_1d_sent', False))
        if node_data.get('ip_address') is None:
            node_data['ip_address'] = ''
        if node_data.get('node_id') is None:
            node_data['node_id'] = ''
        if node_data.get('deleted_at') is None:
            node_data['deleted_at'] = ''
        if node_data.get('wallet_address') is None:
            node_data['wallet_address'] = ''
        if node_data.get('blocks') is None:
            node_data['blocks'] = ''
        if node_data.get('peers') is None:
            node_data['peers'] = ''
        if node_data.get('last_heartbeat') is None:
            node_data['last_heartbeat'] = ''
        
        await self.redis.hset(node_key, mapping=node_data)
        await self.redis.sadd("managed_nodes", managed_node.id)
        await self.redis.sadd(f"user_managed_nodes:{managed_node.username}", managed_node.id)
        await self.redis.set(f"managed_node:instance:{managed_node.instance_id}", managed_node.id)
        
        return True
    
    async def get_managed_node(self, managed_node_id: str) -> Optional[ManagedNode]:
        """Get a managed node by ID"""
        node_key = f"managed_node:{managed_node_id}"
        node_data = await self.redis.hgetall(node_key)
        
        if not node_data:
            return None
        
        node_data['warning_7d_sent'] = node_data.get('warning_7d_sent', 'False') == 'True'
        node_data['warning_3d_sent'] = node_data.get('warning_3d_sent', 'False') == 'True'
        node_data['warning_1d_sent'] = node_data.get('warning_1d_sent', 'False') == 'True'
        if node_data.get('ip_address') == '':
            node_data['ip_address'] = None
        if node_data.get('node_id') == '':
            node_data['node_id'] = None
        if node_data.get('deleted_at') == '':
            node_data['deleted_at'] = None
        if node_data.get('wallet_address') == '':
            node_data['wallet_address'] = None
        if node_data.get('blocks') == '':
            node_data['blocks'] = None
        if node_data.get('peers') == '':
            node_data['peers'] = None
        if node_data.get('last_heartbeat') == '':
            node_data['last_heartbeat'] = None
        # Backward compatibility: default to contabo for existing nodes without provider field
        if 'provider' not in node_data or not node_data.get('provider'):
            node_data['provider'] = 'contabo'
        
        return ManagedNode(**node_data)
    
    async def get_managed_node_by_instance(self, instance_id: str) -> Optional[ManagedNode]:
        """Get a managed node by Contabo instance ID"""
        managed_node_id = await self.redis.get(f"managed_node:instance:{instance_id}")
        if not managed_node_id:
            return None
        return await self.get_managed_node(managed_node_id)
    
    async def get_user_managed_nodes(self, username: str) -> List[ManagedNode]:
        """Get all managed nodes for a user"""
        node_ids = await self.redis.smembers(f"user_managed_nodes:{username}")
        nodes = []
        for node_id in node_ids:
            node = await self.get_managed_node(node_id)
            if node and node.status != "deleted":
                nodes.append(node)
        return nodes
    
    async def get_all_managed_nodes(self) -> List[ManagedNode]:
        """Get all managed nodes across all users"""
        node_ids = await self.redis.smembers("managed_nodes")
        nodes = []
        for node_id in node_ids:
            node = await self.get_managed_node(node_id)
            if node:
                nodes.append(node)
        return nodes
    
    async def update_managed_node(self, managed_node: ManagedNode) -> bool:
        """Update an existing managed node"""
        return await self.create_managed_node(managed_node)
    
    async def get_managed_nodes_expiring_soon(self, days: int) -> List[ManagedNode]:
        """Get managed nodes expiring within specified days"""
        all_nodes = await self.get_all_managed_nodes()
        expiring_nodes = []
        
        target_date = datetime.now() + timedelta(days=days)
        
        for node in all_nodes:
            if node.status == "deleted":
                continue
            
            expires_at = datetime.fromisoformat(node.expires_at)
            if expires_at <= target_date:
                expiring_nodes.append(node)
        
        return expiring_nodes
    
    async def delete_managed_node(self, managed_node_id: str) -> bool:
        """Soft delete a managed node (mark as deleted but keep record)"""
        node = await self.get_managed_node(managed_node_id)
        if not node:
            return False
        
        node.status = "deleted"
        node.deleted_at = datetime.now().isoformat()
        await self.update_managed_node(node)
        return True
