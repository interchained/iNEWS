from fastapi import APIRouter, Request, Depends, HTTPException
from auth import get_current_user, require_role
from database import RedisDB
from models import SupportTicket, SupportTicketCreate, SupportTicketReply
from datetime import datetime
import secrets
from utils.email_sender import email_sender

router = APIRouter()

@router.post("/public/tickets")
async def create_support_ticket(
    ticket_data: SupportTicketCreate,
    request: Request
):
    """
    Create a new support ticket (public endpoint)
    Sends friendly thank you email to user and notification to support team
    """
    db = RedisDB(request.app.state.redis)
    
    # Generate unique ticket ID and thread ID
    ticket_id = f"TKT-{secrets.token_urlsafe(8)}"
    thread_id = f"thread-{secrets.token_urlsafe(12)}"
    
    ticket = SupportTicket(
        id=ticket_id,
        name=ticket_data.name,
        email=ticket_data.email,
        subject=ticket_data.subject,
        message=ticket_data.message,
        priority=ticket_data.priority,
        status="open",
        created_at=datetime.utcnow().isoformat(),
        updated_at=datetime.utcnow().isoformat(),
        thread_id=thread_id,
        replies=[]
    )
    
    # Save to database
    await db.create_support_ticket(ticket)
    
    # Send warm thank you email to user with emojis
    try:
        await email_sender.send_support_ticket_confirmation(
            to_email=ticket_data.email,
            name=ticket_data.name,
            ticket_id=ticket_id,
            subject=ticket_data.subject,
            message=ticket_data.message,
            thread_id=thread_id
        )
    except Exception as e:
        print(f"[SUPPORT] Failed to send confirmation email: {e}")
    
    # Send notification to support team
    try:
        support_email = "dev@interchained.org"
        await email_sender.send_support_team_notification(
            ticket_id=ticket_id,
            name=ticket_data.name,
            email=ticket_data.email,
            subject=ticket_data.subject,
            message=ticket_data.message,
            priority=ticket_data.priority,
            thread_id=thread_id
        )
    except Exception as e:
        print(f"[SUPPORT] Failed to send team notification: {e}")
    
    return {
        "success": True,
        "ticket_id": ticket_id,
        "message": "🎉 Thank you! Your support ticket has been created. We'll get back to you soon!"
    }

@router.get("/admin/tickets")
async def get_all_tickets(
    request: Request,
    status: str = None,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all support tickets (admin only)"""
    db = RedisDB(request.app.state.redis)
    tickets = await db.get_all_support_tickets(status_filter=status)
    return tickets

@router.get("/admin/tickets/{ticket_id}")
async def get_ticket(
    ticket_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get a specific support ticket (admin only)"""
    db = RedisDB(request.app.state.redis)
    ticket = await db.get_support_ticket(ticket_id)
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return ticket

@router.post("/admin/tickets/{ticket_id}/reply")
async def reply_to_ticket(
    ticket_id: str,
    reply_data: SupportTicketReply,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Reply to a support ticket (admin only)
    Sends email reply in the same thread
    """
    db = RedisDB(request.app.state.redis)
    ticket = await db.get_support_ticket(ticket_id)
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Add reply to ticket
    reply = {
        "id": secrets.token_urlsafe(8),
        "message": reply_data.message,
        "from_email": current_user["email"],
        "from_name": current_user.get("display_name", current_user["username"]),
        "is_staff": True,
        "created_at": datetime.utcnow().isoformat()
    }
    
    ticket.replies.append(reply)
    ticket.updated_at = datetime.utcnow().isoformat()
    ticket.status = "in_progress"
    
    await db.update_support_ticket(ticket)
    
    # Send email reply in the same thread
    try:
        await email_sender.send_support_reply(
            to_email=ticket.email,
            to_name=ticket.name,
            ticket_id=ticket_id,
            subject=ticket.subject,
            reply_message=reply_data.message,
            from_name=reply["from_name"],
            thread_id=ticket.thread_id,
            ticket_url=f"https://your-domain.com/admin/support/{ticket_id}"
        )
    except Exception as e:
        print(f"[SUPPORT] Failed to send reply email: {e}")
    
    return {
        "success": True,
        "message": "Reply sent successfully",
        "reply": reply
    }

@router.put("/admin/tickets/{ticket_id}/status")
async def update_ticket_status(
    ticket_id: str,
    status: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Update ticket status (admin only)"""
    db = RedisDB(request.app.state.redis)
    ticket = await db.get_support_ticket(ticket_id)
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    ticket.status = status
    ticket.updated_at = datetime.utcnow().isoformat()
    
    await db.update_support_ticket(ticket)
    
    return {
        "success": True,
        "ticket": ticket
    }

@router.get("/public/tickets/{ticket_id}")
async def get_public_ticket(
    ticket_id: str,
    email: str,
    request: Request
):
    """Get ticket status by ID and email (public endpoint for tracking)"""
    db = RedisDB(request.app.state.redis)
    ticket = await db.get_support_ticket(ticket_id)
    
    if not ticket or ticket.email != email:
        raise HTTPException(status_code=404, detail="Ticket not found or email mismatch")
    
    # Return limited info for public
    return {
        "id": ticket.id,
        "subject": ticket.subject,
        "status": ticket.status,
        "created_at": ticket.created_at,
        "updated_at": ticket.updated_at,
        "replies_count": len(ticket.replies)
    }
