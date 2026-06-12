"""
Atomic IGP Balance Operations with Distributed Locking

Prevents race conditions in crash game balance handling by using:
1. Redis Lua scripts for atomic read-modify-write operations
2. Distributed locks per user with ownership verification (token-based)
3. Retry logic for lock acquisition

SECURITY: Critical fix for balance manipulation vulnerability
"""
import asyncio
import time
import uuid
from typing import Any, Optional
from redis import asyncio as aioredis


class BalanceLockTimeout(Exception):
    """Raised when we can't acquire a balance lock within timeout"""
    pass


class InsufficientBalance(Exception):
    """Raised when user doesn't have enough IGP"""
    pass


class BalanceOperationFailed(Exception):
    """Raised when balance operation fails atomically"""
    pass


# Lua script for atomic IGP deduction (all-or-nothing)
DEDUCT_IGP_SCRIPT = """
local username = ARGV[1]
local amount = tonumber(ARGV[2])

-- Get all node IDs for this user
local node_ids = redis.call('SMEMBERS', 'operator_nodes:' .. username)

if #node_ids == 0 then
    return {0, 'NO_NODES'}
end

-- Calculate total balance and gather node points
local total_points = 0
local node_points = {}
for i, node_id in ipairs(node_ids) do
    local points = tonumber(redis.call('HGET', 'node_points:' .. node_id, 'total_points') or '0')
    total_points = total_points + points
    node_points[node_id] = points
end

-- Check sufficient balance
if total_points < amount then
    return {0, 'INSUFFICIENT', total_points}
end

-- Deduct proportionally from each node (atomic)
local deducted = 0
for node_id, points in pairs(node_points) do
    if total_points > 0 then
        local proportion = points / total_points
        local deduction = amount * proportion
        local new_points = math.max(0, points - deduction)
        redis.call('HSET', 'node_points:' .. node_id, 'total_points', tostring(new_points))
        deducted = deducted + deduction
    end
end

return {1, 'SUCCESS', deducted}
"""

# Lua script for atomic IGP addition
ADD_IGP_SCRIPT = """
local username = ARGV[1]
local amount = tonumber(ARGV[2])

-- Get all node IDs for this user
local node_ids = redis.call('SMEMBERS', 'operator_nodes:' .. username)

if #node_ids == 0 then
    return {0, 'NO_NODES'}
end

-- Calculate total balance
local total_points = 0
local node_points = {}
for i, node_id in ipairs(node_ids) do
    local points = tonumber(redis.call('HGET', 'node_points:' .. node_id, 'total_points') or '0')
    total_points = total_points + points
    node_points[node_id] = points
end

-- If no points exist, add to first node
if total_points == 0 then
    local first_node = node_ids[1]
    local current = tonumber(redis.call('HGET', 'node_points:' .. first_node, 'total_points') or '0')
    redis.call('HSET', 'node_points:' .. first_node, 'total_points', tostring(current + amount))
    return {1, 'SUCCESS', amount}
end

-- Add proportionally to each node (atomic)
local added = 0
for node_id, points in pairs(node_points) do
    local proportion = points / total_points
    local addition = amount * proportion
    local new_points = points + addition
    redis.call('HSET', 'node_points:' .. node_id, 'total_points', tostring(new_points))
    added = added + addition
end

return {1, 'SUCCESS', added}
"""


class AtomicBalanceManager:
    """
    Thread-safe balance manager with distributed locking
    """
    
    def __init__(self, redis: aioredis.Redis):
        self.redis = redis
        self.deduct_script = None
        self.add_script = None
        self.lock_timeout = 5  # seconds
        self.lock_retry_delay = 0.1  # seconds
    
    async def _ensure_scripts_loaded(self):
        """Load Lua scripts into Redis (cached)"""
        if self.deduct_script is None:
            self.deduct_script = self.redis.register_script(DEDUCT_IGP_SCRIPT)
        if self.add_script is None:
            self.add_script = self.redis.register_script(ADD_IGP_SCRIPT)
    
    async def _acquire_lock(self, username: str, timeout: float = None) -> tuple[str, str]:
        """
        Acquire distributed lock for user's balance operations with ownership token
        
        Returns (lock_key, lock_token) tuple if acquired, raises BalanceLockTimeout otherwise
        
        SECURITY: Uses unique token for each lock to prevent accidental deletion by expired owners
        """
        if timeout is None:
            timeout = self.lock_timeout
        
        lock_key = f"lock:balance:{username}"
        lock_token = str(uuid.uuid4())  # Unique ownership token
        deadline = time.time() + timeout
        
        while time.time() < deadline:
            # Try to acquire lock (NX = only if not exists, EX = expiry)
            acquired = await self.redis.set(
                lock_key, 
                lock_token,  # Store ownership token
                nx=True, 
                ex=10  # 10 second expiry to handle long operations
            )
            
            if acquired:
                return (lock_key, lock_token)
            
            # Lock held by another operation, wait and retry
            await asyncio.sleep(self.lock_retry_delay)
        
        raise BalanceLockTimeout(f"Could not acquire balance lock for {username} within {timeout}s")
    
    async def _release_lock(self, lock_key: str, lock_token: str):
        """
        Release the distributed lock ONLY if we own it
        
        SECURITY: Verifies token ownership before deletion to prevent premature lock loss
        """
        try:
            # Lua script for atomic check-and-delete
            release_script = """
            if redis.call("get", KEYS[1]) == ARGV[1] then
                return redis.call("del", KEYS[1])
            else
                return 0
            end
            """
            script = self.redis.register_script(release_script)
            result = await script(keys=[lock_key], args=[lock_token])
            
            if result == 0:
                print(f"⚠️  Lock {lock_key} not owned by this token - already expired/released")
        except Exception as e:
            # Log but don't raise - lock will auto-expire anyway
            print(f"⚠️  Failed to release lock {lock_key}: {e}")
    
    async def get_balance(self, username: str) -> float:
        """
        Get total IGP balance from all user's nodes
        
        NOTE: This is a read-only operation, no lock needed
        """
        node_ids = await self.redis.smembers(f"operator_nodes:{username}")
        total_points = 0.0
        
        for node_id in node_ids:
            points_str = await self.redis.hget(f"node_points:{node_id}", "total_points")
            if points_str:
                total_points += float(points_str)
        
        return total_points
    
    async def deduct_igp(self, username: str, amount: float) -> dict:
        """
        Atomically deduct IGP from user's nodes with distributed locking
        
        Returns:
            {
                'success': bool,
                'amount_deducted': float,
                'new_balance': float,
                'error': str (if failed)
            }
        
        Raises:
            BalanceLockTimeout: If lock cannot be acquired
            InsufficientBalance: If user doesn't have enough IGP
            BalanceOperationFailed: If operation fails for other reasons
        """
        await self._ensure_scripts_loaded()
        
        # Acquire distributed lock with ownership token
        lock_key, lock_token = await self._acquire_lock(username)
        
        try:
            # Execute atomic deduction via Lua script
            result = await self.deduct_script(args=[username, amount])
            
            success_code = int(result[0])
            status = result[1]
            
            if success_code == 0:
                if status == 'NO_NODES':
                    raise BalanceOperationFailed(f"User {username} has no nodes")
                elif status == 'INSUFFICIENT':
                    current_balance = float(result[2])
                    raise InsufficientBalance(
                        f"Insufficient balance: {current_balance:.2f} IGP < {amount:.2f} IGP required"
                    )
                else:
                    raise BalanceOperationFailed(f"Deduction failed: {status}")
            
            # Success!
            amount_deducted = float(result[2])
            new_balance = await self.get_balance(username)
            
            print(f"💸 ATOMIC DEDUCTION: {username} - {amount:.2f} IGP deducted → balance: {new_balance:.2f} IGP")
            
            return {
                'success': True,
                'amount_deducted': amount_deducted,
                'new_balance': new_balance
            }
        
        finally:
            # Always release lock with ownership verification
            await self._release_lock(lock_key, lock_token)
    
    async def add_igp(self, username: str, amount: float) -> dict:
        """
        Atomically add IGP to user's nodes with distributed locking
        
        Returns:
            {
                'success': bool,
                'amount_added': float,
                'new_balance': float,
                'error': str (if failed)
            }
        
        Raises:
            BalanceLockTimeout: If lock cannot be acquired
            BalanceOperationFailed: If operation fails
        """
        await self._ensure_scripts_loaded()
        
        # Acquire distributed lock with ownership token
        lock_key, lock_token = await self._acquire_lock(username)
        
        try:
            # Execute atomic addition via Lua script
            result = await self.add_script(args=[username, amount])
            
            success_code = int(result[0])
            status = result[1]
            
            if success_code == 0:
                if status == 'NO_NODES':
                    raise BalanceOperationFailed(f"User {username} has no nodes")
                else:
                    raise BalanceOperationFailed(f"Addition failed: {status}")
            
            # Success!
            amount_added = float(result[2])
            new_balance = await self.get_balance(username)
            
            print(f"💰 ATOMIC ADDITION: {username} + {amount:.2f} IGP added → balance: {new_balance:.2f} IGP")
            
            return {
                'success': True,
                'amount_added': amount_added,
                'new_balance': new_balance
            }
        
        finally:
            # Always release lock with ownership verification
            await self._release_lock(lock_key, lock_token)
