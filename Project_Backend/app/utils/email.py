"""Sending email. Invoked from the API as a FastAPI background job.

If SMTP is not configured (local dev), the email is not sent and is written to the log instead,
so the OTP is visible during development.
"""

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("binova.email")

_PLACEHOLDER_HOSTS = {"", "smtp.example.com"}


def send_email(to: str, subject: str, body: str) -> None:
    if settings.SMTP_HOST in _PLACEHOLDER_HOSTS:
        if settings.is_production:
            logger.error("SMTP is not configured; email to %s was not sent.", to)
            return
        logger.warning("[DEV EMAIL] to=%s subject=%s\n%s", to, subject, body)
        return

    message = EmailMessage()
    message["From"] = settings.MAIL_FROM
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as smtp:
            smtp.starttls()
            if settings.SMTP_USER:
                smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        # background job: errors do not propagate to the request, so keep them in the log
        logger.exception("Could not send email to %s", to)


def send_otp_email(to: str, otp: str) -> None:
    body = (
        f"Your Binova verification code is {otp}.\n\n"
        f"It expires in {settings.OTP_EXPIRE_MINUTES} minutes. "
        "If you didn't ask to reset your password, you can ignore this email."
    )
    send_email(to, "Your Binova password reset code", body)
