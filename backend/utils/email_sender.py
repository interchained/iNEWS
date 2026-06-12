import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Optional, Any
import os
import re

class EmailSender:
    """
    Beautiful email sender for subscription confirmations
    Uses Mail-in-a-Box SMTP server
    """
    
    def __init__(self):
        self.smtp_host = os.getenv("SMTP_HOST", "mail.example.com")
        self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
        self.smtp_username = os.getenv("SMTP_USERNAME", "")
        self.smtp_password = os.getenv("SMTP_PASSWORD", "")
        self.from_email = os.getenv("SMTP_FROM_EMAIL", "dev@interchained.org")
        self.from_name = os.getenv("SMTP_FROM_NAME", "Interchained Node Operators Protocol")
        
    def _render_template(self, template_content: str, data: Dict[str, Any]) -> str:
        """
        Simple Mustache-style template rendering
        Supports {{variable}} and {{#variable}}...{{/variable}} syntax
        """
        result = template_content
        
        # Handle conditional blocks {{#variable}}...{{/variable}}
        def replace_conditional(match):
            var_name = match.group(1)
            block_content = match.group(2)
            
            # If variable exists and is truthy, include the block
            if var_name in data and data[var_name]:
                # Render variables inside the block
                return self._render_simple_vars(block_content, data)
            return ""
        
        # Process conditional blocks
        result = re.sub(
            r'\{\{#(\w+)\}\}(.*?)\{\{/\1\}\}',
            replace_conditional,
            result,
            flags=re.DOTALL
        )
        
        # Render remaining simple variables
        result = self._render_simple_vars(result, data)
        
        return result
    
    def _render_simple_vars(self, content: str, data: Dict[str, Any]) -> str:
        """Render simple {{variable}} placeholders"""
        for key, value in data.items():
            placeholder = f"{{{{{key}}}}}"
            content = content.replace(placeholder, str(value))
        return content
    
    async def send_subscription_confirmation(
        self,
        to_email: str,
        tier_name: str,
        duration_days: int,
        boost_percentage: float,
        node_limit: str,
        airdrop_amount: float,
        order_id: str,
        payment_id: str,
        amount_paid: str,
        currency: str,
        invoice_id: Optional[str] = None,
        dashboard_url: str = "https://your-domain.com/dashboard",
        logo_url: str = "/images/interchained-logo.png"
    ) -> bool:
        """
        Send a beautiful subscription confirmation email
        
        Returns True if sent successfully, False otherwise
        """
        
        try:
            # Prepare template data
            template_data = {
                "tier_name": tier_name,
                "duration_days": duration_days,
                "boost_percentage": boost_percentage,
                "node_limit": node_limit,
                "airdrop_amount": airdrop_amount,
                "order_id": order_id,
                "payment_id": payment_id,
                "invoice_id": invoice_id or "",
                "amount_paid": amount_paid,
                "currency": currency,
                "dashboard_url": dashboard_url,
                "logo_url": logo_url
            }
            
            # Load templates with absolute path
            import os
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/subscription_confirmation.html")
            text_template_path = os.path.join(base_dir, "templates/emails/subscription_confirmation.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            # Render templates
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message
            message = MIMEMultipart('alternative')
            message['Subject'] = f"🎉 Your {tier_name} Subscription is Active!"
            message['From'] = f"{self.from_name} <{self.from_email}>"
            message['To'] = to_email
            
            # Attach both plain text and HTML versions
            text_part = MIMEText(text_content, 'plain', 'utf-8')
            html_part = MIMEText(html_content, 'html', 'utf-8')
            
            message.attach(text_part)
            message.attach(html_part)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
            
        except Exception as e:
            print(f"Failed to send email to {to_email}: {str(e)}")
            return False
    
    async def send_subscription_activated(
        self,
        to_email: str,
        username: str,
        tier_name: str,
        duration_days: int,
        boost_percentage: float,
        node_limit: str,
        airdrop_amount: float,
        expires_at: str,
        dashboard_url: str = "https://your-domain.com/dashboard",
        logo_url: str = "/images/interchained-logo.png"
    ) -> bool:
        """
        Send a premium VIP-styled subscription activation email
        
        Returns True if sent successfully, False otherwise
        """
        
        try:
            # Prepare template data
            template_data = {
                "username": username,
                "tier_name": tier_name,
                "duration_days": duration_days,
                "boost_percentage": boost_percentage,
                "node_limit": node_limit,
                "airdrop_amount": airdrop_amount,
                "expires_at": expires_at,
                "dashboard_url": dashboard_url,
                "logo_url": logo_url
            }
            
            # Load templates with absolute path
            import os
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/subscription_activated.html")
            text_template_path = os.path.join(base_dir, "templates/emails/subscription_activated.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            # Render templates
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message
            message = MIMEMultipart('alternative')
            message['Subject'] = f"👑 Your {tier_name} Subscription is Now Active!"
            message['From'] = f"{self.from_name} <{self.from_email}>"
            message['To'] = to_email
            
            # Attach both plain text and HTML versions
            text_part = MIMEText(text_content, 'plain', 'utf-8')
            html_part = MIMEText(html_content, 'html', 'utf-8')
            
            message.attach(text_part)
            message.attach(html_part)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
            
        except Exception as e:
            print(f"Failed to send activation email to {to_email}: {str(e)}")
            return False
    
    async def send_subscription_invoice(
        self,
        to_email: str,
        tier_name: str,
        duration_days: int,
        price_usd: float,
        boost_percentage: float,
        airdrop_amount: float,
        node_limit: str,
        order_id: str,
        invoice_id: str,
        payment_url: str,
        recovery_url: str = "https://your-domain.com/recover-purchase"
    ) -> bool:
        """
        Send subscription invoice email with payment details
        
        Returns True if sent successfully, False otherwise
        """
        
        try:
            # Prepare template data
            template_data = {
                "tier_name": tier_name,
                "duration_days": duration_days,
                "price_usd": f"{price_usd:.2f}",
                "boost_percentage": boost_percentage,
                "airdrop_amount": airdrop_amount,
                "node_limit": node_limit,
                "order_id": order_id,
                "invoice_id": invoice_id,
                "payment_url": payment_url,
                "recovery_url": recovery_url
            }
            
            # Load templates with absolute path
            import os
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/subscription_invoice.html")
            text_template_path = os.path.join(base_dir, "templates/emails/subscription_invoice.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            # Render templates
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message
            message = MIMEMultipart('alternative')
            message['Subject'] = f"📧 Invoice for {tier_name} Subscription - ${price_usd:.2f}"
            message['From'] = f"{self.from_name} <{self.from_email}>"
            message['To'] = to_email
            
            # Attach both plain text and HTML versions
            text_part = MIMEText(text_content, 'plain', 'utf-8')
            html_part = MIMEText(html_content, 'html', 'utf-8')
            
            message.attach(text_part)
            message.attach(html_part)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
            
        except Exception as e:
            print(f"Failed to send invoice email to {to_email}: {str(e)}")
            return False
    
    async def send_custom_html_broadcast(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: str = ""
    ) -> bool:
        """
        Send a custom HTML email (used for admin broadcasts)
        
        Returns True if sent successfully, False otherwise
        """
        
        try:
            # Create message
            message = MIMEMultipart('alternative')
            message['Subject'] = subject
            message['From'] = f"{self.from_name} <{self.from_email}>"
            message['To'] = to_email
            
            # Attach both plain text and HTML versions
            if text_content:
                text_part = MIMEText(text_content, 'plain', 'utf-8')
                message.attach(text_part)
            
            html_part = MIMEText(html_content, 'html', 'utf-8')
            message.attach(html_part)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
            
        except Exception as e:
            print(f"Failed to send custom email to {to_email}: {str(e)}")
            return False
    
    async def send_support_ticket_confirmation(
        self,
        to_email: str,
        name: str,
        ticket_id: str,
        subject: str,
        message: str,
        thread_id: str
    ) -> bool:
        """
        Send warm, friendly support ticket confirmation to user
        """
        try:
            # Load templates
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/support_confirmation.html")
            text_template_path = os.path.join(base_dir, "templates/emails/support_confirmation.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            template_data = {
                "name": name,
                "ticket_id": ticket_id,
                "subject": subject,
                "message": message,
                "support_url": f"https://your-domain.com/support/track/{ticket_id}"
            }
            
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message with threading
            msg = MIMEMultipart('alternative')
            msg['Subject'] = f"🎉 We got your message! [Ticket #{ticket_id}]"
            msg['From'] = f"{self.from_name} <{self.from_email}>"
            msg['To'] = to_email
            msg['Message-ID'] = f"<{thread_id}@interchained.org>"
            
            msg.attach(MIMEText(text_content, 'plain', 'utf-8'))
            msg.attach(MIMEText(html_content, 'html', 'utf-8'))
            
            await aiosmtplib.send(
                msg,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
        except Exception as e:
            print(f"Failed to send support confirmation to {to_email}: {str(e)}")
            return False
    
    async def send_support_team_notification(
        self,
        ticket_id: str,
        name: str,
        email: str,
        subject: str,
        message: str,
        priority: str,
        thread_id: str
    ) -> bool:
        """
        Send notification to support team about new ticket
        """
        try:
            support_email = os.getenv("SMTP_FROM_EMAIL", "support@interchained.org")
            
            # Load templates
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/support_team_notification.html")
            text_template_path = os.path.join(base_dir, "templates/emails/support_team_notification.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            template_data = {
                "ticket_id": ticket_id,
                "name": name,
                "email": email,
                "subject": subject,
                "message": message,
                "priority": priority,
                "admin_url": f"https://your-domain.com/admin/support/{ticket_id}"
            }
            
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message with threading
            msg = MIMEMultipart('alternative')
            msg['Subject'] = f"🎫 New Support Ticket #{ticket_id} - {priority.upper()}"
            msg['From'] = f"INOP Support System <{self.from_email}>"
            msg['To'] = support_email
            msg['Reply-To'] = email
            msg['Message-ID'] = f"<{thread_id}@interchained.org>"
            
            msg.attach(MIMEText(text_content, 'plain', 'utf-8'))
            msg.attach(MIMEText(html_content, 'html', 'utf-8'))
            
            await aiosmtplib.send(
                msg,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
        except Exception as e:
            print(f"Failed to send support team notification: {str(e)}")
            return False
    
    async def send_support_reply(
        self,
        to_email: str,
        to_name: str,
        ticket_id: str,
        subject: str,
        reply_message: str,
        from_name: str,
        thread_id: str,
        ticket_url: str
    ) -> bool:
        """
        Send reply to support ticket (threaded email)
        """
        try:
            # Load templates
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/support_reply.html")
            text_template_path = os.path.join(base_dir, "templates/emails/support_reply.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            template_data = {
                "to_name": to_name,
                "ticket_id": ticket_id,
                "subject": subject,
                "reply_message": reply_message,
                "from_name": from_name,
                "ticket_url": ticket_url
            }
            
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create threaded message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = f"Re: {subject} [Ticket #{ticket_id}]"
            msg['From'] = f"{from_name} - Interchained Support <{self.from_email}>"
            msg['To'] = to_email
            msg['In-Reply-To'] = f"<{thread_id}@interchained.org>"
            msg['References'] = f"<{thread_id}@interchained.org>"
            
            msg.attach(MIMEText(text_content, 'plain', 'utf-8'))
            msg.attach(MIMEText(html_content, 'html', 'utf-8'))
            
            await aiosmtplib.send(
                msg,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
        except Exception as e:
            print(f"Failed to send support reply to {to_email}: {str(e)}")
            return False
    
    async def send_welcome_email(
        self,
        to_email: str,
        username: str,
        quest_url: str = "https://inews.app/news/quest",
        bonus_amount: str = "20.74"
    ) -> bool:
        """
        Send Bloomberg Terminal-styled welcome email with quest bonus information
        
        Returns True if sent successfully, False otherwise
        """
        try:
            # Prepare template data
            template_data = {
                "username": username,
                "quest_url": quest_url,
                "bonus_amount": bonus_amount
            }
            
            # Load templates
            import os
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            html_template_path = os.path.join(base_dir, "templates/emails/welcome_quest.html")
            text_template_path = os.path.join(base_dir, "templates/emails/welcome_quest.txt")
            
            with open(html_template_path, 'r') as f:
                html_template = f.read()
            
            with open(text_template_path, 'r') as f:
                text_template = f.read()
            
            # Render templates
            html_content = self._render_template(html_template, template_data)
            text_content = self._render_template(text_template, template_data)
            
            # Create message
            message = MIMEMultipart('alternative')
            message['Subject'] = f"🎁 Welcome to iNEWS - Claim Your ${bonus_amount} USDx Bonus!"
            message['From'] = f"iNEWS Platform <{self.from_email}>"
            message['To'] = to_email
            
            # Attach both plain text and HTML versions
            text_part = MIMEText(text_content, 'plain', 'utf-8')
            html_part = MIMEText(html_content, 'html', 'utf-8')
            
            message.attach(text_part)
            message.attach(html_part)
            
            # Send via SMTP
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_username,
                password=self.smtp_password,
                start_tls=True
            )
            
            print(f"✅ Welcome email sent to {to_email} ({username})")
            return True
            
        except Exception as e:
            print(f"❌ Failed to send welcome email to {to_email}: {str(e)}")
            return False


# Global instance
email_sender = EmailSender()
