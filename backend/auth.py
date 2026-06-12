from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import hashlib
import pyotp
import json
from fastapi import Depends, HTTPException, status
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
    """Utility function to verify 2FA code (TOTP or recovery code)"""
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
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username = payload.get("sub")
        role = payload.get("role", "operator")
        if not username or not isinstance(username, str):
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    return {"username": username, "role": role}

def require_role(*allowed_roles: str):
    async def role_checker(
        credentials: HTTPAuthorizationCredentials = Depends(security),
    ):
        try:
            token = credentials.credentials
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            username = payload.get("sub")
            role = payload.get("role")
            
            # Check maintenance mode for non-admin users
            if role == "operator":
                redis_client = None
                try:
                    redis_client = redis.from_url(get_redis_url())
                    maintenance_enabled = await redis_client.get("maintenance:enabled")
                    
                    if maintenance_enabled == b"true":
                        raise HTTPException(
                            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="System is under maintenance. Please try again later."
                        )
                except redis.RedisError as e:
                    # Fail closed: if Redis is down during maintenance check, block operators to be safe
                    # This prevents operators from accessing the system if we can't verify maintenance status
                    raise HTTPException(
                        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                        detail="Unable to verify system status. Please try again later."
                    )
                finally:
                    if redis_client:
                        await redis_client.aclose()
            
            if role not in allowed_roles:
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
