"""
iNEWS Quest System - Welcome Bonus & Gamified Onboarding
Handles anti-abuse tracking, task verification, and $20.74 USDx welcome bonus
"""
import hashlib
import json
from typing import Optional, Dict, List, Tuple
import redis.asyncio as redis
from datetime import datetime

from news.auth import get_redis_url
from news.atomic_balance import USDxCreatorBalanceManager

# Quest Configuration
WELCOME_BONUS_AMOUNT = 20.74  # $9.99 (1mo premium) + $0.42 (25 likes) + $0.33 (25 dislikes) + $10 (cashout minimum)


async def atomic_credit_usdx(
        username: str,
        amount: float,
        reason: str = "quest_bonus") -> Tuple[bool, float]:
    """
    Atomically credit USDx balance using audited atomic balance manager
    Returns (success, new_balance)
    """
    try:
        redis_url = get_redis_url()
        r = redis.from_url(redis_url, decode_responses=True)

        # Use audited atomic balance manager
        balance_manager = USDxCreatorBalanceManager(r)
        success, new_balance, tx_id = await balance_manager.add_balance(
            user_id=username,
            amount=amount,
            description=reason,
            transaction_type="quest_bonus",
            reference_id=f"quest_welcome_{username}")

        await r.aclose()

        return (success, new_balance)

    except Exception as e:
        print(f"❌ USDx credit error: {str(e)}")
        return (False, 0.0)


# Quest Tiers and Tasks
QUEST_TIERS = {
    "tier_1_social": {
        "name":
        "Social Verification",
        "description":
        "Connect your social accounts",
        "tasks": [
            # COMMENTED OUT: Twitter verification requires OAuth 2.0 user-context flow (API tier cost prohibitive)
            # {"id": "twitter_follow", "name": "Follow partner accounts on X", "points": 10},
            {
                "id": "wallet_email",
                "name": "Register email on Web Wallet",
                "points": 10
            },
        ]
    },
    "tier_2_engagement": {
        "name":
        "Platform Engagement",
        "description":
        "Engage with the iNEWS community",
        "tasks": [
            {
                "id": "read_article",
                "name": "Read an article",
                "points": 5
            },
            {
                "id": "comment_post",
                "name": "Comment on a post (FREE!)",
                "points": 5
            },
            {
                "id": "write_article",
                "name": "Write your first article - become a creator!",
                "points": 10
            },
        ]
    },
    "tier_3_explore": {
        "name":
        "Explore iNEWS",
        "description":
        "Discover platform features",
        "tasks": [
            {
                "id": "check_market",
                "name": "Check market data",
                "points": 5
            },
            {
                "id": "view_threads",
                "name": "Browse Threads",
                "points": 5
            },
            {
                "id": "join_telegram",
                "name": "Join us on Telegram (optional)",
                "points": 5
            },
        ]
    }
}


def hash_ip(ip_address: str) -> str:
    """Hash IP address for privacy-preserving uniqueness checks"""
    return hashlib.sha256(ip_address.encode()).hexdigest()


async def check_ip_uniqueness(ip_address: str) -> Tuple[bool, Optional[str]]:
    """
    Check if IP address has already claimed welcome bonus
    Returns (is_unique, existing_username)
    """
    ip_hash = hash_ip(ip_address)
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check if IP has been used
        existing_user = await redis_client.get(f"quest:ip:{ip_hash}")
        if existing_user:
            return False, existing_user
        return True, None
    finally:
        await redis_client.aclose()


# COMMENTED OUT: Twitter verification disabled (API cost prohibitive)
# async def check_twitter_uniqueness(twitter_handle: str) -> Tuple[bool, Optional[str]]:
#     """
#     Check if Twitter handle has already claimed welcome bonus
#     Returns (is_unique, existing_username)
#     """
#     redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
#
#     try:
#         # Normalize handle (remove @, lowercase)
#         normalized_handle = twitter_handle.lower().strip().lstrip('@')
#
#         # Check if Twitter handle has been used
#         existing_user = await redis_client.get(f"quest:twitter:{normalized_handle}")
#         if existing_user:
#             return False, existing_user
#         return True, None
#     finally:
#         await redis_client.aclose()


async def check_email_uniqueness(email: str) -> Tuple[bool, Optional[str]]:
    """
    Check if registration email has already claimed welcome bonus
    Returns (is_unique, existing_username)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Normalize email (lowercase)
        normalized_email = email.lower().strip()

        # Check if email has been used
        existing_user = await redis_client.get(
            f"quest:email:{normalized_email}")
        if existing_user:
            return False, existing_user
        return True, None
    finally:
        await redis_client.aclose()


async def check_wallet_email_uniqueness(
        wallet_email: str) -> Tuple[bool, Optional[str]]:
    """
    Check if wallet email has already been used for quest verification
    Returns (is_unique, existing_username)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Normalize email (lowercase)
        normalized_email = wallet_email.lower().strip()

        # Check if wallet email has been used for quest
        existing_user = await redis_client.get(
            f"quest:wallet_email:{normalized_email}")
        if existing_user:
            return False, existing_user
        return True, None
    finally:
        await redis_client.aclose()


async def initialize_quest(username: str, email: str, ip_address: str) -> Dict:
    """
    Initialize quest progress for a new user after email verification
    Called from registration webhook
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check if quest already initialized
        existing = await redis_client.get(f"quest:{username}:progress")
        if existing:
            return json.loads(existing)

        # Initialize quest state
        quest_state = {
            "username": username,
            "email": email.lower().strip(),
            "ip_address": hash_ip(ip_address),
            "started_at": datetime.utcnow().isoformat(),
            "completed_tasks": [],
            "total_points": 0,
            "bonus_claimed": False,
            "tier_1_social": False,
            "tier_2_engagement": False,
            "tier_3_explore": False,
        }

        # Store quest state
        await redis_client.set(f"quest:{username}:progress",
                               json.dumps(quest_state))

        return quest_state

    finally:
        await redis_client.aclose()


async def get_quest_progress(username: str) -> Optional[Dict]:
    """Get current quest progress for a user"""
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        progress = await redis_client.get(f"quest:{username}:progress")
        if not progress:
            return None
        return json.loads(progress)
    finally:
        await redis_client.aclose()


async def complete_task(
        username: str,
        task_id: str,
        wallet_email: Optional[str] = None) -> Tuple[bool, str, Dict]:
    """
    Mark a task as completed
    For wallet_email task: stores the verified wallet email
    Returns (success, message, updated_progress)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Get current progress
        progress_str = await redis_client.get(f"quest:{username}:progress")
        if not progress_str:
            return False, "Quest not initialized", {}

        progress = json.loads(progress_str)

        # Check if already completed
        if task_id in progress["completed_tasks"]:
            return False, "Task already completed", progress

        # Store wallet email if this is the wallet_email task
        if task_id == "wallet_email" and wallet_email:
            progress["wallet_email"] = wallet_email

        # Find task in tiers
        task_points = 0
        tier_key = None
        for tier_id, tier_data in QUEST_TIERS.items():
            for task in tier_data["tasks"]:
                if task["id"] == task_id:
                    task_points = task["points"]
                    tier_key = tier_id
                    break
            if task_points > 0:
                break

        if task_points == 0 or tier_key is None:
            return False, "Invalid task ID", progress

        # Update progress
        progress["completed_tasks"].append(task_id)
        progress["total_points"] += task_points
        progress["updated_at"] = datetime.utcnow().isoformat()

        # Check if tier completed
        tier_tasks = [t["id"] for t in QUEST_TIERS[tier_key]["tasks"]]
        tier_completed = all(t in progress["completed_tasks"]
                             for t in tier_tasks)
        if tier_completed:
            progress[tier_key] = True

        # Save updated progress
        await redis_client.set(f"quest:{username}:progress",
                               json.dumps(progress))

        return True, f"Task completed! +{task_points} points", progress

    finally:
        await redis_client.aclose()


# COMMENTED OUT: Twitter verification disabled (API cost prohibitive - requires OAuth 2.0 user-context flow)
# async def get_twitter_partner_accounts() -> List[str]:
#     """
#     Get list of Twitter partner accounts from Redis (admin-configurable)
#     Falls back to default accounts if not configured
#     """
#     redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
#
#     try:
#         # Get from Redis
#         accounts_str = await redis_client.get("quest:twitter:partner_accounts")
#         if accounts_str:
#             return json.loads(accounts_str)
#
#         # Default accounts if not configured
#         default_accounts = ["interchained", "gamexchange", "elarawallet"]
#
#         # Store defaults
#         await redis_client.set(
#             "quest:twitter:partner_accounts",
#             json.dumps(default_accounts)
#         )
#
#         return default_accounts
#
#     finally:
#         await redis_client.aclose()
#
#
# async def set_twitter_partner_accounts(accounts: List[str]) -> Tuple[bool, str]:
#     """
#     Admin function: Set Twitter partner accounts
#     Returns (success, message)
#     """
#     redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
#
#     try:
#         # Normalize accounts (remove @, lowercase, strip)
#         normalized_accounts = [acc.lower().strip().lstrip('@') for acc in accounts]
#         normalized_accounts = [acc for acc in normalized_accounts if acc]  # Remove empty
#
#         if not normalized_accounts:
#             return False, "At least one Twitter account required"
#
#         # Store in Redis
#         await redis_client.set(
#             "quest:twitter:partner_accounts",
#             json.dumps(normalized_accounts)
#         )
#
#         return True, f"Updated Twitter partner accounts: {', '.join(['@' + acc for acc in normalized_accounts])}"
#
#     finally:
#         await redis_client.aclose()
#
#
# async def verify_twitter_follow(twitter_handle: str, bearer_token: Optional[str] = None) -> Tuple[bool, str]:
#     """
#     Verify that user follows all partner accounts on Twitter using API v2 with OAuth 2.0
#     Returns (success, message)
#     """
#     import httpx
#     import os
#     import base64
#
#     normalized_handle = twitter_handle.lower().strip().lstrip('@')
#
#     if not normalized_handle:
#         return False, "Invalid Twitter handle"
#
#     # Priority 1: Use Bearer Token if available (simplest and most reliable)
#     token = bearer_token or os.getenv("TWITTER_BEARER_TOKEN")
#
#     if token:
#         use_oauth = False
#     else:
#         # Priority 2: Try OAuth 1.0a credentials
#         client_id = os.getenv("TWITTER_CLIENT_ID")
#         client_secret = os.getenv("TWITTER_CLIENT_SECRET")
#
#         if not client_id or not client_secret:
#             print("⚠️ Twitter credentials not set - verification disabled")
#             return True, f"Twitter verification skipped for @{normalized_handle} (API credentials not configured)"
#         use_oauth = True
#
#     # Get partner accounts from Redis
#     partner_accounts = await get_twitter_partner_accounts()
#
#     try:
#         async with httpx.AsyncClient(timeout=15.0) as client:
#             # Get access token using OAuth 2.0 Client Credentials if configured
#             if use_oauth:
#                 # Create Basic Auth header
#                 credentials = f"{client_id}:{client_secret}"
#                 b64_credentials = base64.b64encode(credentials.encode()).decode()
#
#                 token_response = await client.post(
#                     "https://api.twitter.com/oauth2/token",
#                     headers={
#                         "Authorization": f"Basic {b64_credentials}",
#                         "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
#                     },
#                     data={"grant_type": "client_credentials"}
#                 )
#
#                 if token_response.status_code != 200:
#                     print(f"❌ Twitter OAuth error: {token_response.status_code}")
#                     print(f"Response: {token_response.text[:500]}")
#                     return False, "Twitter API authentication failed"
#
#                 token_data = token_response.json()
#                 token = token_data.get("access_token")
#
#                 if not token:
#                     return False, "Failed to obtain Twitter access token"
#             else:
#                 # Use provided or env Bearer Token
#                 token = bearer_token or os.getenv("TWITTER_BEARER_TOKEN")
#             # Step 1: Get user ID from handle
#             user_lookup_url = f"https://api.twitter.com/2/users/by/username/{normalized_handle}"
#             user_response = await client.get(
#                 user_lookup_url,
#                 headers={"Authorization": f"Bearer {token}"}
#             )
#
#             if user_response.status_code != 200:
#                 error_detail = ""
#                 try:
#                     error_data = user_response.json()
#                     error_detail = f" - {error_data.get('detail', error_data.get('title', str(error_data)))}"
#                 except:
#                     error_detail = f" - Status {user_response.status_code}"
#                 print(f"❌ Twitter API error for @{normalized_handle}: {user_response.status_code} {error_detail}")
#                 print(f"Response: {user_response.text[:500]}")
#                 return False, f"Twitter account @{normalized_handle} not found or API error{error_detail}"
#
#             user_data = user_response.json()
#             user_id = user_data.get("data", {}).get("id")
#
#             if not user_id:
#                 return False, f"Could not find Twitter user @{normalized_handle}"
#
#             # Step 2: Get list of accounts user is following (paginated)
#             following_url = f"https://api.twitter.com/2/users/{user_id}/following"
#             all_following = []
#             pagination_token = None
#             max_pages = 10  # Prevent infinite loops
#             page_count = 0
#
#             while page_count < max_pages:
#                 params = {"max_results": 1000}
#                 if pagination_token:
#                     params["pagination_token"] = pagination_token
#
#                 following_response = await client.get(
#                     following_url,
#                     headers={"Authorization": f"Bearer {token}"},
#                     params=params
#                 )
#
#                 if following_response.status_code != 200:
#                     return False, f"Error fetching following list for @{normalized_handle}"
#
#                 following_data = following_response.json()
#                 users = following_data.get("data", [])
#                 all_following.extend([user.get("username", "").lower() for user in users])
#
#                 # Check for pagination
#                 meta = following_data.get("meta", {})
#                 pagination_token = meta.get("next_token")
#
#                 if not pagination_token:
#                     break
#
#                 page_count += 1
#
#             # Step 3: Check if user follows ALL partner accounts
#             missing_follows = []
#             for partner_account in partner_accounts:
#                 if partner_account.lower() not in all_following:
#                     missing_follows.append(partner_account)
#
#             if missing_follows:
#                 missing_str = ", ".join(["@" + acc for acc in missing_follows])
#                 return False, f"Please follow these accounts on X to continue: {missing_str}"
#
#             # All partners followed
#             partners_str = ", ".join(["@" + acc for acc in partner_accounts])
#             return True, f"✅ Twitter verification complete! Following {partners_str}"
#
#     except httpx.TimeoutException:
#         return False, "Twitter API timeout - please try again"
#     except Exception as e:
#         print(f"❌ Twitter verification error: {str(e)}")
#         return False, f"Twitter verification error: {str(e)}"


async def verify_wallet_email(
    email: str,
    wallet_api_url: str = "https://wallet.interchained.org/check_exists.php"
) -> Tuple[bool, str]:
    """
    Verify that email is registered on web wallet portal
    Calls https://wallet.interchained.org/check_exists.php
    Returns (success, message)
    """
    import httpx

    try:
        normalized_email = email.lower().strip()

        if not normalized_email:
            return False, "Invalid email address"

        # Call wallet API to check if email exists
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(wallet_api_url,
                                         data={"email": normalized_email})

            if response.status_code == 200:
                # Parse JSON response: {"status":"online"} or {"status":"offline"}
                try:
                    data = response.json()
                    status = data.get("status", "")
                    wallet_address = data.get("wallet_address", "")

                    if status == "online":
                        if wallet_address:
                            return True, f"Email {normalized_email} verified on Web Wallet (address: {wallet_address[:12]}...)"
                        else:
                            return True, f"Email {normalized_email} verified on Web Wallet"
                    else:
                        # Status is "offline" - account doesn't exist
                        return False, f"Email {normalized_email} not found on Web Wallet. Please register at https://wallet.interchained.org first."
                except Exception as e:
                    return False, f"Wallet API response error: {str(e)}"
            else:
                return False, f"Wallet API error: HTTP {response.status_code}"

    except httpx.TimeoutException:
        return False, "Wallet verification timeout - please try again"
    except Exception as e:
        return False, f"Wallet verification error: {str(e)}"


# ==============================================================================
# Task Completion Validation Functions
# ==============================================================================


async def verify_read_article(username: str) -> Tuple[bool, str]:
    """
    Verify user has read at least one article
    Checks if user has at least 1 unique article view tracked
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check for any article view by this user
        # Views are tracked in Redis with keys like: inews:view:unique:{post_id}:{ip_hash_or_user}
        # We can check if user has any article views by scanning their view history

        # Alternative: Check if user has viewed any published articles
        # Get list of all published articles
        post_ids = await redis_client.zrevrange("inews:blog:posts:published",
                                                0, -1)

        if not post_ids:
            return False, "No articles available to read yet"

        # Check if user has viewed at least one article
        # Views are tracked per-user in: inews:views:user:{username}
        user_views_key = f"inews:views:user:{username}"
        view_count = await redis_client.zcard(user_views_key)

        if view_count and view_count > 0:
            return True, "Article reading verified!"

        return False, "Please read at least one article to complete this task"

    except Exception as e:
        print(f"❌ Read article verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def verify_comment_post(username: str) -> Tuple[bool, str]:
    """
    Verify user has commented on at least one post
    Checks the inews:user:{username}:comments sorted set
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check user's comment history
        author_comments_key = f"inews:user:{username}:comments"
        comment_count = await redis_client.zcard(author_comments_key)

        if comment_count and comment_count > 0:
            return True, "Comment verified!"

        return False, "Please comment on at least one post to complete this task"

    except Exception as e:
        print(f"❌ Comment verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def verify_write_article(username: str) -> Tuple[bool, str]:
    """
    Verify user has written at least one article
    Checks the inews:blog:author:{username} sorted set for published or pending articles
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check user's authored articles
        author_posts_key = f"inews:blog:author:{username}"
        post_count = await redis_client.zcard(author_posts_key)

        if post_count and post_count > 0:
            return True, "Article creation verified! Welcome to the creator community!"

        return False, "Please write at least one article to complete this task"

    except Exception as e:
        print(f"❌ Write article verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def verify_check_market(username: str) -> Tuple[bool, str]:
    """
    Verify user has visited the market page
    Tracks page visits in Redis
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check if user has visited market page
        visit_key = f"quest:visit:market:{username}"
        visited = await redis_client.get(visit_key)

        if visited:
            return True, "Market page visit verified!"

        return False, "Please visit the Market page to complete this task"

    except Exception as e:
        print(f"❌ Market visit verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def verify_view_drops(username: str) -> Tuple[bool, str]:
    """
    Verify user has visited the Drops feed page
    Tracks page visits in Redis
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check if user has visited drops page
        visit_key = f"quest:visit:drops:{username}"
        visited = await redis_client.get(visit_key)

        if visited:
            return True, "Drops feed visit verified!"

        return False, "Please visit the Drops feed to complete this task"

    except Exception as e:
        print(f"❌ Drops visit verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def verify_join_telegram(username: str) -> Tuple[bool, str]:
    """
    Auto-verify Telegram join task
    No validation needed - just a friendly suggestion
    Returns (success, message)
    """
    return True, "Thanks for checking out our Telegram communities! 🎉"


async def verify_check_profile(username: str) -> Tuple[bool, str]:
    """
    Verify user has visited their profile & wallet page
    Tracks page visits in Redis
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Check if user has visited their profile page
        visit_key = f"quest:visit:profile:{username}"
        visited = await redis_client.get(visit_key)

        if visited:
            return True, "Profile page visit verified!"

        return False, "Please visit your Profile & Wallet page to complete this task"

    except Exception as e:
        print(f"❌ Profile visit verification error: {str(e)}")
        return False, f"Verification error: {str(e)}"

    finally:
        await redis_client.aclose()


async def claim_welcome_bonus(
        username: str,
        email: str,
        ip_address: str,
        twitter_handle: Optional[str] = None) -> Tuple[bool, str]:
    """
    Claim $20.74 USDx welcome bonus after completing all quests
    Uses atomic operations to prevent double-claiming
    Returns (success, message)
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Get quest progress
        progress_str = await redis_client.get(f"quest:{username}:progress")
        if not progress_str:
            return False, "Quest not initialized"

        progress = json.loads(progress_str)

        # Check if bonus already claimed
        if progress.get("bonus_claimed"):
            return False, "Welcome bonus already claimed"

        # Check if all tiers completed
        all_tiers_complete = (progress.get("tier_1_social", False)
                              and progress.get("tier_2_engagement", False)
                              and progress.get("tier_3_explore", False))

        if not all_tiers_complete:
            return False, "Complete all quest tiers to claim bonus"

        # Anti-abuse checks
        ip_unique, existing_ip_user = await check_ip_uniqueness(ip_address)
        if not ip_unique:
            return False, f"This IP address has already claimed the welcome bonus (user: {existing_ip_user})"

        email_unique, existing_email_user = await check_email_uniqueness(email)
        if not email_unique:
            return False, f"This email has already claimed the welcome bonus (user: {existing_email_user})"

        # Check wallet email uniqueness (if wallet_email task was completed)
        # IMPORTANT: Allow if the wallet email is registered to THIS user (from their verification step)
        wallet_email = progress.get("wallet_email")
        if wallet_email:
            wallet_email_unique, existing_wallet_user = await check_wallet_email_uniqueness(
                wallet_email)
            if not wallet_email_unique and existing_wallet_user != username:
                # Only block if ANOTHER user claimed this wallet email
                return False, f"This wallet email has already been used for quest verification (user: {existing_wallet_user})"

        # COMMENTED OUT: Twitter uniqueness check disabled
        # if twitter_handle:
        #     twitter_unique, existing_twitter_user = await check_twitter_uniqueness(twitter_handle)
        #     if not twitter_unique:
        #         return False, f"This Twitter handle has already claimed the welcome bonus (user: {existing_twitter_user})"

        # Atomic credit operation
        success, new_balance = await atomic_credit_usdx(
            username, WELCOME_BONUS_AMOUNT, "welcome_bonus")

        if not success:
            return False, "Failed to credit welcome bonus"

        # Mark as claimed and register anti-abuse markers
        progress["bonus_claimed"] = True
        progress["bonus_claimed_at"] = datetime.utcnow().isoformat()
        progress["bonus_amount"] = WELCOME_BONUS_AMOUNT

        # Store updated progress
        await redis_client.set(f"quest:{username}:progress",
                               json.dumps(progress))

        # Register anti-abuse markers (permanent)
        ip_hash = hash_ip(ip_address)
        await redis_client.set(f"quest:ip:{ip_hash}", username)
        await redis_client.set(f"quest:email:{email.lower().strip()}",
                               username)

        # Register wallet email as used
        if wallet_email:
            await redis_client.set(f"quest:wallet_email:{wallet_email}",
                                   username)

        # COMMENTED OUT: Twitter handle tracking disabled
        # if twitter_handle:
        #     normalized_handle = twitter_handle.lower().strip().lstrip('@')
        #     await redis_client.set(f"quest:twitter:{normalized_handle}", username)

        return True, f"Welcome bonus claimed! ${WELCOME_BONUS_AMOUNT} USDx credited to your account"

    finally:
        await redis_client.aclose()


async def admin_reset_quest(username: str,
                            admin_username: str) -> Tuple[bool, str]:
    """
    Admin override: Reset quest progress for a user
    SECURITY: Only callable by super_admin
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)

    try:
        # Get quest progress
        progress_str = await redis_client.get(f"quest:{username}:progress")
        if not progress_str:
            return False, "Quest not found"

        progress = json.loads(progress_str)

        # Remove anti-abuse markers
        if progress.get("ip_address"):
            await redis_client.delete(f"quest:ip:{progress['ip_address']}")

        if progress.get("email"):
            await redis_client.delete(f"quest:email:{progress['email']}")

        # Remove wallet email registration
        if progress.get("wallet_email"):
            await redis_client.delete(
                f"quest:wallet_email:{progress['wallet_email']}")

        # COMMENTED OUT: Twitter handle tracking disabled
        # if progress.get("twitter_handle"):
        #     normalized = progress['twitter_handle'].lower().strip().lstrip('@')
        #     await redis_client.delete(f"quest:twitter:{normalized}")

        # Delete quest progress
        await redis_client.delete(f"quest:{username}:progress")

        return True, f"Quest reset for {username} by admin {admin_username}"

    finally:
        await redis_client.aclose()


def get_quest_tiers() -> Dict:
    """Get quest tier structure for frontend"""
    return QUEST_TIERS


def calculate_total_points() -> int:
    """Calculate total points available across all tiers"""
    total = 0
    for tier_data in QUEST_TIERS.values():
        for task in tier_data["tasks"]:
            total += task["points"]
    return total
