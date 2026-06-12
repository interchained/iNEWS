from pydantic import BaseModel, EmailStr
from typing import Optional, Literal
from datetime import datetime

class UserRole(str):
    SUPER_ADMIN = "super_admin"
    MODERATOR = "moderator"
    OPERATOR = "operator"

class User(BaseModel):
    username: str  # Normalized lowercase for storage and lookups
    display_name: str  # Case-sensitive display name for UI
    email: EmailStr
    role: Literal["super_admin", "moderator", "operator"]
    hashed_password: Optional[str] = None  # Optional for OAuth users
    created_at: str
    is_active: bool = True
    invite_code: Optional[str] = None
    invite_code_customized: bool = False  # Whether user has customized their invite code
    referred_by: Optional[str] = None
    oauth_provider: Optional[str] = None  # "google", "apple", or None for local auth
    oauth_provider_id: Optional[str] = None  # User's ID from OAuth provider
    profile_picture: Optional[str] = None  # Profile picture URL
    two_factor_secret: Optional[str] = None  # TOTP secret for 2FA
    two_factor_enabled: bool = False  # Whether 2FA is enabled
    recovery_codes: Optional[str] = None  # JSON array of recovery codes
    last_login: Optional[str] = None  # Timestamp of last login
    last_activity: Optional[str] = None  # Timestamp of last activity
    last_ip: Optional[str] = None  # Last known IP address
    login_count: int = 0  # Total number of logins

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: Literal["super_admin", "moderator", "operator"] = "operator"
    referral_code: Optional[str] = None
    subscription_token: Optional[str] = None  # Token from public subscription purchase
    wallet_address: Optional[str] = None  # Optional wallet for managed node auto-registration

class UserLogin(BaseModel):
    username: str
    password: str
    two_factor_code: Optional[str] = None  # 6-digit TOTP code or recovery code

class OAuthLoginRequest(BaseModel):
    provider: Literal["google", "apple"]
    access_token: str  # OAuth access token from provider
    referral_code: Optional[str] = None  # For new users via OAuth

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class Node(BaseModel):
    id: str
    operator_username: str
    node_name: str
    p2p_host: str
    p2p_port: int
    wallet_address: str
    created_at: str
    is_active: bool = True
    flagged: bool = False
    flagged_reason: Optional[str] = None

class NodeCreate(BaseModel):
    node_name: str
    p2p_host: str
    p2p_port: int
    wallet_address: str
    two_factor_code: Optional[str] = None  # Required for operators/moderators, optional for super_admins

class NodeStatus(BaseModel):
    node_id: str
    p2p_online: bool
    last_p2p_check: str
    node_height: Optional[int] = None  # Node's reported start_height from P2P handshake
    network_height: Optional[int] = None  # Network tip height from explorer
    is_synced: bool = False
    is_active: bool = False  # ACTIVE if P2P online, INACTIVE if P2P offline

class NodePoints(BaseModel):
    node_id: str
    operator_username: str
    total_points: float
    uptime_percentage: float = 0.0
    uptime_bonus: float = 0.0

class PoolBalance(BaseModel):
    total_pool: float
    total_node_points: float
    last_updated: str
    updated_by: str

class PendingReward(BaseModel):
    operator_username: str
    wallet_address: str
    node_points: float
    pending_reward: float
    nodes: list[str]

class PayoutHistory(BaseModel):
    id: str  # Unique ID for this payout record
    operator_username: str
    amount: float  # ITC amount paid
    nodes_count: int  # Number of nodes at time of payout
    cycle_start: str  # ISO datetime of cycle start
    cycle_end: str  # ISO datetime of cycle end (payout date)
    created_at: str  # ISO datetime of when record was created
    created_by: str  # Admin who executed the payout

class InviteCode(BaseModel):
    code: str
    owner_username: str
    created_at: str
    uses: int = 0
    max_uses: Optional[int] = None
    is_active: bool = True

class ReferralStats(BaseModel):
    username: str
    invite_code: str
    referral_link: str
    total_referrals: int
    active_referrals: int
    referred_users: list[str]

class SubscriptionTier(BaseModel):
    id: str
    name: str
    duration_days: int
    price_usd: float
    points_boost_percentage: float
    daily_airdrop_amount: float
    max_nodes: int = 5  # Maximum nodes allowed for this tier
    managed_nodes_limit: int = 0  # Maximum managed VPS nodes (BASIC: 1, PREMIUM: 2, ELITE: 3)
    default_product_id: str = "V91"  # Default Contabo product (V91 NVMe or V92 SSD)
    is_active: bool = True
    created_at: str
    benefits: Optional[str] = None  # Custom benefits text for marketing

class SubscriptionTierCreate(BaseModel):
    name: str
    duration_days: int
    price_usd: float
    points_boost_percentage: float = 5.0
    daily_airdrop_amount: float
    max_nodes: int = 5  # Maximum nodes allowed for this tier
    managed_nodes_limit: int = 0  # Maximum managed VPS nodes
    default_product_id: str = "V91"  # Default Contabo product (V91 NVMe or V92 SSD)
    benefits: Optional[str] = None  # Custom benefits text for marketing

class Subscription(BaseModel):
    id: str
    username: str
    tier_id: str
    tier_name: str
    start_date: str
    end_date: str
    is_active: bool
    invoice_id: Optional[str] = None
    wallet_address: Optional[str] = None
    created_at: str
    warning_7d_sent: bool = False
    warning_3d_sent: bool = False
    warning_1d_sent: bool = False

class Invoice(BaseModel):
    id: str
    username: str
    tier_id: str
    tier_name: str
    amount_usd: float
    currency: str
    payment_status: Literal["pending", "confirming", "confirmed", "paid", "expired", "failed", "finished", "sending", "sent"]
    nowpayments_invoice_id: Optional[str] = None
    nowpayments_payment_id: Optional[str] = None
    nowpayments_invoice_url: Optional[str] = None
    pay_address: Optional[str] = None
    pay_amount: Optional[float] = None
    created_at: str
    paid_at: Optional[str] = None
    marked_paid_by: Optional[str] = None
    status: str = "pending"

class InvoiceCreate(BaseModel):
    tier_id: str
    currency: str = "btc"
    wallet_address: Optional[str] = None  # Optional wallet for managed node registration

class AirdropClaimRequest(BaseModel):
    wallet_address: str
    totp_code: str

class DailyAirdrop(BaseModel):
    username: str
    claim_date: str
    amount: float
    claimed_at: str
    wallet_address: str
    tier_name: str

class PublicSubscriptionPurchase(BaseModel):
    """Tracks subscription purchases before user registration"""
    token: str  # Unique token for this purchase
    invoice_id: str
    payment_id: Optional[str] = None  # NowPayments payment ID
    order_id: Optional[str] = None  # Merchant order ID
    tier_id: str
    tier_name: str
    duration_days: int
    payment_status: str
    created_at: str
    used: bool = False
    used_by: Optional[str] = None
    used_at: Optional[str] = None
    email: Optional[str] = None  # Email for invoice sending
    wallet_address: Optional[str] = None  # Wallet for managed node auto-registration

class Testimonial(BaseModel):
    """Social proof testimonials for landing page"""
    id: str
    author_name: str
    author_handle: str
    author_avatar_color: str  # Gradient color code like "from-yellow-500 to-yellow-600"
    profile_photo: Optional[str] = None  # URL to uploaded profile photo
    content: str
    created_at: str
    is_active: bool = True
    order: int = 0  # Display order (lower numbers first)

class TestimonialCreate(BaseModel):
    author_name: str
    author_handle: str
    author_avatar_color: str
    profile_photo: Optional[str] = None
    content: str
    order: int = 0

class TestimonialUpdate(BaseModel):
    author_name: Optional[str] = None
    author_handle: Optional[str] = None
    author_avatar_color: Optional[str] = None
    profile_photo: Optional[str] = None
    content: Optional[str] = None
    is_active: Optional[bool] = None
    order: Optional[int] = None

class MaintenanceModeRequest(BaseModel):
    """Request to toggle maintenance mode"""
    enabled: bool
    message: Optional[str] = None
    estimated_end: Optional[str] = None
    two_factor_code: str  # Required for super_admin

class BlogPost(BaseModel):
    """Blog post for SEO and content marketing"""
    id: str
    slug: str  # URL-friendly identifier
    title: str
    subtitle: Optional[str] = None
    author_name: str
    author_role: str  # e.g., "Platform Developer", "Community Manager"
    author_avatar_color: str  # Gradient color code like "from-blue-500 to-purple-600"
    content: str  # Markdown formatted content
    category: str  # e.g., "Platform Updates", "Technical Guide", "ITC Ecosystem"
    tags: str  # Comma-separated tags for filtering
    likes_count: int = 0
    views_count: int = 0
    created_at: str
    updated_at: str
    is_published: bool = True
    featured: bool = False  # Show on homepage/top of blog
    meta_description: str  # SEO meta description
    meta_keywords: str  # SEO keywords

class BlogPostCreate(BaseModel):
    slug: str
    title: str
    subtitle: Optional[str] = None
    author_name: str
    author_role: str
    author_avatar_color: str
    content: str
    category: str
    tags: str
    is_published: bool = True
    featured: bool = False
    meta_description: str
    meta_keywords: str

class BlogPostUpdate(BaseModel):
    slug: Optional[str] = None
    title: Optional[str] = None
    subtitle: Optional[str] = None
    author_name: Optional[str] = None
    author_role: Optional[str] = None
    author_avatar_color: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    is_published: Optional[bool] = None
    featured: Optional[bool] = None
    meta_description: Optional[str] = None
    meta_keywords: Optional[str] = None

class SupportTicket(BaseModel):
    id: str
    name: str
    email: EmailStr
    subject: str
    message: str
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    priority: Literal["low", "normal", "high", "urgent"] = "normal"
    created_at: str
    updated_at: str
    user_username: Optional[str] = None  # If submitted by logged-in user
    thread_id: str  # Email thread ID for reply-all functionality
    replies: list = []  # List of reply objects

class SupportTicketCreate(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str
    priority: Literal["low", "normal", "high", "urgent"] = "normal"

class SupportTicketReply(BaseModel):
    ticket_id: str
    message: str
    from_email: str
    from_name: str
    is_staff: bool = False

class ManagedNode(BaseModel):
    """Managed VPS instance provisioned via hosting provider API"""
    id: str
    username: str
    subscription_id: str
    tier: str
    provider: Literal["contabo", "cloudblast", "digitalocean", "ovhcloud"] = "contabo"
    instance_id: str
    ip_address: Optional[str] = None
    wallet_address: Optional[str] = None
    product_id: str
    status: Literal["allocating", "provisioning", "installing", "syncing", "online", "error", "deleted"] = "provisioning"
    node_id: Optional[str] = None
    created_at: str
    expires_at: str
    warning_7d_sent: bool = False
    warning_3d_sent: bool = False
    warning_1d_sent: bool = False
    deleted_at: Optional[str] = None
    blocks: Optional[int] = None
    peers: Optional[int] = None
    last_heartbeat: Optional[str] = None

class ManagedNodeStatus(BaseModel):
    """Status update for managed node provisioning"""
    instance_id: str
    status: str
    blocks: Optional[int] = None
    peers: Optional[int] = None
