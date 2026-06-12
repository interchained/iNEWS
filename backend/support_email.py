"""
Email helper functions for support ticket system
"""
from utils.email_sender import email_sender


async def send_email(
    to_email: str,
    subject: str,
    body: str,
    headers: dict = None
):
    """
    Send email with custom headers for threading
    
    Args:
        to_email: Recipient email
        subject: Email subject
        body: Email body
        headers: Custom headers (Message-ID, In-Reply-To, References, X-Ticket-ID)
    """
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    import aiosmtplib
    
    # Create message
    message = MIMEMultipart('alternative')
    message['Subject'] = subject
    message['From'] = f"{email_sender.from_name} <{email_sender.from_email}>"
    message['To'] = to_email
    
    # Add custom headers for threading
    if headers:
        for key, value in headers.items():
            message[key] = value
    
    # Attach plain text body
    text_part = MIMEText(body, 'plain', 'utf-8')
    message.attach(text_part)
    
    # Send via SMTP
    try:
        await aiosmtplib.send(
            message,
            hostname=email_sender.smtp_host,
            port=email_sender.smtp_port,
            username=email_sender.smtp_username,
            password=email_sender.smtp_password,
            start_tls=True
        )
        return True
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False
