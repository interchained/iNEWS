"""
iNEWS Aggregation Worker Manager
Auto-starts, monitors health, and auto-restarts the aggregation worker
"""
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional
import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

class AggregationWorkerManager:
    """Manages the aggregation worker with auto-restart on failure"""
    
    def __init__(self, redis_client):
        self.redis = redis_client
        self.worker_task: Optional[asyncio.Task] = None
        self.running = False
        self.restart_count = 0
        self.last_health_check = None
        self.health_check_interval = 120  # Check every 2 minutes
        self.max_restart_delay = 300  # Max 5 minutes between restarts
        
    async def start_worker(self):
        """Start the aggregation worker"""
        from news.aggregation_worker import AggregationWorker
        
        try:
            logger.info("🚀 Starting iNEWS aggregation worker...")
            worker = AggregationWorker()
            await worker.start()
        except Exception as e:
            logger.error(f"❌ Worker crashed: {e}")
            raise
    
    async def check_worker_health(self) -> bool:
        """Check if worker is healthy by verifying Redis cache freshness"""
        try:
            # Check if BTC ticker exists and is recent
            btc_data = await self.redis.get("iNEWS:ticker:btc_usdt")
            
            if not btc_data:
                logger.warning("⚠️  Worker health check: No BTC ticker data in Redis")
                return False
            
            # Check TTL - if expiring soon, worker might be stuck
            ttl = await self.redis.ttl("iNEWS:ticker:btc_usdt")
            
            if ttl < 30:  # Less than 30 seconds TTL = worker not updating
                logger.warning(f"⚠️  Worker health check: Ticker TTL low ({ttl}s) - worker may be stuck")
                return False
            
            self.last_health_check = datetime.now()
            logger.debug(f"✅ Worker health check passed (TTL: {ttl}s)")
            return True
            
        except Exception as e:
            logger.error(f"❌ Worker health check failed: {e}")
            return False
    
    async def monitor_and_restart(self):
        """Monitor worker health and restart if needed"""
        while self.running:
            try:
                await asyncio.sleep(self.health_check_interval)
                
                # Check if worker task is still running
                if self.worker_task and self.worker_task.done():
                    # Worker crashed, get exception if any
                    try:
                        self.worker_task.result()
                    except Exception as e:
                        logger.error(f"💥 Worker task failed with exception: {e}")
                    
                    # Restart worker
                    logger.warning(f"🔄 Worker task died, restarting (attempt #{self.restart_count + 1})...")
                    self.restart_count += 1
                    
                    # Exponential backoff for restarts (1s, 2s, 4s, 8s, 16s... max 5min)
                    delay = min(2 ** self.restart_count, self.max_restart_delay)
                    logger.info(f"⏳ Waiting {delay}s before restart...")
                    await asyncio.sleep(delay)
                    
                    # Start new worker
                    self.worker_task = asyncio.create_task(self.start_worker())
                    logger.info(f"✅ Worker restarted successfully (restart #{self.restart_count})")
                
                # Health check
                elif not await self.check_worker_health():
                    logger.warning("⚠️  Worker appears unhealthy but task still running")
                    logger.info("🔄 Cancelling and restarting worker...")
                    
                    if self.worker_task:
                        self.worker_task.cancel()
                        try:
                            await self.worker_task
                        except asyncio.CancelledError:
                            pass
                    
                    self.restart_count += 1
                    delay = min(2 ** self.restart_count, 60)  # Max 60s for health-based restarts
                    await asyncio.sleep(delay)
                    
                    self.worker_task = asyncio.create_task(self.start_worker())
                    logger.info(f"✅ Worker restarted due to health check failure (restart #{self.restart_count})")
                
                else:
                    # Worker is healthy, reset restart counter
                    if self.restart_count > 0:
                        logger.debug(f"🎉 Worker stable after {self.restart_count} restarts, resetting counter")
                        self.restart_count = 0
                
            except Exception as e:
                logger.error(f"❌ Error in monitor loop: {e}")
                await asyncio.sleep(10)  # Brief pause before retry
    
    async def start(self):
        """Start the worker manager"""
        logger.info("🎯 iNEWS Worker Manager starting...")
        self.running = True
        
        # Start initial worker
        self.worker_task = asyncio.create_task(self.start_worker())
        logger.info("✅ Initial worker started")
        
        # Start monitoring loop
        await self.monitor_and_restart()
    
    async def stop(self):
        """Stop the worker manager"""
        logger.info("🛑 Stopping worker manager...")
        self.running = False
        
        if self.worker_task:
            self.worker_task.cancel()
            try:
                await self.worker_task
            except asyncio.CancelledError:
                pass
        
        logger.info("👋 Worker manager stopped")


# Global instance
worker_manager: Optional[AggregationWorkerManager] = None

async def start_worker_manager(redis_client):
    """Start the aggregation worker manager"""
    global worker_manager
    
    worker_manager = AggregationWorkerManager(redis_client)
    await worker_manager.start()

async def stop_worker_manager():
    """Stop the aggregation worker manager"""
    global worker_manager
    
    if worker_manager:
        await worker_manager.stop()
