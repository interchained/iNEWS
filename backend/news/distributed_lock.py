"""
Distributed locking for iNEWS to prevent race conditions and duplicates
Uses Redis SET NX with automatic expiry
"""
import redis.asyncio as aioredis
from contextlib import asynccontextmanager
import asyncio
from typing import Optional
import time


class DistributedLock:
    """
    Redis-based distributed lock to prevent race conditions
    
    Usage:
        async with DistributedLock(redis_client, "comment:post123:user456", ttl=5):
            # Critical section - only one process can execute this
            await create_comment(...)
    """
    
    def __init__(
        self, 
        redis_client: aioredis.Redis,
        lock_key: str,
        ttl: int = 10,
        retry_delay: float = 0.1,
        max_retries: int = 30
    ):
        self.redis = redis_client
        self.lock_key = f"inews:lock:{lock_key}"
        self.ttl = ttl
        self.retry_delay = retry_delay
        self.max_retries = max_retries
        self.lock_acquired = False
        self.lock_value = f"{time.time()}_{id(self)}"
    
    async def acquire(self) -> bool:
        """Acquire the lock with retries"""
        for attempt in range(self.max_retries):
            acquired = await self.redis.set(
                self.lock_key,
                self.lock_value,
                nx=True,
                ex=self.ttl
            )
            
            if acquired:
                self.lock_acquired = True
                return True
            
            await asyncio.sleep(self.retry_delay)
        
        return False
    
    async def release(self):
        """Release the lock (only if we own it)"""
        if not self.lock_acquired:
            return
        
        lua_script = """
        if redis.call("get", KEYS[1]) == ARGV[1] then
            return redis.call("del", KEYS[1])
        else
            return 0
        end
        """
        
        await self.redis.eval(lua_script, 1, self.lock_key, self.lock_value)
        self.lock_acquired = False
    
    async def __aenter__(self):
        acquired = await self.acquire()
        if not acquired:
            raise TimeoutError(f"Failed to acquire lock: {self.lock_key}")
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.release()


@asynccontextmanager
async def comment_lock(
    redis_client: aioredis.Redis,
    post_id: str,
    user_id: str,
    parent_id: Optional[str] = None
):
    """
    Distributed lock for comment creation
    Prevents duplicate comments from rapid clicking or network retries
    """
    lock_key = f"comment:{post_id}:{user_id}"
    if parent_id:
        lock_key += f":{parent_id}"
    
    async with DistributedLock(redis_client, lock_key, ttl=10):
        yield


@asynccontextmanager
async def reaction_lock(
    redis_client: aioredis.Redis,
    post_id: str,
    user_id: str
):
    """
    Distributed lock for reactions
    Prevents duplicate reactions from rapid clicking
    """
    lock_key = f"reaction:{post_id}:{user_id}"
    
    async with DistributedLock(redis_client, lock_key, ttl=5):
        yield
