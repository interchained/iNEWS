from fastapi import APIRouter, Depends, Request
from auth import require_role
from database import RedisDB
from datetime import datetime, timedelta
from config import settings

router = APIRouter()

@router.get("/dashboard")
async def get_dashboard_stats(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    # For display purposes, show all nodes to admins/moderators
    if current_user["role"] == "operator":
        nodes = await db.get_operator_nodes(current_user["username"])
    else:
        nodes = await db.get_all_nodes()
    
    node_stats = []
    total_points = 0
    user_total_points = 0
    
    for node in nodes:
        status = await db.get_node_status(node.id)
        IGP = await db.get_node_points(node.id)
        
        # Get uptime heartbeat for sparklines
        heartbeat_raw = await db.redis.lrange(f"uptime_heartbeat:{node.id}", 0, -1)
        
        heartbeat = []
        for item in reversed(heartbeat_raw):
            parts = item.split(':')
            if len(parts) >= 2:
                heartbeat.append({
                    "value": float(parts[0]),
                    "timestamp": ':'.join(parts[1:])
                })
        
        # Get operator subscription tier and email (for admin view)
        operator_tier = None
        operator_email = None
        if current_user["role"] in ["moderator", "super_admin"]:
            # Get email directly from Redis to avoid Pydantic validation issues
            user_data = await db.redis.hgetall(f"user:{node.operator_username}")
            if user_data:
                operator_email = user_data.get('email', '')
            
            subscription = await db.get_subscription(node.operator_username)
            if subscription and subscription.is_active:
                end_date = datetime.fromisoformat(subscription.end_date)
                if end_date >= datetime.utcnow():
                    tier = await db.get_subscription_tier(subscription.tier_id)
                    if tier:
                        operator_tier = tier.name
        
        if IGP:
            # EXCLUDE FLAGGED NODES from total points calculations
            if not node.flagged:
                total_points += IGP.total_points
            # Track user's own IGP (for pending reward calculation) - EXCLUDE FLAGGED NODES
            if node.operator_username == current_user["username"] and not node.flagged:
                user_total_points += IGP.total_points
        
        node_stats.append({
            "node": node,
            "status": status,
            "IGP": IGP,
            "uptime_heartbeat": {"p2p": heartbeat},  # Frontend expects nested object
            "operator_tier": operator_tier,
            "operator_email": operator_email
        })
    
    pool = await db.get_pool_balance()
    
    # Get payout cycle info
    cycle_start_str = await db.get_payout_cycle_start()
    payout_cycle_info = None
    if cycle_start_str:
        cycle_start = datetime.fromisoformat(cycle_start_str)
        cycle_end = cycle_start + timedelta(hours=settings.PAYOUT_CYCLE_HOURS)
        now = datetime.utcnow()
        time_remaining = cycle_end - now
        hours_remaining = time_remaining.total_seconds() / 3600
        
        payout_cycle_info = {
            "cycle_start": cycle_start.isoformat(),
            "cycle_end": cycle_end.isoformat(),
            "hours_remaining": round(hours_remaining, 2)
        }
    
    # Calculate user's personal pending reward with dynamic total_node_points
    user_pending_reward = 0
    if pool and pool.total_pool > 0:
        # Recalculate current total_node_points to ensure accuracy
        all_points = await db.get_all_node_points()
        all_nodes = await db.get_all_nodes()
        flagged_node_ids = {node.id for node in all_nodes if node.flagged}
        current_total_node_points = sum(
            p.total_points for p in all_points 
            if p.node_id not in flagged_node_ids
        )
        
        if current_total_node_points > 0:
            user_pending_reward = (pool.total_pool / current_total_node_points) * user_total_points
    
    return {
        "nodes": node_stats,
        "total_points": user_total_points,
        "pool_balance": pool,
        "pending_reward": user_pending_reward,
        "payout_cycle": payout_cycle_info
    }

@router.get("/public/stats")
async def get_public_stats(request: Request):
    """Public endpoint for landing page - no authentication required"""
    db = RedisDB(request.app.state.redis)
    
    all_nodes = await db.get_all_nodes()
    
    total_nodes = len(all_nodes)
    active_nodes = 0
    total_operators = set()
    total_points = 0
    
    for node in all_nodes:
        status = await db.get_node_status(node.id)
        if status and status.p2p_online:
            active_nodes += 1
        
        total_operators.add(node.operator_username)
        
        IGP = await db.get_node_points(node.id)
        if IGP and not node.flagged:
            total_points += IGP.total_points
    
    pool = await db.get_pool_balance()
    
    return {
        "pool_balance": pool.total_pool if pool else 0,
        "total_nodes": total_nodes,
        "active_nodes": active_nodes,
        "total_operators": len(total_operators),
        "network_points": total_points
    }

@router.get("/public/historical-stats")
async def get_historical_stats(request: Request):
    """Public endpoint for historical all-time statistics - no authentication required"""
    db = RedisDB(request.app.state.redis)
    
    historical_stats = await db.get_historical_stats()
    
    # Get current IGP from all nodes (not yet added to historical)
    all_points = await db.get_all_node_points()
    current_igp = sum(p.total_points for p in all_points)
    
    # Total IGP = Historical (past cycles) + Current (this cycle)
    total_igp_earned = historical_stats["total_igp_earned"] + current_igp
    
    return {
        "total_igp_earned": total_igp_earned,
        "total_itc_earned": historical_stats["total_itc_earned"]
    }

@router.get("/public/nodes")
async def get_public_nodes(request: Request):
    """Public endpoint for network visualization - returns all nodes with status"""
    db = RedisDB(request.app.state.redis)
    
    all_nodes = await db.get_all_nodes()
    
    nodes_data = []
    for node in all_nodes:
        status = await db.get_node_status(node.id)
        
        # Determine node state
        is_active = False
        if status:
            is_active = status.p2p_online
        
        nodes_data.append({
            "id": node.id,
            "name": node.node_name,
            "flagged": node.flagged,
            "active": is_active,
            "p2p_online": status.p2p_online if status else False,
        })
    
    return {"nodes": nodes_data}

@router.get("/public/server-time")
async def get_server_time():
    """Public endpoint for server time"""
    return {"server_time": datetime.utcnow().isoformat()}

@router.get("/public/heartbeat")
async def get_network_heartbeat(request: Request):
    """Public endpoint for network heartbeat visualization - shows recent network health"""
    db = RedisDB(request.app.state.redis)
    
    all_nodes = await db.get_all_nodes()
    
    # TIMESPAN CONFIGURATION: Change these values to adjust the heartbeat window
    MINUTES = 60  # How many minutes of data to show (1 hour for production)
    DATA_POINTS = MINUTES * 2  # 2 data points per minute (30-second intervals)
    
    # Aggregate heartbeat data from all nodes
    aggregated_heartbeat = []
    
    if all_nodes:
        # Collect recent heartbeat data from ALL nodes (historical data regardless of current status)
        all_heartbeats = []
        
        for node in all_nodes:
            # Get last N data points based on configuration - HISTORICAL DATA
            heartbeat_raw = await db.redis.lrange(f"uptime_heartbeat:{node.id}", -DATA_POINTS, -1)
            
            for item in heartbeat_raw:
                parts = item.split(':')
                if len(parts) >= 2:
                    all_heartbeats.append({
                        "value": float(parts[0]),
                        "timestamp": ':'.join(parts[1:])
                    })
        
        # Group by timestamp and average the values
        timestamp_groups = {}
        for beat in all_heartbeats:
            ts = beat["timestamp"]
            if ts not in timestamp_groups:
                timestamp_groups[ts] = []
            timestamp_groups[ts].append(beat["value"])
        
        # Transform real data into visually dramatic heartbeat showing network activity
        sorted_timestamps = sorted(timestamp_groups.keys())[-DATA_POINTS:]
        
        # V4 - PERFECT ECG like screenshot - Tall slender spikes with burps & gurgles!
        # Uses REAL network data with dramatic vertical spikes
        import random
        from datetime import datetime, timedelta
        
        ecg_data = []
        for idx, ts in enumerate(sorted_timestamps):
            # RAW DATA: actual network health from real nodes
            avg_uptime = sum(timestamp_groups[ts]) / len(timestamp_groups[ts])
            
            # Consistent jitter per timestamp
            random.seed(hash(ts) % 1000000)
            jitter = random.uniform(-0.015, 0.015)
            
            # Low flat baseline for maximum spike contrast
            baseline = 0.22 + (avg_uptime * 0.03) + (jitter * 0.3)
            
            # Heartbeat cycle every 4 data points (2 minutes)
            cycle_position = idx % 4
            
            # Vary spike heights each cycle
            cycle_number = idx // 4
            random.seed(cycle_number)
            spike_variation = random.uniform(0.95, 1.08)
            
            if cycle_position == 0:  # P wave - small pre-spike bump
                p_height = 0.05 + (0.03 * avg_uptime) + (jitter * 0.5)
                ecg_data.append({
                    "value": min(0.98, max(0.20, baseline + p_height)),
                    "timestamp": ts
                })
            elif cycle_position == 1:  # QRS - THE TALL SLENDER SPIKE!
                # Q dip - sharp down
                ecg_data.append({
                    "value": max(0.20, baseline - 0.03),
                    "timestamp": ts
                })
                # R WAVE - MASSIVE VERTICAL SPIKE! (like screenshot)
                # Taller spikes: 0.65-1.00 range
                spike_height = (0.68 + (avg_uptime * 0.28)) * spike_variation
                ecg_data.append({
                    "value": min(0.98, baseline + spike_height),
                    "timestamp": ts
                })
                # S dip - sharp down
                ecg_data.append({
                    "value": max(0.20, baseline - 0.04),
                    "timestamp": ts
                })
            elif cycle_position == 2:  # T wave + gurgle activity
                # T wave
                t_height = 0.08 + (0.06 * avg_uptime) + (jitter * 0.6)
                ecg_data.append({
                    "value": min(0.98, max(0.20, baseline + t_height)),
                    "timestamp": ts
                })
                # Extra "gurgle" - small random bump after T wave
                gurgle = random.uniform(0.02, 0.05) if random.random() > 0.5 else 0
                ecg_data.append({
                    "value": min(0.98, max(0.20, baseline + gurgle + (jitter * 0.3))),
                    "timestamp": ts
                })
            else:  # Baseline with "burp" activity
                # Random small burps between beats (organic noise)
                burp = random.uniform(-0.01, 0.04) if random.random() > 0.6 else 0
                ecg_data.append({
                    "value": min(0.98, max(0.20, baseline + burp + (jitter * 0.4))),
                    "timestamp": ts
                })
        
        aggregated_heartbeat = ecg_data
    
    # If no active nodes, generate flatline data (like a heart monitor showing no activity)
    if not aggregated_heartbeat:
        from datetime import datetime, timedelta
        now = datetime.utcnow()
        
        # Generate flatline points based on configuration
        for i in range(DATA_POINTS):
            time_offset = DATA_POINTS - i
            timestamp = (now - timedelta(seconds=time_offset * 30)).isoformat()
            
            # Flatline at very low value with tiny natural variation (like EKG noise)
            # This will trigger red color on frontend
            flatline_value = 0.15 + (0.01 if i % 2 == 0 else -0.01)  # Minimal noise
            
            aggregated_heartbeat.append({
                "value": flatline_value,
                "timestamp": timestamp
            })
    
    return {"heartbeat": aggregated_heartbeat}

@router.get("/network-stats")
async def get_network_stats(
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    all_nodes = await db.get_all_nodes()
    
    total_nodes = len(all_nodes)
    online_nodes = 0
    synced_nodes = 0
    
    for node in all_nodes:
        status = await db.get_node_status(node.id)
        if status:
            if status.p2p_online:
                online_nodes += 1
            if status.is_synced:
                synced_nodes += 1
    
    pool = await db.get_pool_balance()
    
    return {
        "total_nodes": total_nodes,
        "online_nodes": online_nodes,
        "synced_nodes": synced_nodes,
        "pool_balance": pool
    }

@router.get("/public/roi-calculator")
async def get_roi_calculator_data(request: Request):
    """Public endpoint for ROI calculator - provides real-time earning estimates"""
    db = RedisDB(request.app.state.redis)
    
    # Get points configuration
    config = await db.redis.hgetall("IGP:config")
    points_per_hour = float(config.get("points_per_hour", 100.0)) if config else 100.0
    uptime_bonus_enabled = config.get("uptime_bonus_enabled", "true") == "true" if config else True
    
    # Get pool balance
    pool = await db.get_pool_balance()
    pool_balance = pool.total_pool if pool else 0
    
    # Get network statistics
    all_nodes = await db.get_all_nodes()
    total_nodes = len(all_nodes)
    active_nodes = 0
    total_network_points = 0
    
    for node in all_nodes:
        # Only count non-flagged nodes as active competition
        if not node.flagged:
            status = await db.get_node_status(node.id)
            if status and status.p2p_online:
                active_nodes += 1
            
            # Get node points for network total
            node_points = await db.get_node_points(node.id)
            if node_points:
                total_network_points += node_points.total_points
    
    # Get subscription tiers for boost calculation
    all_tiers = await db.get_all_subscription_tiers()
    active_tiers = [tier for tier in all_tiers if tier.is_active]
    
    # Calculate max boost percentage
    max_boost = 0
    if active_tiers:
        max_boost = max(tier.points_boost_percentage for tier in active_tiers)
    
    # Calculate average points per node per day (24 hours)
    # Base calculation: points_per_hour * 24 hours
    base_igp_per_day = points_per_hour * 24
    
    # With max uptime bonus (10% additional)
    max_igp_per_day_with_bonus = base_igp_per_day * 1.1 if uptime_bonus_enabled else base_igp_per_day
    
    # With subscription boost
    max_igp_per_day_with_all_bonuses = max_igp_per_day_with_bonus * (1 + max_boost / 100)
    
    # Estimate ITC payout per node (based on current pool and network)
    # Calculate based on DAILY competition, not cumulative points
    estimated_itc_per_node_per_day = 0
    if pool_balance > 0:
        # Estimate daily network IGP (all active nodes earning at average rate)
        # Assume average node: 95% uptime, ~50% get uptime bonus when enabled, ~20% have subscriptions
        avg_node_daily_igp = base_igp_per_day * 0.95  # Average 95% uptime
        
        if uptime_bonus_enabled:
            # If 50% of nodes achieve 90%+ uptime and get 10% bonus:
            # 0.5 nodes * 1.0 (no bonus) + 0.5 nodes * 1.10 (with bonus) = 1.05 average
            avg_node_daily_igp *= 1.05
        
        if max_boost > 0:
            # Assume ~20% of network has subscriptions with average 2.5% boost
            # 0.8 * 1.0 + 0.2 * 1.025 = 1.005 average boost
            avg_node_daily_igp *= 1.005
        
        # For a single perfect node (100% uptime, max bonuses)
        perfect_node_daily_igp = max_igp_per_day_with_all_bonuses
        
        if active_nodes > 0:
            # Total daily network IGP from existing competition
            estimated_daily_network_igp = avg_node_daily_igp * active_nodes
            
            # User's share of daily competition
            user_share = perfect_node_daily_igp / (estimated_daily_network_igp + perfect_node_daily_igp)
        else:
            # No competition yet - new user gets 100% of pool
            user_share = 1.0
        
        # Raw daily ITC payout
        raw_itc_per_day = pool_balance * user_share
        
        # Apply 70% conservative multiplier (account for ±50% pool fluctuations)
        # Under-promise, over-deliver philosophy
        estimated_itc_per_node_per_day = raw_itc_per_day * 0.70
    
    return {
        "points_config": {
            "points_per_hour": points_per_hour,
            "uptime_bonus_enabled": uptime_bonus_enabled,
            "uptime_bonus_percentage": 10  # Fixed 10% uptime bonus
        },
        "network_stats": {
            "total_nodes": total_nodes,
            "active_nodes": active_nodes,
            "total_network_points": total_network_points,
            "pool_balance": pool_balance
        },
        "subscription_boosts": {
            "max_boost_percentage": max_boost,
            "available_tiers": len(active_tiers)
        },
        "earnings_estimates": {
            "base_igp_per_day": round(base_igp_per_day, 2),
            "max_igp_per_day_with_uptime_bonus": round(max_igp_per_day_with_bonus, 2),
            "max_igp_per_day_with_all_bonuses": round(max_igp_per_day_with_all_bonuses, 2),
            "estimated_itc_per_node_per_day": round(estimated_itc_per_node_per_day, 4)
        }
    }

@router.get("/public/testimonials")
async def get_public_testimonials(request: Request):
    """Public endpoint to fetch active testimonials for landing page"""
    db = RedisDB(request.app.state.redis)
    all_testimonials = await db.get_all_testimonials()
    
    # Filter only active testimonials
    active_testimonials = [t for t in all_testimonials if t.is_active]
    
    return active_testimonials

@router.get("/public/maintenance")
async def get_public_maintenance_status(request: Request):
    """Public endpoint to check maintenance mode status"""
    db = RedisDB(request.app.state.redis)
    mode_status = await db.get_maintenance_mode()
    return mode_status
