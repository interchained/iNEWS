"""
iNEWS Authentication Module
Separate auth system for iNEWS platform with 2FA support + Referral System
"""
from datetime import datetime, timedelta
from typing import Optional, Dict
from jose import JWTError, jwt
import hashlib
import pyotp
import json
import secrets
import string
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from config import settings
import redis.asyncio as redis

security = HTTPBearer()

def get_redis_url() -> str:
    """Get Redis URL from settings"""
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

def get_password_hash(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return get_password_hash(plain_password) == hashed_password

def verify_2fa_code(two_factor_secret: str, code: str, recovery_codes: Optional[str] = None) -> bool:
    """Verify 2FA code (TOTP or recovery code)"""
    if not two_factor_secret or not code:
        return False
    
    # Try TOTP verification first
    totp = pyotp.TOTP(two_factor_secret)
    if totp.verify(code, valid_window=1):
        return True
    
    # Try recovery code if TOTP fails
    if recovery_codes:
        try:
            codes_list = json.loads(recovery_codes)
            if code in codes_list:
                return True
        except json.JSONDecodeError:
            pass
    
    return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create JWT access token for iNEWS"""
    to_encode = data.copy()
    # Add iNEWS audience identifier
    to_encode.update({"aud": "inews"})
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(hours=24)  # 24 hour tokens for iNEWS
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def extract_inews_token(request: Request, credentials: Optional[HTTPAuthorizationCredentials] = None) -> Optional[str]:
    """
    Extract JWT token from HttpOnly cookie OR Authorization header
    Priority: Cookie first (more secure), then Bearer token (backward compat)
    """
    # Try HttpOnly cookie first (secure)
    token = request.cookies.get("inews_access")
    if token:
        return token
    
    # Fallback to Authorization header (backward compatible)
    if credentials:
        return credentials.credentials
    
    return None

async def get_current_inews_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False))
):
    """
    Get current authenticated iNEWS user from HttpOnly cookie OR Bearer token
    Supports both authentication methods for gradual migration
    Includes premium subscription status check
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Extract token from cookie or header
        token = extract_inews_token(request, credentials)
        
        if not token:
            raise credentials_exception
        
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM],
            audience="inews"
        )
        
        username = payload.get("sub")
        role = payload.get("role")
        
        if not username or not isinstance(username, str):
            raise credentials_exception
        
        # Check premium subscription status from Redis
        is_premium = False
        try:
            import redis.asyncio as aioredis
            redis_url = get_redis_url()
            redis_client = await aioredis.from_url(redis_url, decode_responses=True)
            try:
                sub_key = f"inews:subscription:{username}"
                sub_data = await redis_client.hgetall(sub_key)
                
                if sub_data and sub_data.get("is_active") == "true":
                    # Verify subscription hasn't expired
                    end_date_str = sub_data.get("end_date", "")
                    if end_date_str:
                        from datetime import datetime
                        try:
                            end_date = datetime.fromisoformat(end_date_str)
                            if end_date > datetime.utcnow():
                                is_premium = True
                        except (ValueError, TypeError):
                            pass
            finally:
                await redis_client.aclose()
        except Exception:
            pass
        
        return {"username": username, "role": role, "is_premium": is_premium, "premium": is_premium}
    
    except JWTError:
        raise credentials_exception

async def get_optional_inews_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False))
) -> Optional[Dict]:
    """
    Get current iNEWS user if authenticated, otherwise None (for public endpoints)
    Checks HttpOnly cookie OR Bearer token
    Includes premium subscription status check
    """
    try:
        # Extract token from cookie or header
        token = extract_inews_token(request, credentials)
        
        if not token:
            return None
        
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM],
            audience="inews"
        )
        
        username = payload.get("sub")
        role = payload.get("role")
        
        if not username or not isinstance(username, str):
            return None
        
        # Check premium subscription status from Redis
        is_premium = False
        try:
            import redis.asyncio as aioredis
            redis_url = get_redis_url()
            redis_client = await aioredis.from_url(redis_url, decode_responses=True)
            try:
                sub_key = f"inews:subscription:{username}"
                sub_data = await redis_client.hgetall(sub_key)
                
                if sub_data and sub_data.get("is_active") == "true":
                    end_date_str = sub_data.get("end_date", "")
                    if end_date_str:
                        from datetime import datetime
                        try:
                            end_date = datetime.fromisoformat(end_date_str)
                            if end_date > datetime.utcnow():
                                is_premium = True
                        except (ValueError, TypeError):
                            pass
            finally:
                await redis_client.aclose()
        except Exception:
            pass
        
        return {"username": username, "role": role, "is_premium": is_premium, "premium": is_premium}
    
    except JWTError:
        return None

def has_permission(user_role: str, required_role: str) -> bool:
    """
    Check if user role has permission for required role (with hierarchy)
    Role hierarchy: super_admin > admin > moderator > user
    """
    role_hierarchy = {
        "super_admin": ["super_admin", "admin", "moderator", "user"],
        "admin": ["admin", "moderator", "user"],
        "moderator": ["moderator", "user"],
        "user": ["user"]
    }
    
    # Get allowed roles for this user
    allowed = role_hierarchy.get(user_role, [])
    return required_role in allowed

def require_inews_role(*allowed_roles: str):
    """
    Require specific roles for iNEWS endpoints
    Checks HttpOnly cookie OR Authorization header
    Supports role hierarchy: super_admin has all permissions
    """
    async def role_checker(
        request: Request,
        credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
    ):
        try:
            # Extract token from cookie or header
            token = extract_inews_token(request, credentials)
            
            if not token:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication required"
                )
            
            payload = jwt.decode(
                token, 
                settings.SECRET_KEY, 
                algorithms=[settings.ALGORITHM],
                audience="inews"
            )
            
            username = payload.get("sub")
            role = payload.get("role")
            
            # Check role hierarchy - super_admin has all permissions
            has_access = any(has_permission(role, required_role) for required_role in allowed_roles)
            
            if not has_access:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access forbidden. Required roles: {allowed_roles}"
                )
            
            return {"username": username, "role": role}
        
        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials"
            )
    
    return role_checker

async def get_inews_user_from_db(username: str):
    """Get iNEWS user data from Redis"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        user_key = f"inews:user:{username}"
        user_data = await redis_client.hgetall(user_key)
        
        if not user_data:
            return None
        
        return user_data
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def create_inews_user(
    username: str, 
    email: str, 
    password: str, 
    role: str = "user",
    invite_code: Optional[str] = None,
    referred_by: Optional[str] = None,
    display_name: Optional[str] = None
):
    """Create new iNEWS user with referral support and display_name"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # NORMALIZE: Convert username and email to lowercase
        username = username.lower().strip()
        email = email.lower().strip()
        
        # Use display_name if provided, otherwise use username
        if not display_name:
            display_name = username
        
        # Check if username exists
        user_key = f"inews:user:{username}"
        exists = await redis_client.exists(user_key)
        
        if exists:
            raise ValueError("Username already exists")
        
        # Check if email exists
        email_key = f"inews:email:{email}"
        email_exists = await redis_client.exists(email_key)
        
        if email_exists:
            raise ValueError("Email already registered")
        
        # Hash password
        hashed_password = get_password_hash(password)
        
        # Create user with creator economy + referral + profile fields
        user_data = {
            "username": username,
            "display_name": display_name,  # Preserves original casing for UI
            "email": email,
            "password": hashed_password,
            "role": role,
            "created_at": datetime.utcnow().isoformat(),
            "two_factor_enabled": "false",
            "two_factor_secret": "",
            "recovery_codes": "",
            # Creator economy fields
            "balance": "0.00",
            "total_earnings": "0.00",
            "premium_tier": "free",
            "premium_expires_at": "",
            "encrypted_nowpayments_key": "",
            "nowpayments_key_salt": "",
            # Referral fields
            "invite_code": invite_code or "",
            "invite_code_customized": "false",
            "referred_by": referred_by or "",
            # Profile fields
            "bio": "",
            "location": "",
            "website": "",
            "github": "",
            "twitter": "",
            "telegram": ""
        }
        
        await redis_client.hset(user_key, mapping=user_data)
        await redis_client.set(email_key, username)  # Email -> username mapping
        
        # Add to users list
        await redis_client.sadd("inews:users", username)
        
        return user_data
    
    finally:
        if redis_client:
            await redis_client.aclose()

# ==============================================================================
# Referral System Functions
# ==============================================================================

def generate_invite_code() -> str:
    """Generate random 8-character invite code (uppercase + digits)"""
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(8))

async def create_invite_code(username: str, custom_code: Optional[str] = None) -> str:
    """Create invite code for user (auto-generated or custom)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Generate or use custom code
        invite_code = custom_code if custom_code else generate_invite_code()
        
        # Ensure uniqueness
        while await redis_client.exists(f"inews:invite:{invite_code}"):
            if custom_code:
                raise ValueError("Custom invite code already exists")
            invite_code = generate_invite_code()
        
        # Create invite code record
        invite_data = {
            "code": invite_code,
            "owner_username": username,
            "created_at": datetime.utcnow().isoformat(),
            "uses": "0",
            "max_uses": "",  # Empty string means unlimited
            "is_active": "true"
        }
        
        await redis_client.hset(f"inews:invite:{invite_code}", mapping=invite_data)
        
        # Update user's invite code
        user_key = f"inews:user:{username}"
        await redis_client.hset(user_key, "invite_code", invite_code)
        if custom_code:
            await redis_client.hset(user_key, "invite_code_customized", "true")
        
        return invite_code
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_invite_code(code: str) -> Optional[Dict]:
    """Get invite code details"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        invite_data = await redis_client.hgetall(f"inews:invite:{code}")
        
        if not invite_data:
            return None
        
        return invite_data
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def increment_invite_use(code: str) -> None:
    """Increment invite code usage count"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        await redis_client.hincrby(f"inews:invite:{code}", "uses", 1)
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_registration_mode() -> str:
    """Get registration mode: 'referral_only' or 'open_registration'"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        mode = await redis_client.get("inews:settings:registration_mode")
        return mode if mode else "referral_only"  # Default to referral-only
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def set_registration_mode(mode: str) -> None:
    """Set registration mode: 'referral_only' or 'open_registration'"""
    redis_client = None
    try:
        if mode not in ["referral_only", "open_registration"]:
            raise ValueError("Invalid registration mode")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        await redis_client.set("inews:settings:registration_mode", mode)
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_referral_stats(username: str) -> Dict:
    """Get referral statistics for a user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get user's invite code
        user_data = await redis_client.hgetall(f"inews:user:{username}")
        invite_code = user_data.get("invite_code", "")
        
        if not invite_code:
            return {
                "invite_code": "",
                "total_referrals": 0,
                "referrals": []
            }
        
        # Get invite code stats
        invite_data = await redis_client.hgetall(f"inews:invite:{invite_code}")
        total_uses = int(invite_data.get("uses", 0))
        
        # Find all users referred by this user
        all_users = await redis_client.smembers("inews:users")
        referrals = []
        
        for referred_username in all_users:
            referred_user = await redis_client.hgetall(f"inews:user:{referred_username}")
            if referred_user.get("referred_by") == username:
                referrals.append({
                    "username": referred_username,
                    "created_at": referred_user.get("created_at", "")
                })
        
        return {
            "invite_code": invite_code,
            "total_referrals": len(referrals),
            "referrals": referrals
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

# ==============================================================================
# 2FA-Protected Account Security Functions
# ==============================================================================

async def change_password_with_2fa(
    username: str,
    current_password: str,
    new_password: str,
    two_fa_code: str
) -> bool:
    """Change password with 2FA verification - SECURITY CRITICAL"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Normalize username
        username = username.lower().strip()
        
        # Get user data
        user_key = f"inews:user:{username}"
        user_data = await redis_client.hgetall(user_key)
        
        if not user_data:
            raise ValueError("User not found")
        
        # Verify current password
        if not verify_password(current_password, user_data.get("password", "")):
            raise ValueError("Current password is incorrect")
        
        # Verify 2FA if enabled
        if user_data.get("two_factor_enabled") == "true":
            if not verify_2fa_code(
                user_data.get("two_factor_secret", ""),
                two_fa_code,
                user_data.get("recovery_codes", "")
            ):
                raise ValueError("Invalid 2FA code")
        
        # Hash and update new password
        new_hashed_password = get_password_hash(new_password)
        await redis_client.hset(user_key, "password", new_hashed_password)
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def change_username_with_2fa(
    current_username: str,
    new_username: str,
    password: str,
    two_fa_code: str
) -> Dict:
    """Change username with 2FA verification and uniqueness check - SECURITY CRITICAL"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Normalize usernames
        current_username = current_username.lower().strip()
        new_username = new_username.lower().strip()
        
        # Get current user data
        current_user_key = f"inews:user:{current_username}"
        user_data = await redis_client.hgetall(current_user_key)
        
        if not user_data:
            raise ValueError("User not found")
        
        # Verify password
        if not verify_password(password, user_data.get("password", "")):
            raise ValueError("Password is incorrect")
        
        # Verify 2FA if enabled
        if user_data.get("two_factor_enabled") == "true":
            if not verify_2fa_code(
                user_data.get("two_factor_secret", ""),
                two_fa_code,
                user_data.get("recovery_codes", "")
            ):
                raise ValueError("Invalid 2FA code")
        
        # Check if new username already exists (UNIQUENESS CHECK)
        new_user_key = f"inews:user:{new_username}"
        exists = await redis_client.exists(new_user_key)
        
        if exists:
            raise ValueError("Username already taken")
        
        # Create new user record with same data
        await redis_client.hset(new_user_key, mapping=user_data)
        await redis_client.hset(new_user_key, "username", new_username)
        
        # Update email mapping to point to new username
        email = user_data.get("email", "")
        if email:
            await redis_client.set(f"inews:email:{email}", new_username)
        
        # Update users set
        await redis_client.srem("inews:users", current_username)
        await redis_client.sadd("inews:users", new_username)
        
        # Delete old user record
        await redis_client.delete(current_user_key)
        
        return {
            "old_username": current_username,
            "new_username": new_username,
            "success": True
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def recover_account_with_2fa(
    email: str,
    two_fa_code: str
) -> Dict:
    """Recover account access with email + 2FA verification"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Normalize email
        email = email.lower().strip()
        
        # Get username from email mapping
        email_key = f"inews:email:{email}"
        username = await redis_client.get(email_key)
        
        if not username:
            raise ValueError("Email not found")
        
        # Get user data
        user_key = f"inews:user:{username}"
        user_data = await redis_client.hgetall(user_key)
        
        if not user_data:
            raise ValueError("Account not found")
        
        # Verify 2FA
        if user_data.get("two_factor_enabled") != "true":
            raise ValueError("2FA not enabled on this account")
        
        if not verify_2fa_code(
            user_data.get("two_factor_secret", ""),
            two_fa_code,
            user_data.get("recovery_codes", "")
        ):
            raise ValueError("Invalid 2FA code")
        
        # Return account info for recovery
        return {
            "username": username,
            "email": email,
            "verified": True,
            "two_factor_enabled": True
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()
