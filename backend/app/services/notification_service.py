import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from ..config import settings


def send_email(to: str, subject: str, html_body: str) -> None:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to
    msg.attach(MIMEText(html_body, "html"))

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.EMAIL_FROM, [to], msg.as_string())


def send_otp_email(to: str, otp: str) -> None:
    html = f"""
    <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#020617;color:#fff;border-radius:16px;">
      <h2 style="background:linear-gradient(90deg,#3b82f6,#06b6d4);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">HealthAI</h2>
      <p>Your one-time login code is:</p>
      <div style="font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:20px;background:rgba(59,130,246,0.15);border-radius:12px;margin:20px 0;">{otp}</div>
      <p style="color:#94a3b8;font-size:13px;">Expires in 10 minutes. If you didn't request this, ignore this email.</p>
    </div>
    """
    send_email(to, "Your HealthAI login code", html)
