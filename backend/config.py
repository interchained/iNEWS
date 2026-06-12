from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from typing import Optional
import os
from dotenv import load_dotenv

# Load .env file before anything else (critical for production)
load_dotenv()

class Settings(BaseSettings):
    SECRET_KEY: str = os.getenv("SESSION_SECRET", "your-secret-key-change-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60  # 1 hour for better security
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7  # 7 days for refresh tokens
    
    # CORS Configuration - Production must set CORS_ORIGINS env var
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS", 
        "http://localhost:3000,http://localhost:5000,http://127.0.0.1:3000,http://127.0.0.1:5000,"
        "https://inews.interchained.org,https://ihub.interchained.org,"
        "https://earn.interchained.org,https://ihost.interchained.org"
    )
    
    # Cookie Settings (Production vs Development)
    COOKIE_DOMAIN: Optional[str] = os.getenv("COOKIE_DOMAIN", None)  # ".interchained.org" for production
    COOKIE_SECURE: bool = os.getenv("COOKIE_SECURE", "false").lower() == "true"  # True for production HTTPS
    COOKIE_SAMESITE: str = os.getenv("COOKIE_SAMESITE", "lax")  # "none" for production cross-origin
    
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = int(os.getenv("REDIS_DB", "8"))  # Default to DB 8 (production), configurable via env
    REDIS_URL: str = f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}"
    
    # Google Gemini API for Oracle AI (INOP)
    GOOGLE_GEMINI_API_KEY: str = os.getenv("GOOGLE_GEMINI_API_KEY", "")
    
    # Google Gemini API for iHOST Oracle AI (separate key)
    GOOGLE_GEMINI_API_KEY_IHOST: str = os.getenv("GOOGLE_GEMINI_API_KEY_IHOST", "")
    
    # Google Gemini API for iNEWS Oracle AI & Blog Generation (separate key)
    GOOGLE_GEMINI_API_KEY_INEWS: str = os.getenv("GOOGLE_GEMINI_API_KEY_INEWS", "")
    
    # GROQ API Keys
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_API_KEY_NEW: str = os.getenv("GROQ_API_KEY_NEW", "")
    
    # DigitalOcean API Token
    DIGITALOCEAN_API_TOKEN: str = os.getenv("DIGITALOCEAN_API_TOKEN", "")
    
    # ITC Blockchain RPC Configuration
    ITC_RPC_URL: str = os.getenv("ITC_RPC_URL", os.getenv("ITC_BROADCAST_NODE", "http://127.0.0.1:8332"))
    ITC_RPC_USERNAME: str = os.getenv("ITC_RPC_USERNAME", "")
    ITC_RPC_PASSWORD: str = os.getenv("ITC_RPC_PASSWORD", "")
    ITC_WALLET_NAME: str = os.getenv("ITC_WALLET_NAME", "inop")
    ITC_PRIVATE_KEY: str = os.getenv("ITC_PRIVATE_KEY", "")
    
    P2P_WEIGHT: float = 0.8
    RPC_WEIGHT: float = 0.2
    
    MONITORING_INTERVAL: int = 30
    BASE_REWARD_PER_HOUR: float = 50.0
    PAYOUT_CYCLE_HOURS: int = 24
    
    model_config = ConfigDict(
        env_file=".env",
        extra='ignore',  # Ignore extra fields in .env file
        case_sensitive=False  # Allow matching uppercase env vars to fields
    )

settings = Settings()
