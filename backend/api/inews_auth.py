"""
iNEWS Authentication API
Register, Login, 2FA Setup for iNEWS platform
"""
from fastapi import APIRouter, HTTPException, status, Depends, Response, Request
from pydantic import BaseModel, EmailStr
from typing import Optional
import pyotp
import secrets
import redis.asyncio as redis
from datetime import datetime
from config import settings

from news.auth import (
    create_access_token, 
    get_password_hash, 
    verify_password,
    verify_2fa_code,
    create_inews_user,
    get_inews_user_from_db,
    get_current_inews_user,
    require_inews_role,
    get_redis_url,
    # Referral system functions
    generate_invite_code,
    create_invite_code,
    get_invite_code,
    increment_invite_use,
    get_registration_mode,
    set_registration_mode,
    get_referral_stats,
    # Security functions
    change_password_with_2fa,
    change_username_with_2fa,
    recover_account_with_2fa
)

router = APIRouter(prefix="/api/inews/auth", tags=["iNEWS Auth"])

# Request/Response Models
class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str
    invite_code: Optional[str] = None  # Referral code (required in referral-only mode)

class LoginRequest(BaseModel):
    username: str
    password: str
    two_factor_code: Optional[str] = None

class Setup2FARequest(BaseModel):
    password: str

class Enable2FARequest(BaseModel):
    code: str

class AuthResponse(BaseModel):
    success: bool
    message: str
    token: Optional[str] = None
    requires_2fa: Optional[bool] = None
    user: Optional[dict] = None

class ValidateInviteRequest(BaseModel):
    invite_code: str

# Endpoints

@router.post("/validate-invite")
async def validate_invite_code(request: ValidateInviteRequest):
    """
    Validate an invite code without registering
    Returns success if code is valid and can be used
    """
    try:
        # Check registration mode
        registration_mode = await get_registration_mode()
        
        # If open registration and no code provided
        if registration_mode == "open_registration" and not request.invite_code:
            return {
                "valid": True,
                "message": "Open registration - no invite code required",
                "required": False
            }
        
        # Validate invite code
        if not request.invite_code or len(request.invite_code.strip()) == 0:
            if registration_mode == "referral_only":
                raise HTTPException(400, "Invite code required. iNEWS is currently in invite-only mode.")
            return {"valid": True, "required": False}
        
        # Get invite code details
        invite = await get_invite_code(request.invite_code)
        if not invite:
            raise HTTPException(400, "Invalid invite code")
        
        if invite.get("is_active") != "true":
            raise HTTPException(400, "This invite code is no longer active")
        
        # Check max uses
        max_uses = invite.get("max_uses", "")
        if max_uses and max_uses.strip():
            current_uses = int(invite.get("uses", 0))
            if current_uses >= int(max_uses):
                raise HTTPException(400, "This invite code has reached its maximum uses")
        
        # Return success with referrer info
        return {
            "valid": True,
            "message": "Invite code is valid",
            "required": registration_mode == "referral_only",
            "referred_by": invite.get("owner_username"),
            "code": request.invite_code
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Validation error: {str(e)}")

@router.post("/register")
async def register(request: RegisterRequest):
    """
    Step 1: Register new iNEWS user and generate 2FA QR code
    Returns QR code and recovery codes for mandatory 2FA setup
    
    Supports referral system:
    - In referral-only mode: invite_code is required
    - In open registration mode: invite_code is optional
    """
    import qrcode
    import io
    import base64
    import json as json_module
    
    try:
        # NORMALIZE: Strip whitespace and convert username to lowercase for storage
        # Store original casing as display_name for UI
        display_name = request.username.strip()
        username = display_name.lower()
        email = request.email.strip().lower()
        
        # Validate username/email
        if len(username) < 3:
            raise HTTPException(400, "Username must be at least 3 characters")
        
        # Check for spaces in username
        if ' ' in username:
            raise HTTPException(400, "Username cannot contain spaces")
        
        if len(request.password) < 6:
            raise HTTPException(400, "Password must be at least 6 characters")
        
        # Check registration mode
        registration_mode = await get_registration_mode()
        referred_by = None
        
        # Validate invite code if required
        if registration_mode == "referral_only":
            if not request.invite_code:
                raise HTTPException(400, "Invite code required. iNEWS is currently in invite-only mode.")
            
            # Validate invite code
            invite = await get_invite_code(request.invite_code)
            if not invite:
                raise HTTPException(400, "Invalid invite code")
            
            if invite.get("is_active") != "true":
                raise HTTPException(400, "This invite code is no longer active")
            
            # Check max uses
            max_uses = invite.get("max_uses", "")
            if max_uses and max_uses.strip():
                current_uses = int(invite.get("uses", 0))
                if current_uses >= int(max_uses):
                    raise HTTPException(400, "This invite code has reached its maximum uses")
            
            referred_by = invite.get("owner_username")
        
        elif request.invite_code:
            # Open registration mode but user provided invite code (optional)
            invite = await get_invite_code(request.invite_code)
            if invite and invite.get("is_active") == "true":
                referred_by = invite.get("owner_username")
        
        # Check if user already exists (using normalized username)
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            existing = await redis_client.exists(f"inews:user:{username}")
            if existing:
                raise HTTPException(400, "Username already exists")
            
            # Also check email
            email_key = f"inews:email:{email}"
            email_exists = await redis_client.exists(email_key)
            if email_exists:
                raise HTTPException(400, "Email already registered")
        finally:
            await redis_client.aclose()
        
        # Generate 2FA secret
        secret = pyotp.random_base32()
        
        # Generate recovery codes (8 codes)
        recovery_codes = [secrets.token_hex(4).upper() for _ in range(8)]
        
        # Generate QR code
        totp = pyotp.TOTP(secret)
        provisioning_uri = totp.provisioning_uri(
            name=username,
            issuer_name="iNEWS"
        )
        
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(provisioning_uri)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        qr_code_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        # Create temporary token (expires in 10 minutes)
        from datetime import timedelta
        temp_token = create_access_token(
            {"sub": username, "temp": True, "purpose": "2fa_setup"},
            expires_delta=timedelta(minutes=10)
        )
        
        # Store temporary registration data in Redis
        temp_data = {
            "username": username,
            "display_name": display_name,  # Store original casing
            "email": email,
            "password": get_password_hash(request.password),
            "secret": secret,
            "recovery_codes": json_module.dumps(recovery_codes),
            "role": "user",
            "referred_by": referred_by or "",  # Store referrer
            "invite_code_to_increment": request.invite_code or ""  # Store for incrementing later
        }
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            # Store with 10-minute expiry
            await redis_client.setex(
                f"inews:temp_registration:{username}",
                600,  # 10 minutes
                json_module.dumps(temp_data)
            )
        finally:
            await redis_client.aclose()
        
        return {
            "qr_code": f"data:image/png;base64,{qr_code_base64}",
            "secret": secret,
            "recovery_codes": recovery_codes,
            "temp_token": temp_token
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Registration failed: {str(e)}")

class Verify2FARequest(BaseModel):
    temp_token: str
    totp_code: str

@router.post("/register/verify-2fa")
async def verify_2fa_registration(request: Verify2FARequest, response: Response):
    """
    Step 2: Verify 2FA code and complete registration
    Sets HttpOnly secure cookie for authentication
    """
    import json as json_module
    from jose import jwt, JWTError
    from config import settings
    
    try:
        # Decode temp token
        try:
            payload = jwt.decode(
                request.temp_token, 
                settings.SECRET_KEY, 
                algorithms=["HS256"],
                audience="inews"  # CRITICAL: Must match the audience set when creating the token
            )
            if not payload.get("temp") or payload.get("purpose") != "2fa_setup":
                raise HTTPException(401, "Invalid token")
            username = payload.get("sub")
        except JWTError as e:
            raise HTTPException(401, f"Invalid or expired token: {str(e)}")
        
        # Get temp registration data
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            temp_data_str = await redis_client.get(f"inews:temp_registration:{username}")
            if not temp_data_str:
                raise HTTPException(400, "Registration session expired. Please start again.")
            
            temp_data = json_module.loads(temp_data_str)
        finally:
            await redis_client.aclose()
        
        # Verify 2FA code (with 2-window tolerance for time drift = ±60 seconds)
        totp = pyotp.TOTP(temp_data["secret"])
        if not totp.verify(request.totp_code, valid_window=2):
            # Try to provide helpful error message
            raise HTTPException(401, "Invalid 2FA code. Make sure your device time is synchronized and you're using the latest code from your authenticator app.")
        
        # Generate unique invite code for new user
        new_user_invite_code = generate_invite_code()
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            # Ensure uniqueness
            while await redis_client.exists(f"inews:invite:{new_user_invite_code}"):
                new_user_invite_code = generate_invite_code()
        finally:
            await redis_client.aclose()
        
        # Create the actual user with creator economy + referral fields
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            user_key = f"inews:user:{username}"
            await redis_client.hset(user_key, mapping={
                "username": temp_data["username"],
                "display_name": temp_data["display_name"],  # Preserve original casing
                "email": temp_data["email"],
                "password": temp_data["password"],
                "role": temp_data["role"],
                "two_factor_enabled": "true",
                "two_factor_secret": temp_data["secret"],
                "recovery_codes": temp_data["recovery_codes"],
                "created_at": datetime.utcnow().isoformat(),
                # Creator economy fields (deprecated - use atomic balance system)
                "balance": "0.00",
                "total_earnings": "0.00",
                "premium_tier": "free",
                "premium_expires_at": "",
                "encrypted_nowpayments_key": "",
                "nowpayments_key_salt": "",
                # Referral fields
                "invite_code": new_user_invite_code,
                "invite_code_customized": "false",
                "referred_by": temp_data.get("referred_by", "")
            })
            
            # 💰 CRITICAL: Initialize atomic USDx balance system
            from news.atomic_balance import USDxCreatorBalanceManager
            balance_manager = USDxCreatorBalanceManager(redis_client)
            success, new_balance, tx_id = await balance_manager.add_balance(
                user_id=username,
                amount=0.00,
                description="Account initialization",
                transaction_type="initialization"
            )
            if not success:
                print(f"⚠️ Warning: Failed to initialize balance for {username}")
            
            # Create invite code record for new user
            await redis_client.hset(f"inews:invite:{new_user_invite_code}", mapping={
                "code": new_user_invite_code,
                "owner_username": username,
                "created_at": datetime.utcnow().isoformat(),
                "uses": "0",
                "max_uses": "",
                "is_active": "true"
            })
            
            # Increment referrer's invite code usage
            if temp_data.get("invite_code_to_increment"):
                await redis_client.hincrby(f"inews:invite:{temp_data['invite_code_to_increment']}", "uses", 1)
            
            # Add user to global users set
            await redis_client.sadd("inews:users", username)
            
            # Add email -> username mapping
            await redis_client.set(f"inews:email:{temp_data['email']}", username)
            
            # Delete temp registration data
            await redis_client.delete(f"inews:temp_registration:{username}")
        finally:
            await redis_client.aclose()
        
        # Auto-follow @interchained so feed isn't empty for new users
        try:
            from news.profiles import CreatorProfileManager
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            try:
                profile_manager = CreatorProfileManager(redis_client)
                await profile_manager.follow_user(username, "interchained")
                print(f"✅ New user {username} auto-followed @interchained")
            finally:
                await redis_client.aclose()
        except Exception as follow_error:
            # Log error but don't fail registration
            print(f"⚠️ Auto-follow failed for {username}: {follow_error}")
        
        # Initialize welcome quest for new user
        from news.quests import initialize_quest
        from fastapi import Request as FastAPIRequest
        
        # Get IP address for anti-abuse tracking
        # Note: This is a placeholder - actual implementation needs request object
        ip_address = "127.0.0.1"  # Will be properly captured from request in quest endpoints
        
        try:
            await initialize_quest(username, temp_data["email"], ip_address)
        except Exception as quest_error:
            # Log error but don't fail registration
            print(f"⚠️ Quest initialization failed for {username}: {quest_error}")
        
        # Send welcome email with quest bonus information
        from utils.email_sender import email_sender
        try:
            quest_url = "https://inews.app/news/quest"
            await email_sender.send_welcome_email(
                to_email=temp_data["email"],
                username=username,
                quest_url=quest_url,
                bonus_amount="20.74"
            )
        except Exception as email_error:
            # Log error but don't fail registration
            print(f"⚠️ Welcome email failed for {username}: {email_error}")
        
        # Create access token
        access_token = create_access_token({"sub": username, "role": temp_data["role"]})
        
        # Set HttpOnly cookie (secure, prevents XSS)
        # Environment-aware settings for production cross-origin support
        cookie_params = {
            "key": "inews_access",
            "value": access_token,
            "httponly": True,
            "secure": settings.COOKIE_SECURE,  # True in production (HTTPS)
            "samesite": settings.COOKIE_SAMESITE,  # "none" for production cross-origin
            "max_age": 86400,
            "path": "/"
        }
        
        # Add domain for production (allows subdomain sharing)
        if settings.COOKIE_DOMAIN:
            cookie_params["domain"] = settings.COOKIE_DOMAIN
        
        response.set_cookie(**cookie_params)
        
        return {
            "access_token": access_token,
            "user": {
                "username": temp_data["username"],
                "email": temp_data["email"],
                "role": temp_data["role"],
                "two_factor_enabled": True
            },
            "redirect_to_quest": True  # Signal frontend to redirect to quest page
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Verification failed: {str(e)}")

@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest, response: Response):
    """
    Login to iNEWS with 2FA support
    Sets HttpOnly secure cookie + returns token (backward compatible)
    """
    try:
        # NORMALIZE: Convert username to lowercase for case-insensitive login
        username_normalized = request.username.lower().strip()
        
        # Get user
        user = await get_inews_user_from_db(username_normalized)
        
        if not user:
            raise HTTPException(401, "Invalid username or password")
        
        # Verify password
        if not verify_password(request.password, user["password"]):
            raise HTTPException(401, "Invalid username or password")
        
        # Check if 2FA is enabled
        two_factor_enabled = user.get("two_factor_enabled") == "true"
        
        if two_factor_enabled:
            # Require 2FA code
            if not request.two_factor_code:
                return AuthResponse(
                    success=False,
                    message="2FA code required",
                    requires_2fa=True
                )
            
            # Verify 2FA code
            two_factor_secret = user.get("two_factor_secret", "")
            recovery_codes = user.get("recovery_codes", "")
            
            if not verify_2fa_code(two_factor_secret, request.two_factor_code, recovery_codes):
                raise HTTPException(401, "Invalid 2FA code")
            
            # If recovery code was used, remove it
            if recovery_codes and request.two_factor_code in recovery_codes:
                import json as json_module
                codes_list = json_module.loads(recovery_codes)
                codes_list.remove(request.two_factor_code)
                
                # Update recovery codes in DB
                redis_client_temp = None
                try:
                    redis_client_temp = await redis.from_url(get_redis_url(), decode_responses=True)
                    await redis_client_temp.hset(
                        f"inews:user:{request.username}",
                        "recovery_codes",
                        json_module.dumps(codes_list)
                    )
                finally:
                    if redis_client_temp:
                        await redis_client_temp.aclose()
        
        # Create access token
        token = create_access_token({"sub": username_normalized, "role": user["role"]})
        
        # Set HttpOnly cookie (secure, prevents XSS)
        # Environment-aware settings for production cross-origin support
        cookie_params = {
            "key": "inews_access",
            "value": token,
            "httponly": True,
            "secure": settings.COOKIE_SECURE,  # True in production (HTTPS)
            "samesite": settings.COOKIE_SAMESITE,  # "none" for production cross-origin
            "max_age": 86400,
            "path": "/"
        }
        
        # Add domain for production (allows subdomain sharing)
        if settings.COOKIE_DOMAIN:
            cookie_params["domain"] = settings.COOKIE_DOMAIN
        
        response.set_cookie(**cookie_params)
        
        return AuthResponse(
            success=True,
            message="Login successful!",
            token=token,
            user={
                "username": user["username"],
                "email": user["email"],
                "role": user["role"],
                "two_factor_enabled": two_factor_enabled
            }
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Login failed: {str(e)}")

@router.post("/login/verify-2fa", response_model=AuthResponse)
async def verify_login_2fa(request: LoginRequest):
    """
    Verify 2FA code for login (separate endpoint)
    """
    try:
        # Get user
        user = await get_inews_user_from_db(request.username)
        
        if not user:
            raise HTTPException(401, "Invalid username or password")
        
        # Verify password
        if not verify_password(request.password, user["password"]):
            raise HTTPException(401, "Invalid username or password")
        
        # Verify 2FA code
        two_factor_secret = user.get("two_factor_secret", "")
        recovery_codes = user.get("recovery_codes", "")
        
        if not request.two_factor_code:
            raise HTTPException(400, "2FA code required")
        
        if not verify_2fa_code(two_factor_secret, request.two_factor_code, recovery_codes):
            raise HTTPException(401, "Invalid 2FA code")
        
        # If recovery code was used, remove it
        if recovery_codes and request.two_factor_code in recovery_codes:
            import json as json_module
            codes_list = json_module.loads(recovery_codes)
            codes_list.remove(request.two_factor_code)
            
            # Update recovery codes in DB
            redis_client_temp = None
            try:
                redis_client_temp = await redis.from_url(get_redis_url(), decode_responses=True)
                await redis_client_temp.hset(
                    f"inews:user:{request.username}",
                    "recovery_codes",
                    json_module.dumps(codes_list)
                )
            finally:
                if redis_client_temp:
                    await redis_client_temp.aclose()
        
        # Create access token
        token = create_access_token({"sub": request.username, "role": user["role"]})
        
        return AuthResponse(
            success=True,
            message="Login successful!",
            token=token,
            user={
                "username": user["username"],
                "email": user["email"],
                "role": user["role"],
                "two_factor_enabled": True
            }
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"2FA verification failed: {str(e)}")

@router.post("/2fa/setup")
async def setup_2fa(
    request: Setup2FARequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Setup 2FA - generates QR code and recovery codes
    """
    try:
        username = current_user["username"]
        
        # Verify password
        user = await get_inews_user_from_db(username)
        if not verify_password(request.password, user["password"]):
            raise HTTPException(401, "Invalid password")
        
        # Generate 2FA secret
        secret = pyotp.random_base32()
        totp = pyotp.TOTP(secret)
        
        # Generate provisioning URI for QR code
        provisioning_uri = totp.provisioning_uri(
            name=username,
            issuer_name="iNEWS"
        )
        
        # Generate recovery codes
        recovery_codes = [secrets.token_hex(4).upper() for _ in range(8)]
        
        # Store temporarily (not enabled yet)
        redis_client = None
        try:
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            
            import json as json_module
            
            # Store in temporary keys
            await redis_client.setex(
                f"inews:2fa_setup:{username}:secret",
                300,  # 5 minute expiry
                secret
            )
            await redis_client.setex(
                f"inews:2fa_setup:{username}:recovery",
                300,
                json_module.dumps(recovery_codes)
            )
        finally:
            if redis_client:
                await redis_client.aclose()
        
        return {
            "success": True,
            "secret": secret,
            "qr_code_uri": provisioning_uri,
            "recovery_codes": recovery_codes,
            "message": "Scan QR code with Google Authenticator, then verify with a code"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"2FA setup failed: {str(e)}")

@router.post("/2fa/enable")
async def enable_2fa(
    request: Enable2FARequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Enable 2FA by verifying code
    """
    try:
        username = current_user["username"]
        
        redis_client = None
        try:
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            
            # Get temporary secret
            secret = await redis_client.get(f"inews:2fa_setup:{username}:secret")
            recovery_codes_json = await redis_client.get(f"inews:2fa_setup:{username}:recovery")
            
            if not secret:
                raise HTTPException(400, "No 2FA setup in progress. Start setup first.")
            
            # Verify code
            if not verify_2fa_code(secret, request.code):
                raise HTTPException(401, "Invalid verification code")
            
            # Enable 2FA
            await redis_client.hset(
                f"inews:user:{username}",
                mapping={
                    "two_factor_enabled": "true",
                    "two_factor_secret": secret,
                    "recovery_codes": recovery_codes_json
                }
            )
            
            # Clean up temporary keys
            await redis_client.delete(f"inews:2fa_setup:{username}:secret")
            await redis_client.delete(f"inews:2fa_setup:{username}:recovery")
            
            return {
                "success": True,
                "message": "2FA enabled successfully!"
            }
        
        finally:
            if redis_client:
                await redis_client.aclose()
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to enable 2FA: {str(e)}")

@router.post("/2fa/disable")
async def disable_2fa(
    request: Setup2FARequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Disable 2FA with password verification
    """
    try:
        username = current_user["username"]
        
        # Verify password
        user = await get_inews_user_from_db(username)
        if not verify_password(request.password, user["password"]):
            raise HTTPException(401, "Invalid password")
        
        # Disable 2FA
        redis_client = None
        try:
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            await redis_client.hset(
                f"inews:user:{username}",
                mapping={
                    "two_factor_enabled": "false",
                    "two_factor_secret": "",
                    "recovery_codes": ""
                }
            )
        finally:
            if redis_client:
                await redis_client.aclose()
        
        return {
            "success": True,
            "message": "2FA disabled successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to disable 2FA: {str(e)}")

@router.get("/me")
async def get_current_user_info(current_user: dict = Depends(get_current_inews_user)):
    """Get current user info"""
    user = await get_inews_user_from_db(current_user["username"])
    
    if not user:
        raise HTTPException(404, "User not found")
    
    # Check premium status
    redis_client = None
    is_premium = False
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        sub_key = f"inews:subscription:{user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if sub_data:
            is_active = sub_data.get("is_active", "false") == "true"
            end_date_str = sub_data.get("end_date", "")
            
            if is_active and end_date_str:
                try:
                    end_date = datetime.fromisoformat(end_date_str)
                    if end_date > datetime.utcnow():
                        is_premium = True
                except Exception:
                    pass
    finally:
        if redis_client:
            await redis_client.aclose()
    
    return {
        "success": True,
        "user": {
            "username": user["username"],
            "email": user["email"],
            "role": user["role"],
            "is_premium": is_premium,
            "two_factor_enabled": user.get("two_factor_enabled", "false") == "true",
            "created_at": user.get("created_at", "")
        }
    }

@router.get("/subscription-status")
async def get_subscription_status(
    current_user: dict = Depends(get_current_inews_user)
):
    """Check if current user has active premium subscription"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check for active subscription
        sub_key = f"inews:subscription:{current_user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        
        is_premium = False
        tier = None
        end_date = None
        
        if sub_data:
            is_active = sub_data.get("is_active", "false") == "true"
            tier = sub_data.get("tier", "")
            end_date_str = sub_data.get("end_date", "")
            
            if is_active and tier and end_date_str:
                try:
                    end_date = datetime.fromisoformat(end_date_str)
                    if end_date > datetime.utcnow():
                        is_premium = True
                except Exception:
                    pass
        
        return {
            "success": True,
            "is_premium": is_premium,
            "tier": tier if is_premium else None,
            "end_date": end_date.isoformat() if is_premium and end_date else None
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to check subscription: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

# ==============================================================================
# Referral & Registration Mode Endpoints
# ==============================================================================

@router.get("/registration-mode")
async def get_current_registration_mode():
    """Get current registration mode (referral_only or open_registration)"""
    try:
        mode = await get_registration_mode()
        return {
            "success": True,
            "mode": mode,
            "referral_only": mode == "referral_only"
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to get registration mode: {str(e)}")

class SetRegistrationModeRequest(BaseModel):
    mode: str  # "referral_only" or "open_registration"

@router.post("/registration-mode")
async def update_registration_mode(
    request: SetRegistrationModeRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Set registration mode (admin only)"""
    try:
        if request.mode not in ["referral_only", "open_registration"]:
            raise HTTPException(400, "Invalid mode. Must be 'referral_only' or 'open_registration'")
        
        await set_registration_mode(request.mode)
        
        return {
            "success": True,
            "message": f"Registration mode updated to: {request.mode}",
            "mode": request.mode
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to update registration mode: {str(e)}")

@router.get("/referral-stats")
async def get_user_referral_stats(current_user: dict = Depends(get_current_inews_user)):
    """Get current user's referral statistics"""
    try:
        stats = await get_referral_stats(current_user["username"])
        
        return {
            "success": True,
            "invite_code": stats["invite_code"],
            "total_referrals": stats["total_referrals"],
            "referrals": stats["referrals"],
            "referral_link": f"https://inews.app/register?invite={stats['invite_code']}" if stats["invite_code"] else None
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to get referral stats: {str(e)}")

class ValidateInviteRequest(BaseModel):
    code: str

@router.post("/validate-invite")
async def validate_invite_code(request: ValidateInviteRequest):
    """Validate an invite code (public endpoint for registration page)"""
    try:
        invite = await get_invite_code(request.code)
        
        if not invite:
            return {
                "valid": False,
                "message": "Invalid invite code"
            }
        
        if invite.get("is_active") != "true":
            return {
                "valid": False,
                "message": "This invite code is no longer active"
            }
        
        # Check max uses
        max_uses = invite.get("max_uses", "")
        if max_uses and max_uses.strip():
            current_uses = int(invite.get("uses", 0))
            if current_uses >= int(max_uses):
                return {
                    "valid": False,
                    "message": "This invite code has reached its maximum uses"
                }
        
        return {
            "valid": True,
            "message": "Valid invite code",
            "invited_by": invite.get("owner_username", "")
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to validate invite code: {str(e)}")

# ==============================================================================
# 2FA-Protected Security Endpoints
# ==============================================================================

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    two_fa_code: str

@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Change password with 2FA verification - SECURITY CRITICAL"""
    try:
        if len(request.new_password) < 6:
            raise HTTPException(400, "New password must be at least 6 characters")
        
        if request.current_password == request.new_password:
            raise HTTPException(400, "New password must be different from current password")
        
        success = await change_password_with_2fa(
            username=current_user["username"],
            current_password=request.current_password,
            new_password=request.new_password,
            two_fa_code=request.two_fa_code
        )
        
        if success:
            return {
                "success": True,
                "message": "Password changed successfully"
            }
        else:
            raise HTTPException(500, "Failed to change password")
    
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, f"Password change failed: {str(e)}")

class ChangeUsernameRequest(BaseModel):
    new_username: str
    password: str
    two_fa_code: str

@router.post("/change-username")
async def change_username(
    request: ChangeUsernameRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Change username with 2FA verification and uniqueness check - SECURITY CRITICAL"""
    try:
        if len(request.new_username) < 3:
            raise HTTPException(400, "New username must be at least 3 characters")
        
        if request.new_username.lower() == current_user["username"].lower():
            raise HTTPException(400, "New username must be different from current username")
        
        result = await change_username_with_2fa(
            current_username=current_user["username"],
            new_username=request.new_username,
            password=request.password,
            two_fa_code=request.two_fa_code
        )
        
        if result["success"]:
            # Generate new token with new username
            new_token = create_access_token({
                "sub": result["new_username"],
                "role": current_user["role"]
            })
            
            return {
                "success": True,
                "message": "Username changed successfully",
                "new_username": result["new_username"],
                "token": new_token
            }
        else:
            raise HTTPException(500, "Failed to change username")
    
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, f"Username change failed: {str(e)}")

class RecoverAccountRequest(BaseModel):
    email: EmailStr
    two_fa_code: str

@router.post("/recover-account")
async def recover_account(request: RecoverAccountRequest):
    """Recover account access with email + 2FA verification - PUBLIC ENDPOINT"""
    try:
        result = await recover_account_with_2fa(
            email=request.email,
            two_fa_code=request.two_fa_code
        )
        
        if result["verified"]:
            return {
                "success": True,
                "message": "Account verified successfully",
                "username": result["username"],
                "email": result["email"]
            }
        else:
            raise HTTPException(401, "Account verification failed")
    
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(500, f"Account recovery failed: {str(e)}")

# ========== FORGOT PASSWORD FLOW ==========

class VerifyUsernameRequest(BaseModel):
    username: str

@router.post("/verify-username")
async def verify_username(request: VerifyUsernameRequest):
    """Step 1: Verify username exists - PUBLIC ENDPOINT"""
    try:
        user = await get_inews_user_from_db(request.username)
        if not user:
            raise HTTPException(404, "Username not found")
        
        return {
            "success": True,
            "message": "Username verified"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Verification failed: {str(e)}")

class Verify2FARecoveryRequest(BaseModel):
    username: str
    two_factor_code: str

@router.post("/verify-2fa-recovery")
async def verify_2fa_recovery(request: Verify2FARecoveryRequest):
    """Step 2: Verify 2FA code or recovery code - PUBLIC ENDPOINT"""
    try:
        user = await get_inews_user_from_db(request.username)
        if not user:
            raise HTTPException(404, "User not found")
        
        two_factor_secret = user.get("two_factor_secret", "")
        recovery_codes = user.get("recovery_codes", "")
        
        if not verify_2fa_code(two_factor_secret, request.two_factor_code, recovery_codes):
            raise HTTPException(401, "Invalid 2FA code or recovery code")
        
        return {
            "success": True,
            "message": "2FA verified"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"2FA verification failed: {str(e)}")

class ResetPasswordRequest(BaseModel):
    username: str
    two_factor_code: str
    new_password: str

@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Step 3: Reset password after 2FA verification - PUBLIC ENDPOINT"""
    try:
        if len(request.new_password) < 8:
            raise HTTPException(400, "Password must be at least 8 characters")
        
        user = await get_inews_user_from_db(request.username)
        if not user:
            raise HTTPException(404, "User not found")
        
        # Verify 2FA one more time
        two_factor_secret = user.get("two_factor_secret", "")
        recovery_codes = user.get("recovery_codes", "")
        
        if not verify_2fa_code(two_factor_secret, request.two_factor_code, recovery_codes):
            raise HTTPException(401, "Invalid 2FA code")
        
        # Update password
        redis_client = None
        try:
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            await redis_client.hset(
                f"inews:user:{request.username}",
                "password",
                get_password_hash(request.new_password)
            )
            
            # If recovery code was used, remove it
            if recovery_codes and request.two_factor_code in recovery_codes:
                import json as json_module
                codes_list = json_module.loads(recovery_codes)
                codes_list.remove(request.two_factor_code)
                await redis_client.hset(
                    f"inews:user:{request.username}",
                    "recovery_codes",
                    json_module.dumps(codes_list)
                )
        finally:
            if redis_client:
                await redis_client.aclose()
        
        return {
            "success": True,
            "message": "Password reset successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Password reset failed: {str(e)}")

class UpdateProfileRequest(BaseModel):
    bio: Optional[str] = None
    location: Optional[str] = None
    website: Optional[str] = None
    github: Optional[str] = None
    twitter: Optional[str] = None
    telegram: Optional[str] = None

@router.put("/profile")
async def update_profile(
    profile: UpdateProfileRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Update user profile information"""
    try:
        redis_client = None
        try:
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            user_key = f"inews:user:{current_user['username']}"
            
            # Build update dict (only include fields that were provided)
            updates = {}
            if profile.bio is not None:
                updates["bio"] = profile.bio[:500]  # Max 500 chars
            if profile.location is not None:
                updates["location"] = profile.location[:100]
            if profile.website is not None:
                updates["website"] = profile.website[:200]
            if profile.github is not None:
                updates["github"] = profile.github[:100]
            if profile.twitter is not None:
                updates["twitter"] = profile.twitter[:100]
            if profile.telegram is not None:
                updates["telegram"] = profile.telegram[:100]
            
            # Update fields in Redis
            if updates:
                await redis_client.hset(user_key, mapping=updates)
            
            # Get updated user data
            updated_user = await redis_client.hgetall(user_key)
            
            return {
                "success": True,
                "message": "Profile updated successfully",
                "profile": {
                    "bio": updated_user.get("bio", ""),
                    "location": updated_user.get("location", ""),
                    "website": updated_user.get("website", ""),
                    "github": updated_user.get("github", ""),
                    "twitter": updated_user.get("twitter", ""),
                    "telegram": updated_user.get("telegram", "")
                }
            }
        finally:
            if redis_client:
                await redis_client.aclose()
    except Exception as e:
        raise HTTPException(500, f"Profile update failed: {str(e)}")

@router.post("/logout")
async def logout(response: Response):
    """
    Logout user by clearing HttpOnly cookie
    """
    # Environment-aware settings (must match login cookie)
    cookie_params = {
        "key": "inews_access",
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "path": "/"
    }
    
    # Add domain if set (must match login cookie)
    if settings.COOKIE_DOMAIN:
        cookie_params["domain"] = settings.COOKIE_DOMAIN
    
    response.delete_cookie(**cookie_params)
    
    return {
        "success": True,
        "message": "Logged out successfully"
    }

@router.get("/health")
async def inews_health_check():
    """
    iNEWS service health check endpoint
    Returns status and timestamp for monitoring
    """
    redis_client = None
    engine_healthy = False
    
    try:
        redis_url = get_redis_url()
        redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
        await redis_client.ping()
        engine_healthy = True
    except Exception:
        engine_healthy = False
    finally:
        if redis_client:
            await redis_client.aclose()
    
    return {
        "status": "healthy" if engine_healthy else "degraded",
        "service": "iNEWS",
        "engine": "connected" if engine_healthy else "disconnected",
        "timestamp": datetime.utcnow().isoformat()
    }
