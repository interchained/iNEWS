from fastapi import APIRouter, HTTPException, Request
from models import OAuthLoginRequest, User, Token
from database import RedisDB
from datetime import datetime, timedelta
from jose import jwt
from config import settings
import httpx
import uuid
import string
import random

router = APIRouter(prefix="/oauth", tags=["oauth"])

def generate_invite_code(length: int = 8) -> str:
    """Generate a random invite code"""
    characters = string.ascii_uppercase + string.digits
    return ''.join(random.choices(characters, k=length))

def generate_username_from_email(email: str) -> str:
    """Generate a username from email"""
    base_username = email.split('@')[0].lower()
    # Remove special characters
    base_username = ''.join(c for c in base_username if c.isalnum() or c == '_')
    # Add random suffix to ensure uniqueness
    suffix = ''.join(random.choices(string.digits, k=4))
    return f"{base_username}_{suffix}"

async def verify_google_token(access_token: str) -> dict:
    """Verify Google OAuth token and get user info"""
    try:
        async with httpx.AsyncClient() as client:
            # Get user info from Google
            response = await client.get(
                "https://www.googleapis.com/oauth2/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"}
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google access token")
            
            user_info = response.json()
            return {
                "provider_id": user_info.get("id"),
                "email": user_info.get("email"),
                "name": user_info.get("name"),
                "picture": user_info.get("picture")
            }
    except httpx.RequestError:
        raise HTTPException(status_code=500, detail="Failed to verify Google token")

async def verify_apple_token(access_token: str) -> dict:
    """Verify Apple OAuth token and get user info"""
    # Apple Sign In uses ID tokens instead of access tokens
    # This is a simplified version - production should use proper Apple verification
    try:
        # Decode the JWT token (Apple ID token)
        # Note: In production, you should verify the signature with Apple's public keys
        from jose import jwt
        decoded = jwt.decode(access_token, options={"verify_signature": False})
        
        return {
            "provider_id": decoded.get("sub"),
            "email": decoded.get("email"),
            "name": decoded.get("email", "").split("@")[0],  # Apple might not provide name
            "picture": None  # Apple doesn't provide profile pictures
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid Apple token: {str(e)}")

@router.post("/login", response_model=Token)
async def oauth_login(
    oauth_request: OAuthLoginRequest,
    request: Request
):
    """Login or register via OAuth (Google or Apple)"""
    db = RedisDB(request.app.state.redis)
    
    # Verify token and get user info based on provider
    if oauth_request.provider == "google":
        user_info = await verify_google_token(oauth_request.access_token)
    elif oauth_request.provider == "apple":
        user_info = await verify_apple_token(oauth_request.access_token)
    else:
        raise HTTPException(status_code=400, detail="Unsupported OAuth provider")
    
    if not user_info.get("provider_id") or not user_info.get("email"):
        raise HTTPException(status_code=400, detail="Invalid OAuth response")
    
    # Check if user exists by OAuth provider ID
    existing_user = await db.get_user_by_oauth(
        oauth_request.provider,
        user_info["provider_id"]
    )
    
    if existing_user:
        # User exists, log them in
        user = existing_user
    else:
        # Check if user exists by email (linking existing account)
        existing_user_by_email = await db.get_user_by_email(user_info["email"])
        
        if existing_user_by_email:
            # Link OAuth to existing account
            existing_user_by_email.oauth_provider = oauth_request.provider
            existing_user_by_email.oauth_provider_id = user_info["provider_id"]
            if user_info.get("picture"):
                existing_user_by_email.profile_picture = user_info["picture"]
            # Update display_name if not set
            if not hasattr(existing_user_by_email, 'display_name') or not existing_user_by_email.display_name:
                existing_user_by_email.display_name = user_info.get("name", existing_user_by_email.username)
            await db.create_user(existing_user_by_email)
            user = existing_user_by_email
        else:
            # Create new user
            username = generate_username_from_email(user_info["email"])
            display_name = user_info.get("name", username)
            
            # Ensure username is unique (normalized lowercase)
            counter = 1
            original_username = username
            while await db.get_user(username):
                username = f"{original_username}_{counter}"
                counter += 1
            
            # Handle referral code if provided
            referred_by = None
            if oauth_request.referral_code:
                invite_code = await db.get_invite_code(oauth_request.referral_code.upper())
                if invite_code:
                    referred_by = invite_code.owner_username
            
            # Create new user
            user = User(
                username=username.lower(),  # Normalized lowercase
                display_name=display_name,  # Case-sensitive display name
                email=user_info["email"],
                role="operator",
                hashed_password=None,  # No password for OAuth users
                created_at=datetime.utcnow().isoformat(),
                is_active=True,
                invite_code=generate_invite_code(),
                referred_by=referred_by,
                oauth_provider=oauth_request.provider,
                oauth_provider_id=user_info["provider_id"],
                profile_picture=user_info.get("picture")
            )
            
            await db.create_user(user)
    
    # Generate JWT token
    access_token_expires = timedelta(days=30)
    access_token = jwt.encode(
        {
            "sub": user.username,
            "role": user.role,
            "exp": datetime.utcnow() + access_token_expires
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={
            "username": user.username,
            "display_name": user.display_name,
            "email": user.email,
            "role": user.role,
            "invite_code": user.invite_code,
            "oauth_provider": user.oauth_provider,
            "profile_picture": user.profile_picture
        }
    )
