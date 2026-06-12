"""
iHOST Support Ticket System API
Bidirectional email threading with Redis storage
"""
from fastapi import APIRouter, Depends, HTTPException, Header, Request
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid
import os

from hosting.database import (
    HostingDatabase, SupportTicket, SupportMessage, HostingUser
)
from hosting.auth import get_current_user, decode_access_token

router = APIRouter(prefix="/api/hosting/support")


# Request/Response Models
class CreateTicketRequest(BaseModel):
    subject: str
    category: str
    priority: str = "normal"
    message: str


class AddMessageRequest(BaseModel):
    content: str


class UpdateTicketStatusRequest(BaseModel):
    status: str


class TicketResponse(BaseModel):
    id: str
    user_id: str
    username: str
    email: str
    subject: str
    category: str
    priority: str
    status: str
    created_at: str
    updated_at: str
    unread_admin: bool
    unread_user: bool
    message_count: int
    assigned_to: Optional[str] = None
    is_escalated: bool = False


class MessageResponse(BaseModel):
    id: str
    ticket_id: str
    content: str
    is_admin: bool
    author_id: str
    author_name: str
    source: str
    created_at: str


class TicketWithMessagesResponse(BaseModel):
    ticket: TicketResponse
    messages: List[MessageResponse]


# Helper functions
def get_hosting_db(request: Request) -> HostingDatabase:
    """Get hosting database instance"""
    return HostingDatabase(request.app.state.redis)


async def send_ticket_email(
    to_email: str,
    subject: str,
    body: str,
    ticket_id: str,
    message_id: str,
    in_reply_to: Optional[str] = None
):
    """
    Send email with proper threading headers
    This will be implemented with SMTP integration
    """
    try:
        from support_email import send_email
    except ImportError:
        # Email system not configured, skip email notification
        print("Email system not configured")
        return None
    
    # Generate unique Message-ID for email threading
    domain = os.getenv("SMTP_FROM_EMAIL", "support@ihost.com").split("@")[1]
    email_message_id = f"<{message_id}@{domain}>"
    
    # Build email headers for threading
    headers = {
        "Message-ID": email_message_id,
        "X-Ticket-ID": ticket_id,
    }
    
    if in_reply_to:
        headers["In-Reply-To"] = in_reply_to
        headers["References"] = in_reply_to
    
    # Add reply-to with ticket ID in subject
    reply_subject = f"Re: [Ticket #{ticket_id[:8]}] {subject}"
    
    try:
        await send_email(
            to_email=to_email,
            subject=reply_subject if in_reply_to else f"[Ticket #{ticket_id[:8]}] {subject}",
            body=body,
            headers=headers
        )
        return email_message_id
    except Exception as e:
        print(f"Failed to send email: {e}")
        return None


# User endpoints
@router.post("/tickets")
async def create_ticket(
    request: CreateTicketRequest,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Create a new support ticket"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")  # JWT uses "sub" for user ID
        username = payload.get("username")
        email = payload.get("email")
        if not user_id or not username or not email:
            raise HTTPException(status_code=401, detail="Invalid token payload")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    # Create ticket
    ticket_id = str(uuid.uuid4())
    message_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    ticket = SupportTicket(
        id=ticket_id,
        user_id=user_id,
        username=username,
        email=email,
        subject=request.subject,
        category=request.category,
        priority=request.priority,
        status="open",
        created_at=now,
        updated_at=now,
        unread_admin=True,
        unread_user=False,
        message_count=1
    )
    
    # Create initial message
    message = SupportMessage(
        id=message_id,
        ticket_id=ticket_id,
        content=request.message,
        is_admin=False,
        author_id=user_id,
        author_name=username,
        source="web",
        created_at=now
    )
    
    # Save to database
    await db.create_ticket(ticket)
    await db.create_message(message)
    
    # Send email notification to admin
    admin_email = os.getenv("SMTP_FROM_EMAIL", "support@ihost.com")
    email_body = f"""
New support ticket created:

Ticket ID: {ticket_id[:8]}
From: {username} ({email})
Subject: {request.subject}
Category: {request.category}
Priority: {request.priority}

Message:
{request.message}

View ticket: https://yourapp.com/hosting/admin/tickets/{ticket_id}
"""
    
    email_message_id = await send_ticket_email(
        to_email=admin_email,
        subject=f"New Ticket: {request.subject}",
        body=email_body,
        ticket_id=ticket_id,
        message_id=message_id
    )
    
    # Update ticket with email Message-ID
    if email_message_id:
        ticket.email_message_id = email_message_id
        message.email_message_id = email_message_id
        await db.update_ticket(ticket)
    
    return {
        "success": True,
        "ticket_id": ticket_id,
        "message": "Ticket created successfully"
    }


@router.get("/tickets")
async def get_user_tickets(
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Get all tickets for current user"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    tickets = await db.get_user_tickets(user_id)
    
    return {
        "success": True,
        "tickets": [
            TicketResponse(
                id=t.id,
                user_id=t.user_id,
                username=t.username,
                email=t.email,
                subject=t.subject,
                category=t.category,
                priority=t.priority,
                status=t.status,
                created_at=t.created_at.isoformat() if isinstance(t.created_at, datetime) else t.created_at,
                updated_at=t.updated_at.isoformat() if isinstance(t.updated_at, datetime) else t.updated_at,
                unread_admin=t.unread_admin,
                unread_user=t.unread_user,
                message_count=t.message_count,
                assigned_to=t.assigned_to,
                is_escalated=t.is_escalated
            ) for t in tickets
        ]
    }


@router.get("/tickets/{ticket_id}")
async def get_ticket_detail(
    ticket_id: str,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Get ticket with all messages"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    # Get ticket
    ticket = await db.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check authorization
    if role not in ["admin", "super_admin"] and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Mark as read
    if role in ["admin", "super_admin"]:
        ticket.unread_admin = False
    else:
        ticket.unread_user = False
    await db.update_ticket(ticket)
    
    # Get messages
    messages = await db.get_ticket_messages(ticket_id)
    
    return {
        "success": True,
        "ticket": TicketResponse(
            id=ticket.id,
            user_id=ticket.user_id,
            username=ticket.username,
            email=ticket.email,
            subject=ticket.subject,
            category=ticket.category,
            priority=ticket.priority,
            status=ticket.status,
            created_at=ticket.created_at.isoformat() if isinstance(ticket.created_at, datetime) else ticket.created_at,
            updated_at=ticket.updated_at.isoformat() if isinstance(ticket.updated_at, datetime) else ticket.updated_at,
            unread_admin=ticket.unread_admin,
            unread_user=ticket.unread_user,
            message_count=ticket.message_count,
            assigned_to=ticket.assigned_to,
            is_escalated=ticket.is_escalated
        ),
        "messages": [
            MessageResponse(
                id=m.id,
                ticket_id=m.ticket_id,
                content=m.content,
                is_admin=m.is_admin,
                author_id=m.author_id,
                author_name=m.author_name,
                source=m.source,
                created_at=m.created_at.isoformat() if isinstance(m.created_at, datetime) else m.created_at
            ) for m in messages
        ]
    }


@router.post("/tickets/{ticket_id}/messages")
async def add_message(
    ticket_id: str,
    request: AddMessageRequest,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Add a message to a ticket (reply via web)"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")
        username = payload.get("username")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    # Get ticket
    ticket = await db.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check authorization
    is_admin = role in ["admin", "super_admin"]
    if not is_admin and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Create message
    message_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    message = SupportMessage(
        id=message_id,
        ticket_id=ticket_id,
        content=request.content,
        is_admin=is_admin,
        author_id=user_id,
        author_name=username,
        source="web",
        created_at=now
    )
    
    await db.create_message(message)
    
    # Send email notification
    if is_admin:
        # Admin replied - send to user
        to_email = ticket.email
        subject = ticket.subject
    else:
        # User replied - send to admin
        to_email = os.getenv("SMTP_FROM_EMAIL", "support@ihost.com")
        subject = ticket.subject
    
    email_body = f"""
{'Admin' if is_admin else username} replied to ticket #{ticket_id[:8]}:

{request.content}

View ticket: https://yourapp.com/hosting/tickets/{ticket_id}
"""
    
    email_message_id = await send_ticket_email(
        to_email=to_email,
        subject=subject,
        body=email_body,
        ticket_id=ticket_id,
        message_id=message_id,
        in_reply_to=ticket.email_message_id
    )
    
    if email_message_id:
        message.email_message_id = email_message_id
        await db.create_message(message)
    
    return {
        "success": True,
        "message_id": message_id
    }


@router.patch("/tickets/{ticket_id}/close")
async def close_ticket(
    ticket_id: str,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Close/resolve a ticket (user can close their own ticket)"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    # Get ticket
    ticket = await db.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check authorization - users can only close their own tickets
    if role not in ["admin", "super_admin"] and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Update status to closed
    old_status = ticket.status
    ticket.status = "closed"
    ticket.closed_at = datetime.utcnow()
    ticket.updated_at = datetime.utcnow()
    
    await db.update_ticket(ticket)
    
    return {
        "success": True,
        "message": f"Ticket closed successfully (was: {old_status})"
    }


@router.patch("/tickets/{ticket_id}/escalate")
async def escalate_ticket(
    ticket_id: str,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Escalate/flag a ticket as urgent (user can escalate their own ticket)"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        user_id = payload.get("sub")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    # Get ticket
    ticket = await db.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check authorization - users can only escalate their own tickets
    if role not in ["admin", "super_admin"] and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if already escalated
    if ticket.is_escalated:
        return {
            "success": True,
            "message": "Ticket is already escalated"
        }
    
    # Escalate the ticket
    ticket.is_escalated = True
    ticket.escalated_at = datetime.utcnow()
    ticket.priority = "urgent"  # Auto-set priority to urgent
    ticket.updated_at = datetime.utcnow()
    ticket.unread_admin = True  # Mark as unread for admin to notice
    
    await db.update_ticket(ticket)
    
    return {
        "success": True,
        "message": "Ticket escalated successfully - support team has been notified"
    }


# Admin endpoints
@router.get("/admin/tickets")
async def get_all_tickets(
    status: Optional[str] = None,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Get all tickets (admin only)"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    if role not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    tickets = await db.get_all_tickets(limit=200, status_filter=status)
    
    return {
        "success": True,
        "tickets": [
            TicketResponse(
                id=t.id,
                user_id=t.user_id,
                username=t.username,
                email=t.email,
                subject=t.subject,
                category=t.category,
                priority=t.priority,
                status=t.status,
                created_at=t.created_at.isoformat() if isinstance(t.created_at, datetime) else t.created_at,
                updated_at=t.updated_at.isoformat() if isinstance(t.updated_at, datetime) else t.updated_at,
                unread_admin=t.unread_admin,
                unread_user=t.unread_user,
                message_count=t.message_count,
                assigned_to=t.assigned_to,
                is_escalated=t.is_escalated
            ) for t in tickets
        ]
    }


@router.patch("/admin/tickets/{ticket_id}/status")
async def update_ticket_status(
    ticket_id: str,
    request: UpdateTicketStatusRequest,
    authorization: str = Header(None),
    db: HostingDatabase = Depends(get_hosting_db)
):
    """Update ticket status (admin only)"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")
    
    try:
        token = authorization.replace("Bearer ", "")
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        role = payload.get("role", "user")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    
    if role not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get ticket
    ticket = await db.get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Update status
    old_status = ticket.status
    ticket.status = request.status
    
    if request.status == "resolved":
        ticket.resolved_at = datetime.utcnow()
    elif request.status == "closed":
        ticket.closed_at = datetime.utcnow()
    
    await db.update_ticket(ticket)
    
    # Send email notification to user
    email_body = f"""
Your support ticket #{ticket_id[:8]} status has been updated:

{old_status.upper()} → {request.status.upper()}

Subject: {ticket.subject}

View ticket: https://yourapp.com/hosting/tickets/{ticket_id}
"""
    
    await send_ticket_email(
        to_email=ticket.email,
        subject=f"Ticket Status Updated: {ticket.subject}",
        body=email_body,
        ticket_id=ticket_id,
        message_id=str(uuid.uuid4()),
        in_reply_to=ticket.email_message_id
    )
    
    return {
        "success": True,
        "message": f"Ticket status updated to {request.status}"
    }


# Inbound email webhook
@router.post("/webhooks/inbound-email")
async def handle_inbound_email(
    email_data: dict,
    db: HostingDatabase = Depends(get_hosting_db)
):
    """
    Handle inbound email replies
    This endpoint will be called by email service webhook
    """
    # Parse email data
    from_email = email_data.get("from")
    subject = email_data.get("subject", "")
    body = email_data.get("body", "")
    message_id = email_data.get("message_id")
    in_reply_to = email_data.get("in_reply_to")
    
    # Try to find ticket by In-Reply-To header
    ticket = None
    if in_reply_to:
        ticket = await db.get_ticket_by_email_id(in_reply_to)
    
    # Fallback: parse ticket ID from subject [Ticket #xxx]
    if not ticket:
        import re
        match = re.search(r'\[Ticket #([a-f0-9-]+)\]', subject)
        if match:
            ticket_id = match.group(1)
            # Find full ticket ID
            tickets = await db.get_all_tickets(limit=1000)
            for t in tickets:
                if t.id.startswith(ticket_id):
                    ticket = t
                    break
    
    if not ticket:
        return {"success": False, "error": "Ticket not found"}
    
    # Create message from email
    new_message = SupportMessage(
        id=str(uuid.uuid4()),
        ticket_id=ticket.id,
        content=body,
        is_admin=False,  # Assume user reply (could check admin email list)
        author_id=ticket.user_id,
        author_name=ticket.username,
        source="email",
        created_at=datetime.utcnow(),
        email_message_id=message_id
    )
    
    await db.create_message(new_message)
    
    return {
        "success": True,
        "ticket_id": ticket.id,
        "message": "Reply added to ticket"
    }
