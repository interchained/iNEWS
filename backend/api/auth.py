from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from models import UserCreate, UserLogin, Token, User, InviteCode
from auth import get_password_hash, verify_password, create_access_token, get_current_user
from database import RedisDB
from datetime import datetime
import uuid
import secrets
import string
import pyotp
import qrcode
import io
import base64
import json

router = APIRouter()

def generate_invite_code() -> str:
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(8))

@router.post("/register", response_model=dict)
async def register(user_data: UserCreate, request: Request):
    from models import Subscription
    db = RedisDB(request.app.state.redis)
    
    # Normalize username and email to lowercase for uniqueness checks
    normalized_username = user_data.username.lower()
    normalized_email = user_data.email.lower()
    
    # Check username uniqueness
    existing_user = await db.get_user(normalized_username)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    # Check email uniqueness (iterate through all users)
    all_users = await db.redis.smembers("users")
    for username in all_users:
        user = await db.get_user(username)
        if user and user.email.lower() == normalized_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address is already registered"
            )
    
    # Check if user has either referral_code OR subscription_token
    if not user_data.referral_code and not user_data.subscription_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either a referral code or subscription purchase token is required to register."
        )
    
    referred_by = None
    subscription_data = None
    
    # Handle subscription token (bypass invite requirement)
    if user_data.subscription_token:
        purchase = await db.get_public_subscription_purchase(user_data.subscription_token)
        if not purchase:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid subscription token"
            )
        if purchase.used:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This subscription token has already been used"
            )
        if purchase.payment_status != "finished" and purchase.payment_status != "paid":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subscription payment is not completed. Please complete payment before registering."
            )
        
        # Store subscription data to activate after user creation
        subscription_data = purchase
        
        # Assign admin as referrer for public subscriptions (admin gets 10% bonus)
        all_users = await db.redis.smembers("users")
        for username in all_users:
            potential_admin = await db.get_user(username)
            if potential_admin and potential_admin.role == "super_admin":
                referred_by = potential_admin.username
                # Also increment admin's invite code usage for tracking
                admin_invite = await db.get_invite_code(potential_admin.invite_code)
                if admin_invite:
                    await db.increment_invite_use(potential_admin.invite_code)
                break
    
    # Handle referral code (traditional invite-only)
    if user_data.referral_code and not user_data.subscription_token:
        invite = await db.get_invite_code(user_data.referral_code)
        if not invite:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid referral code"
            )
        if not invite.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Referral code is no longer active"
            )
        if invite.max_uses and invite.uses >= invite.max_uses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Referral code has reached maximum uses"
            )
        
        referred_by = invite.owner_username
        await db.increment_invite_use(user_data.referral_code)
    
    new_invite_code = generate_invite_code()
    while await db.get_invite_code(new_invite_code):
        new_invite_code = generate_invite_code()
    
    user = User(
        username=normalized_username,  # Normalized lowercase for storage
        display_name=user_data.username,  # Case-sensitive display name for UI
        email=normalized_email,  # Normalized lowercase for uniqueness
        role=user_data.role,
        hashed_password=get_password_hash(user_data.password),
        created_at=datetime.utcnow().isoformat(),
        is_active=True,
        invite_code=new_invite_code,
        referred_by=referred_by
    )
    
    await db.create_user(user)
    
    invite = InviteCode(
        code=new_invite_code,
        owner_username=user.username,
        created_at=datetime.utcnow().isoformat(),
        uses=0,
        is_active=True
    )
    await db.create_invite_code(invite)
    
    # If registered with subscription token, activate subscription
    if subscription_data:
        import uuid
        from datetime import timedelta
        
        start_date = datetime.utcnow()
        end_date = start_date + timedelta(days=subscription_data.duration_days)
        
        # Use wallet_address from registration form if provided, otherwise use from subscription purchase
        wallet_address = user_data.wallet_address if user_data.wallet_address else subscription_data.wallet_address
        
        subscription = Subscription(
            id=str(uuid.uuid4()),
            username=user.username,
            tier_id=subscription_data.tier_id,
            tier_name=subscription_data.tier_name,
            start_date=start_date.isoformat(),
            end_date=end_date.isoformat(),
            is_active=True,
            invoice_id=subscription_data.invoice_id,
            wallet_address=wallet_address,
            created_at=datetime.utcnow().isoformat()
        )
        
        await db.create_subscription(subscription)
        await db.mark_public_subscription_used(user_data.subscription_token, user.username)
        
        # Auto-provision managed VPS node if conditions are met
        vps_provisioned = False
        if wallet_address:
            try:
                tier = await db.get_subscription_tier(subscription_data.tier_id)
                if tier and tier.managed_nodes_limit > 0:
                    # Check if custom image is configured
                    from utils.cloud_init_template import get_contabo_image_id, generate_cloud_init_script, get_api_url
                    from utils.contabo_client import ContaboClient
                    from models import ManagedNode, ManagedNodeStatus
                    
                    custom_image_id = await get_contabo_image_id(db)
                    if custom_image_id:
                        managed_node_id = str(uuid.uuid4())
                        product_id = tier.default_product_id or "V91"
                        
                        cloud_init_script = generate_cloud_init_script(
                            username=user.username,
                            tier=tier.name,
                            instance_id="",
                            user_id=user.username,
                            managed_node_id=managed_node_id,
                            api_url=get_api_url()
                        )
                        
                        contabo = ContaboClient()
                        response = await contabo.create_instance(
                            image_id=custom_image_id,
                            product_id=product_id,
                            region="EU",
                            user_data=cloud_init_script,
                            display_name=f"INOP-{user.username}-{tier.name}"
                        )
                        
                        data = response.get("data", [])
                        if data and len(data) > 0:
                            instance_data = data[0]
                            instance_id = str(instance_data.get("instanceId"))
                            
                            # Create managed node record
                            managed_node = ManagedNode(
                                id=managed_node_id,
                                username=user.username,
                                instance_id=instance_id,
                                tier=tier.name,
                                wallet_address=wallet_address,
                                status=ManagedNodeStatus.PROVISIONING,
                                created_at=datetime.utcnow().isoformat(),
                                expires_at=end_date.isoformat(),
                                product_id=product_id,
                                region="EU"
                            )
                            await db.create_managed_node(managed_node)
                            vps_provisioned = True
                            print(f"✅ Auto-provisioned managed VPS for new user {user.username} (instance: {instance_id})")
            except Exception as e:
                print(f"⚠️ Failed to auto-provision VPS for new user {user.username}: {e}")
    
    return {
        "message": "User created successfully" + (" with active subscription" if subscription_data else "") + (" and managed VPS provisioning started" if vps_provisioned else ""),
        "username": user.username,
        "invite_code": new_invite_code,
        "has_subscription": subscription_data is not None,
        "vps_provisioned": vps_provisioned
    }

@router.post("/login")
async def login(credentials: UserLogin, request: Request):
    db = RedisDB(request.app.state.redis)
    
    user = await db.get_user(credentials.username.lower())
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    # Check if 2FA is enabled
    if user.two_factor_enabled:
        return {
            "requires_2fa": True,
            "username": user.username,
            "message": "Please enter your 2FA code"
        }
    
    # Track session data
    client_ip = request.client.host if request.client else "unknown"
    user.last_login = datetime.utcnow().isoformat()
    user.last_activity = datetime.utcnow().isoformat()
    user.last_ip = client_ip
    user.login_count += 1
    await db.update_user(user)
    
    access_token = create_access_token(data={"sub": user.username, "role": user.role})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "username": user.display_name,
            "email": user.email,
            "role": user.role
        }
    }

@router.get("/me")
async def get_current_user_info(request: Request):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
        if username:
            username = username.lower()
    except:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at,
        "two_factor_enabled": user.two_factor_enabled
    }

@router.post("/refresh")
async def refresh_token(request: Request):
    """Refresh access token for better security (1-hour token expiry)"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt, JWTError
    from config import settings
    
    try:
        # Decode token (even if expired, we allow refresh within reasonable time)
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM], options={"verify_exp": False})
        username = payload.get("sub")
        role = payload.get("role")
        exp = payload.get("exp")
        
        if not username or not role:
            raise HTTPException(status_code=401, detail="Invalid token structure")
        
        # Check if token is not too old (allow refresh within 7 days of expiry)
        from datetime import datetime, timedelta
        exp_time = datetime.fromtimestamp(exp)
        if datetime.utcnow() - exp_time > timedelta(days=7):
            raise HTTPException(status_code=401, detail="Token too old, please login again")
        
        # Verify user still exists and is active
        db = RedisDB(request.app.state.redis)
        user = await db.get_user(username.lower())
        
        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="User not found or inactive")
        
        # Issue new token
        new_token = create_access_token(data={"sub": user.username, "role": user.role})
        
        return {
            "access_token": new_token,
            "token_type": "bearer"
        }
    
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"}
        )

@router.get("/referral-stats")
async def get_referral_stats(request: Request):
    from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
    from fastapi import Depends as FastAPIDepends
    from auth import security, get_current_user
    
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
        if username:
            username = username.lower()
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_invite_codes = await db.get_user_invite_codes(user.username)
    
    if not user_invite_codes:
        new_invite_code = generate_invite_code()
        while await db.get_invite_code(new_invite_code):
            new_invite_code = generate_invite_code()
        
        user.invite_code = new_invite_code
        await db.create_user(user)
        
        invite = InviteCode(
            code=new_invite_code,
            owner_username=user.username,
            created_at=datetime.utcnow().isoformat(),
            uses=0,
            is_active=True
        )
        await db.create_invite_code(invite)
        user_invite_codes = [invite]
    
    actual_invite_code = user_invite_codes[0].code
    
    if user.invite_code != actual_invite_code:
        user.invite_code = actual_invite_code
        await db.create_user(user)
    
    referrals = await db.get_user_referrals(user.username)
    
    active_referrals = 0
    for ref_username in referrals:
        ref_user = await db.get_user(ref_username)
        if ref_user and ref_user.is_active:
            active_referrals += 1
    
    base_url = request.headers.get("origin", "http://localhost:5000")
    referral_link = f"{base_url}/auth/register?ref={actual_invite_code}"
    
    return {
        "username": user.username,
        "invite_code": actual_invite_code,
        "referral_link": referral_link,
        "total_referrals": len(referrals),
        "active_referrals": active_referrals,
        "referred_users": referrals,
        "invite_code_customized": user.invite_code_customized
    }

@router.post("/customize-invite-code")
async def customize_invite_code(request: Request):
    """Allow user to customize their invite code once by appending custom text"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
        if username:
            username = username.lower()
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    body = await request.json()
    custom_text = body.get("custom_text", "").strip().upper()
    
    if not custom_text:
        raise HTTPException(status_code=400, detail="Custom text is required")
    
    if not custom_text.replace("-", "").replace("_", "").isalnum():
        raise HTTPException(status_code=400, detail="Custom text must be alphanumeric (hyphens and underscores allowed)")
    
    if len(custom_text) > 15:
        raise HTTPException(status_code=400, detail="Custom text must be 15 characters or less")
    
    if len(custom_text) < 1:
        raise HTTPException(status_code=400, detail="Custom text must be at least 1 character")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.invite_code_customized:
        raise HTTPException(status_code=400, detail="You have already customized your invite code and cannot change it again")
    
    user_invite_codes = await db.get_user_invite_codes(user.username)
    
    if not user_invite_codes:
        raise HTTPException(status_code=400, detail="No invite code found for your account")
    
    base_code = user_invite_codes[0].code
    
    if "-" in base_code:
        base_code = base_code.split("-")[0]
    
    new_custom_code = f"{base_code}-{custom_text}"
    
    cursor = 0
    while True:
        cursor, keys = await request.app.state.redis.scan(cursor, match="invite:*", count=100)
        for key in keys:
            existing_code = key.split(":", 1)[1]
            if existing_code.upper() == new_custom_code.upper():
                raise HTTPException(status_code=400, detail="This custom code is already taken. Please choose a different one.")
        if cursor == 0:
            break
    
    old_code = user_invite_codes[0].code
    
    await request.app.state.redis.rename(f"invite:{old_code}", f"invite:{new_custom_code}")
    
    await request.app.state.redis.hset(f"invite:{new_custom_code}", "code", new_custom_code)
    
    user.invite_code = new_custom_code
    user.invite_code_customized = True
    await db.create_user(user)
    
    cursor = 0
    while True:
        cursor, keys = await request.app.state.redis.scan(cursor, match="user:*", count=100)
        for key in keys:
            try:
                referred_by = await request.app.state.redis.hget(key, "referred_by")
                if referred_by == old_code:
                    await request.app.state.redis.hset(key, "referred_by", new_custom_code)
            except Exception:
                # Skip non-hash keys or keys with errors
                continue
        if cursor == 0:
            break
    
    base_url = request.headers.get("origin", "http://localhost:5000")
    referral_link = f"{base_url}/auth/register?ref={new_custom_code}"
    
    return {
        "success": True,
        "invite_code": new_custom_code,
        "referral_link": referral_link,
        "message": "Your invite code has been customized successfully!"
    }

def generate_recovery_codes(count: int = 8) -> list:
    """Generate recovery codes for 2FA backup"""
    codes = []
    for _ in range(count):
        code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
        codes.append(f"{code[:4]}-{code[4:]}")
    return codes

@router.post("/2fa/setup")
async def setup_2fa(request: Request):
    """Generate TOTP secret, QR code, and recovery codes for 2FA setup"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if there's already a pending setup (reuse it to avoid confusion)
    existing_setup_json = await request.app.state.redis.get(f"2fa_setup:{username}")
    if existing_setup_json:
        setup_data = json.loads(existing_setup_json)
        totp_secret = setup_data["secret"]
        recovery_codes = setup_data["recovery_codes"]
        totp_uri = setup_data.get("totp_uri")
    else:
        # Generate new TOTP secret
        totp_secret = pyotp.random_base32()
        
        # Generate TOTP URI
        totp_uri = pyotp.totp.TOTP(totp_secret).provisioning_uri(
            name=user.email or user.username,
            issuer_name="Interchained Node Panel"
        )
        
        # Generate recovery codes
        recovery_codes = generate_recovery_codes()
        
        # Store temporarily (will be saved permanently when user confirms)
        await request.app.state.redis.setex(
            f"2fa_setup:{username}",
            600,  # 10 minutes expiration
            json.dumps({
                "secret": totp_secret,
                "totp_uri": totp_uri,
                "recovery_codes": recovery_codes
            })
        )
    
    # Generate QR code from URI
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(totp_uri)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    qr_code_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "secret": totp_secret,
        "qr_code": f"data:image/png;base64,{qr_code_base64}",
        "recovery_codes": recovery_codes,
        "manual_entry_key": totp_secret
    }

@router.post("/2fa/enable")
async def enable_2fa(verification_code: dict, request: Request):
    """Enable 2FA after verifying the TOTP code"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get setup data
    setup_data_json = await request.app.state.redis.get(f"2fa_setup:{username}")
    if not setup_data_json:
        raise HTTPException(status_code=400, detail="2FA setup expired. Please start again.")
    
    setup_data = json.loads(setup_data_json)
    totp_secret = setup_data["secret"]
    recovery_codes = setup_data["recovery_codes"]
    totp_uri = setup_data.get("totp_uri", "")
    
    # Verify TOTP code
    totp = pyotp.TOTP(totp_secret)
    if not totp.verify(verification_code.get("code"), valid_window=1):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Save 2FA settings permanently when confirmed
    user.two_factor_secret = totp_secret
    user.two_factor_enabled = True
    user.recovery_codes = json.dumps(recovery_codes)
    await db.create_user(user)
    
    # Delete the temporary setup data now that it's confirmed
    await request.app.state.redis.delete(f"2fa_setup:{username}")
    
    return {
        "success": True,
        "message": "2FA enabled successfully",
        "recovery_codes": recovery_codes
    }

@router.post("/2fa/disable")
async def disable_2fa(verification_data: dict, request: Request):
    """Disable 2FA after verifying password"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Verify password
    if not verify_password(verification_data.get("password"), user.hashed_password):
        raise HTTPException(status_code=400, detail="Invalid password")
    
    # Disable 2FA
    user.two_factor_enabled = False
    user.two_factor_secret = None
    user.recovery_codes = None
    await db.create_user(user)
    
    return {"success": True, "message": "2FA disabled successfully"}

@router.post("/2fa/verify")
async def verify_2fa_code(verification_data: dict, request: Request):
    """Verify 2FA code during login"""
    username = verification_data.get("username")
    code = verification_data.get("code")
    is_recovery = verification_data.get("is_recovery", False)
    
    if not username or not code:
        raise HTTPException(status_code=400, detail="Username and code required")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username.lower())
    
    if not user or not user.two_factor_enabled:
        raise HTTPException(status_code=400, detail="2FA not enabled for this user")
    
    if is_recovery:
        # Verify recovery code
        if not user.recovery_codes:
            raise HTTPException(status_code=400, detail="No recovery codes available")
        
        recovery_codes = json.loads(user.recovery_codes)
        if code in recovery_codes:
            # Remove used recovery code
            recovery_codes.remove(code)
            user.recovery_codes = json.dumps(recovery_codes)
            await db.create_user(user)
            
            # Create access token
            access_token = create_access_token(data={"sub": user.username, "role": user.role})
            
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "user": {
                    "username": user.display_name,
                    "email": user.email,
                    "role": user.role
                },
                "recovery_codes_remaining": len(recovery_codes)
            }
        else:
            raise HTTPException(status_code=400, detail="Invalid recovery code")
    else:
        # Verify TOTP code
        totp = pyotp.TOTP(user.two_factor_secret)
        if totp.verify(code, valid_window=1):
            # Create access token
            access_token = create_access_token(data={"sub": user.username, "role": user.role})
            
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "user": {
                    "username": user.display_name,
                    "email": user.email,
                    "role": user.role
                }
            }
        else:
            raise HTTPException(status_code=400, detail="Invalid verification code")

@router.post("/password-recovery")
async def password_recovery(recovery_data: dict, request: Request):
    """Reset password using username and 2FA code"""
    username = recovery_data.get("username")
    code = recovery_data.get("code")
    new_password = recovery_data.get("new_password")
    is_recovery = recovery_data.get("is_recovery", False)
    
    if not username or not code or not new_password:
        raise HTTPException(status_code=400, detail="Username, code, and new password are required")
    
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username.lower())
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.two_factor_enabled:
        raise HTTPException(status_code=400, detail="Password recovery requires 2FA to be enabled on your account")
    
    # Verify 2FA code
    verified = False
    
    if is_recovery:
        # Verify recovery code
        if not user.recovery_codes:
            raise HTTPException(status_code=400, detail="No recovery codes available")
        
        recovery_codes = json.loads(user.recovery_codes)
        if code in recovery_codes:
            verified = True
            # Remove used recovery code
            recovery_codes.remove(code)
            user.recovery_codes = json.dumps(recovery_codes)
        else:
            raise HTTPException(status_code=400, detail="Invalid recovery code")
    else:
        # Verify TOTP code
        totp = pyotp.TOTP(user.two_factor_secret)
        if totp.verify(code, valid_window=1):
            verified = True
        else:
            raise HTTPException(status_code=400, detail="Invalid 2FA code")
    
    if verified:
        # Update password
        user.hashed_password = get_password_hash(new_password)
        await db.create_user(user)
        
        return {
            "success": True,
            "message": "Password reset successfully. You can now login with your new password."
        }
    else:
        raise HTTPException(status_code=400, detail="Invalid verification code")

@router.get("/2fa/status")
async def get_2fa_status(request: Request):
    """Get current 2FA status for user"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    recovery_codes_count = 0
    if user.recovery_codes:
        recovery_codes_count = len(json.loads(user.recovery_codes))
    
    return {
        "enabled": user.two_factor_enabled or False,
        "recovery_codes_count": recovery_codes_count
    }

@router.post("/change-password")
async def change_password(password_data: dict, request: Request):
    """Change user password with 2FA verification (if enabled) - no current password needed"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    from auth import verify_2fa_code
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    new_password = password_data.get("new_password")
    two_factor_code = password_data.get("two_factor_code")
    
    if not new_password:
        raise HTTPException(status_code=400, detail="New password is required")
    
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # 2FA is MANDATORY for password changes (security-critical operation)
    if not user.two_factor_enabled:
        raise HTTPException(
            status_code=403,
            detail="You must enable 2FA before changing your password. Go to Settings to set up 2FA first."
        )
    
    if not two_factor_code:
        raise HTTPException(
            status_code=403,
            detail="2FA code required for password change (security-critical operation)"
        )
    
    if not verify_2fa_code(user.two_factor_secret, two_factor_code, user.recovery_codes):
        raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Update password
    user.hashed_password = get_password_hash(new_password)
    await db.create_user(user)
    
    return {
        "success": True,
        "message": "Password changed successfully"
    }

@router.post("/change-username")
async def change_username(username_data: dict, request: Request):
    """Change username with 2FA verification (if enabled)"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    from jose import jwt
    from config import settings
    from auth import verify_2fa_code
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        current_username = payload.get("sub")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    new_username = username_data.get("new_username")
    two_factor_code = username_data.get("two_factor_code")
    
    if not new_username:
        raise HTTPException(status_code=400, detail="New username is required")
    
    # Normalize username
    normalized_new_username = new_username.lower().strip()
    
    # Validate username format
    if len(normalized_new_username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")
    
    if len(normalized_new_username) > 20:
        raise HTTPException(status_code=400, detail="Username must be at most 20 characters")
    
    if not normalized_new_username.replace('_', '').replace('-', '').isalnum():
        raise HTTPException(status_code=400, detail="Username can only contain letters, numbers, hyphens, and underscores")
    
    db = RedisDB(request.app.state.redis)
    user = await db.get_user(current_username)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if new username is same as current
    if normalized_new_username == current_username:
        raise HTTPException(status_code=400, detail="New username is the same as current username")
    
    # Check if username is already taken
    existing_user = await db.get_user(normalized_new_username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    # 2FA is MANDATORY for username changes (security-critical operation)
    if not user.two_factor_enabled:
        raise HTTPException(
            status_code=403,
            detail="You must enable 2FA before changing your username. Go to Settings to set up 2FA first."
        )
    
    if not two_factor_code:
        raise HTTPException(
            status_code=403,
            detail="2FA code required for username change (security-critical operation)"
        )
    
    if not verify_2fa_code(user.two_factor_secret, two_factor_code, user.recovery_codes):
        raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Update username across all Redis data structures
    old_username = current_username
    
    # 1. Remove from old username key and users set
    await db.redis.delete(f"user:{old_username}")
    await db.redis.srem("users", old_username)
    
    # 2. Update user object with new username
    user.username = normalized_new_username
    user.display_name = new_username  # Keep original case for display
    
    # 3. Add to new username key and users set
    await db.create_user(user)
    
    # 4. Update all nodes owned by this user
    nodes = await db.get_operator_nodes(old_username)
    for node in nodes:
        node.operator_username = normalized_new_username
        await db.create_node(node)
    
    # 5. Update invite codes ownership
    invite_codes = await db.get_user_invite_codes(old_username)
    for code in invite_codes:
        code.owner_username = normalized_new_username
        await db.redis.hset(f"invite_code:{code.code}", mapping={
            "code": code.code,
            "owner_username": code.owner_username,
            "created_at": code.created_at,
            "used": str(code.used).lower(),
            "used_by": code.used_by or ""
        })
    
    # 6. Update referral relationships
    all_users = await db.get_all_users()
    for other_user in all_users:
        if other_user.referred_by == old_username:
            other_user.referred_by = normalized_new_username
            await db.create_user(other_user)
    
    # 7. Update subscription if exists
    subscription = await db.get_subscription(old_username)
    if subscription:
        await db.redis.delete(f"subscription:{old_username}")
        await db.redis.hset(f"subscription:{normalized_new_username}", mapping={
            "username": normalized_new_username,
            "tier_id": subscription.tier_id,
            "start_date": subscription.start_date,
            "end_date": subscription.end_date,
            "is_active": str(subscription.is_active).lower()
        })
    
    # Generate new JWT with new username
    from auth import create_access_token
    access_token = create_access_token(data={"sub": normalized_new_username})
    
    return {
        "success": True,
        "message": "Username changed successfully",
        "new_token": access_token,
        "new_username": normalized_new_username
    }
