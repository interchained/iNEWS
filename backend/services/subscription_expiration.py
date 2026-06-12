"""
Subscription Expiration Monitor

This service runs periodically to:
1. Send warnings when subscriptions are expiring (7d, 3d, 1d before)
2. Delete managed nodes immediately when subscription expires
3. Notify users about deletions with instructions to re-subscribe
"""

import asyncio
from datetime import datetime, timedelta
import redis.asyncio as redis
import logging
import os

from database import RedisDB
from models import Subscription, ManagedNode
from utils.contabo_client import ContaboClient
from utils.digitalocean_client import DigitalOceanClient
from utils.cloudblast_client import CloudblastClient
from utils.email_sender import email_sender

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

CHECK_INTERVAL = int(os.getenv("SUBSCRIPTION_EXPIRATIONS_CYCLE", "600"))  # Default: 10 minutes (in seconds)
LOCK_TIMEOUT = 300  # 5 minutes
RETRY_DELAYS = [5, 15, 60]  # Exponential backoff: 5s, 15s, 60s


async def send_subscription_warning_email(user_email: str, user_display_name: str, subscription: Subscription, days_remaining: int):
    """Send email warning about subscription expiration"""
    
    subject = f"⚠️ Your INOP Subscription Expires in {days_remaining} Days"
    
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #FACC15;">⚠️ Subscription Expiration Warning</h2>
        
        <p>Hello {user_display_name},</p>
        
        <p>Your <strong>{subscription.tier_name}</strong> subscription will expire in <strong>{days_remaining} days</strong>.</p>
        
        <div style="background: #FEF3C7; border-left: 4px solid #FACC15; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #92400E;">Subscription Details:</h3>
            <ul style="margin: 10px 0;">
                <li><strong>Tier:</strong> {subscription.tier_name}</li>
                <li><strong>Expires:</strong> {subscription.end_date}</li>
                <li><strong>Days Remaining:</strong> {days_remaining}</li>
            </ul>
        </div>
        
        <h3 style="color: #EF4444;">⚠️ What happens when your subscription expires?</h3>
        <ul>
            <li>🗑️ All managed VPS nodes will be <strong>immediately deleted</strong></li>
            <li>📊 You'll lose points boost and tier benefits</li>
            <li>💰 Daily airdrops will stop</li>
            <li>🚫 Managed node provisioning will be disabled</li>
        </ul>
        
        <h3 style="color: #16A34A;">To keep your benefits active:</h3>
        <p>Renew your <strong>{subscription.tier_name}</strong> subscription before it expires.</p>
        
        <a href="https://earn.interchained.org/subscription" 
           style="display: inline-block; background: linear-gradient(135deg, #FACC15 0%, #CA8A04 100%); 
                  color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; 
                  font-weight: bold; margin: 20px 0;">
            Renew Subscription Now →
        </a>
        
        <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This is an automated reminder from the Interchained Node Operators Protocol (INOP).
        </p>
    </div>
    """
    
    try:
        await email_sender.send_custom_html_broadcast(
            to_email=user_email,
            subject=subject,
            html_content=html_body
        )
        logger.info(f"✉️  Sent {days_remaining}-day subscription warning to {user_email}")
    except Exception as e:
        logger.error(f"❌ Failed to send subscription warning email to {user_email}: {str(e)}")


async def send_deletion_notification_email(user_email: str, user_display_name: str, subscription: Subscription, deleted_nodes_count: int):
    """Send email notification about managed nodes deletion"""
    
    subject = "🗑️ Your Managed Nodes Have Been Deleted - Subscription Expired"
    
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #EF4444;">🗑️ Managed Nodes Deleted</h2>
        
        <p>Hello {user_display_name},</p>
        
        <p>Your <strong>{subscription.tier_name}</strong> subscription has expired, and your managed VPS nodes have been <strong>automatically deleted</strong>.</p>
        
        <div style="background: #FEE2E2; border-left: 4px solid #EF4444; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #991B1B;">Deletion Summary:</h3>
            <ul style="margin: 10px 0;">
                <li><strong>Nodes Deleted:</strong> {deleted_nodes_count}</li>
                <li><strong>Subscription:</strong> {subscription.tier_name}</li>
                <li><strong>Expired:</strong> {subscription.end_date}</li>
            </ul>
        </div>
        
        <h3 style="color: #16A34A;">Want to get back online?</h3>
        <p>You can subscribe again anytime, and new managed nodes will be automatically provisioned for you.</p>
        
        <ul>
            <li>✅ Choose your preferred tier (BASIC, PREMIUM, or ELITE)</li>
            <li>✅ New VPS nodes will be provisioned within 15-20 minutes</li>
            <li>✅ Automatic blockchain sync and INOP registration</li>
            <li>✅ Start earning IGP rewards immediately</li>
        </ul>
        
        <a href="https://earn.interchained.org/subscription" 
           style="display: inline-block; background: linear-gradient(135deg, #FACC15 0%, #CA8A04 100%); 
                  color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; 
                  font-weight: bold; margin: 20px 0;">
            Subscribe Again →
        </a>
        
        <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This is an automated notification from the Interchained Node Operators Protocol (INOP).
        </p>
    </div>
    """
    
    try:
        await email_sender.send_custom_html_broadcast(
            to_email=user_email,
            subject=subject,
            html_content=html_body
        )
        logger.info(f"✉️  Sent deletion notification to {user_email} ({deleted_nodes_count} nodes)")
    except Exception as e:
        logger.error(f"❌ Failed to send deletion notification to {user_email}: {str(e)}")


async def delete_managed_node_with_retry(managed_node: ManagedNode, db: RedisDB) -> bool:
    """Delete a managed node with exponential backoff retry logic"""
    
    for attempt, delay in enumerate(RETRY_DELAYS + [None], start=1):
        try:
            logger.info(f"🗑️  Attempt {attempt}/{len(RETRY_DELAYS) + 1}: Deleting managed node {managed_node.id} (instance: {managed_node.instance_id}, provider: {managed_node.provider})")
            
            # Delete from VPS provider based on node's provider
            provider = managed_node.provider or 'contabo'
            
            if provider == 'digitalocean':
                client = DigitalOceanClient()
                await client.cancel_instance(managed_node.instance_id)
                logger.info(f"✅ Deleted DigitalOcean droplet {managed_node.instance_id}")
            elif provider == 'cloudblast':
                client = CloudblastClient()
                await client.cancel_instance(managed_node.instance_id)
                logger.info(f"✅ Deleted Cloudblast instance {managed_node.instance_id}")
            else:  # contabo (default)
                client = ContaboClient()
                await client.cancel_instance(managed_node.instance_id)
                logger.info(f"✅ Deleted Contabo instance {managed_node.instance_id}")
            
            # Flag the node in INOP (if registered)
            if managed_node.node_id:
                try:
                    await db.flag_node(managed_node.node_id, True, "Subscription expired - managed node deleted")
                    logger.info(f"✅ Flagged node {managed_node.node_id} in INOP")
                    
                    # CRITICAL: Remove node from operator_nodes set so monitoring system stops tracking it
                    # This prevents earning NEW points, but preserves existing points for final payout
                    await db.redis.srem(f"operator_nodes:{managed_node.username}", managed_node.node_id)
                    logger.info(f"✅ Removed node {managed_node.node_id} from operator_nodes:{managed_node.username}")
                    logger.info(f"ℹ️  Preserved existing points for final payout cycle")
                    
                except Exception as e:
                    logger.warning(f"⚠️  Failed to clean up node {managed_node.node_id}: {str(e)}")
            
            # Soft delete from database
            managed_node.status = "deleted"
            managed_node.deleted_at = datetime.now().isoformat()
            await db.update_managed_node(managed_node)
            logger.info(f"✅ Marked managed node {managed_node.id} as deleted in database")
            
            return True
            
        except Exception as e:
            logger.error(f"❌ Attempt {attempt} failed to delete managed node {managed_node.id}: {str(e)}")
            
            if delay is None:
                logger.error(f"❌ All retry attempts exhausted for managed node {managed_node.id}")
                return False
            
            logger.info(f"⏳ Retrying in {delay} seconds...")
            await asyncio.sleep(delay)
    
    return False


async def process_expiring_subscriptions(db: RedisDB):
    """Process subscriptions that are expiring soon (7d, 3d, 1d warnings)"""
    
    for days in [7, 3, 1]:
        notice_type = f"warning_{days}d"
        logger.info(f"🔍 Checking for subscriptions expiring in {days} days...")
        
        try:
            expiring_subs = await db.get_subscriptions_expiring_within(days)
            logger.info(f"📋 Found {len(expiring_subs)} subscriptions expiring in {days} days")
            
            for sub in expiring_subs:
                # Check if we've already sent this warning
                field_sent = getattr(sub, f"{notice_type}_sent", False)
                if field_sent:
                    logger.debug(f"⏭️  Already sent {days}d warning for {sub.username}")
                    continue
                
                # Get user details
                user = await db.get_user(sub.username)
                if not user:
                    logger.warning(f"⚠️  User {sub.username} not found for subscription {sub.id}")
                    continue
                
                # Send warning email
                await send_subscription_warning_email(
                    user_email=user.email,
                    user_display_name=user.display_name,
                    subscription=sub,
                    days_remaining=days
                )
                
                # Mark warning as sent
                await db.mark_subscription_notice(sub.username, notice_type)
                logger.info(f"✅ Sent and marked {days}d warning for {sub.username}")
                
        except Exception as e:
            logger.error(f"❌ Error processing {days}d expiration warnings: {str(e)}")


async def process_expired_subscriptions(db: RedisDB):
    """Process subscriptions that have expired - delete managed nodes immediately"""
    
    logger.info(f"🔍 Checking for expired subscriptions...")
    
    try:
        expired_subs = await db.get_expired_subscriptions()
        logger.info(f"📋 Found {len(expired_subs)} expired/cancelled subscriptions")
        
        for sub in expired_subs:
            # Get user's managed nodes FIRST to check if already processed
            managed_nodes = await db.get_user_managed_nodes(sub.username)
            
            # Skip if already processed (inactive subscription with no managed nodes)
            if not sub.is_active and len(managed_nodes) == 0:
                logger.debug(f"⏭️  Skipping {sub.username} - already processed (no managed nodes)")
                continue
            
            logger.info(f"⚠️  Processing expired/cancelled subscription for {sub.username} (tier: {sub.tier_name}, active: {sub.is_active})")
            logger.info(f"🖥️  Found {len(managed_nodes)} managed nodes for {sub.username}")
            
            if len(managed_nodes) == 0:
                logger.info(f"ℹ️  No managed nodes to delete for {sub.username}")
                # Deactivate subscription if not already
                if sub.is_active:
                    await db.deactivate_subscription(sub.username)
                continue
            
            # Delete all managed nodes for this user
            deleted_count = 0
            for node in managed_nodes:
                if node.status == "deleted":
                    logger.debug(f"⏭️  Node {node.id} already deleted")
                    continue
                
                success = await delete_managed_node_with_retry(node, db)
                if success:
                    deleted_count += 1
            
            logger.info(f"✅ Deleted {deleted_count}/{len(managed_nodes)} managed nodes for {sub.username}")
            
            # Send deletion notification email
            user = await db.get_user(sub.username)
            if user and deleted_count > 0:
                await send_deletion_notification_email(
                    user_email=user.email,
                    user_display_name=user.display_name,
                    subscription=sub,
                    deleted_nodes_count=deleted_count
                )
            
            # Deactivate subscription
            await db.deactivate_subscription(sub.username)
            logger.info(f"✅ Deactivated subscription for {sub.username}")
            
    except Exception as e:
        logger.error(f"❌ Error processing expired subscriptions: {str(e)}")


async def subscription_expiration_worker(redis_client: redis.Redis):
    """Background worker that monitors subscription expirations"""
    
    logger.info("🚀 Subscription expiration worker started")
    lock_key = "lock:subscription_expiration_worker"
    
    while True:
        lock_acquired = False
        try:
            # Acquire distributed lock to prevent duplicate processing
            lock = await redis_client.set(lock_key, "1", nx=True, ex=LOCK_TIMEOUT)
            
            if not lock:
                logger.debug("⏭️  Another worker has the lock, skipping this cycle")
                await asyncio.sleep(CHECK_INTERVAL)
                continue
            
            lock_acquired = True
            logger.info("🔒 Acquired lock, starting subscription expiration check...")
            
            # Initialize database
            db = RedisDB(redis_client)
            
            # Process expiring subscriptions (warnings)
            await process_expiring_subscriptions(db)
            
            # Process expired subscriptions (deletions)
            await process_expired_subscriptions(db)
            
            logger.info(f"✅ Subscription expiration check completed, sleeping for {CHECK_INTERVAL}s")
            
        except Exception as e:
            logger.error(f"❌ Error in subscription expiration worker: {str(e)}")
        
        finally:
            # Release lock
            if lock_acquired:
                try:
                    await redis_client.delete(lock_key)
                except:
                    pass
        
        # Sleep until next check
        await asyncio.sleep(CHECK_INTERVAL)


async def start_subscription_expiration_worker(redis_client: redis.Redis):
    """Start the subscription expiration background worker"""
    asyncio.create_task(subscription_expiration_worker(redis_client))
    logger.info("✅ Subscription expiration worker task created")
