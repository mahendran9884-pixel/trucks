from __future__ import annotations

import asyncio
import logging
import re
import smtplib
import ssl
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("maruthi.api")


class Settings(BaseSettings):
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    frontend_origins: str = "http://localhost:5173"
    rate_limit_per_hour: int = 8
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    enquiry_email: str = "thebillionaireprashanth2007@gmail.com"
    privacy_notice_version: str = "2026-10-23"
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def origins(self) -> list[str]:
        return [origin.strip().rstrip("/") for origin in self.frontend_origins.split(",") if origin.strip()]


settings = Settings()
api = FastAPI(title="Maruthi Transport API", version="1.0.0")
api.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@api.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
        response.headers.setdefault("Pragma", "no-cache")
    return response


NameText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
PhoneText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=7, max_length=20)]
LocationText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=200)]


class EnquiryInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: NameText
    phone: PhoneText
    email: EmailStr | None = None
    location: LocationText
    item_id: UUID
    quantity: str | None = Field(default=None, max_length=100)
    details: str | None = Field(default=None, max_length=2000)
    privacy_consent: bool

    @field_validator("privacy_consent")
    @classmethod
    def require_privacy_consent(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError("Privacy consent is required before submitting an enquiry.")
        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        normalized = re.sub(r"[\s().-]", "", value)
        if not re.fullmatch(r"\+?\d{7,15}", normalized):
            raise ValueError("Enter a valid phone number with 7–15 digits.")
        return normalized

    @field_validator("quantity", "details")
    @classmethod
    def normalize_optional(cls, value: str | None) -> str | None:
        return value or None


def send_enquiry_notification(payload: EnquiryInput, item: dict[str, str]) -> bool:
    if not settings.smtp_host or not settings.smtp_from_email:
        logger.warning("Enquiry email not sent: configure SMTP_HOST and SMTP_FROM_EMAIL.")
        return False
    if bool(settings.smtp_username) != bool(settings.smtp_password):
        logger.error("Enquiry email not sent: configure both SMTP_USERNAME and SMTP_PASSWORD.")
        return False

    message = EmailMessage()
    message["Subject"] = "New website enquiry - Maruthi Transport"
    message["From"] = settings.smtp_from_email
    message["To"] = settings.enquiry_email
    if payload.email:
        message["Reply-To"] = str(payload.email)
    message.set_content(
        "\n".join(
            [
                "A new enquiry was submitted on the Maruthi Transport website.",
                "",
                f"Name: {payload.name}",
                f"Phone: {payload.phone}",
                f"Email: {payload.email or 'Not provided'}",
                f"Delivery area: {payload.location}",
                f"Request: {item['name']} ({item['item_type']})",
                f"Quantity / scale: {payload.quantity or 'Not specified'}",
                f"Additional details: {payload.details or 'None provided'}",
            ]
        )
    )

    try:
        tls_context = ssl.create_default_context()
        if settings.smtp_port == 465:
            with smtplib.SMTP_SSL(
                settings.smtp_host,
                settings.smtp_port,
                timeout=15,
                context=tls_context,
            ) as server:
                if settings.smtp_username:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(message)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                server.ehlo()
                server.starttls(context=tls_context)
                server.ehlo()
                if settings.smtp_username:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        logger.warning("Enquiry email delivery failed (%s).", type(exc).__name__)
        return False
    return True


rate_buckets: dict[str, deque[float]] = defaultdict(deque)
MAX_TRACKED_CLIENTS = 10_000


def check_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    expired_clients = [
        ip for ip, requests in rate_buckets.items()
        if not requests or now - requests[-1] >= 3600
    ]
    for ip in expired_clients:
        del rate_buckets[ip]
    if client_ip not in rate_buckets and len(rate_buckets) >= MAX_TRACKED_CLIENTS:
        raise HTTPException(status_code=429, detail="Enquiry service is busy. Please try again shortly.")
    bucket = rate_buckets[client_ip]
    while bucket and now - bucket[0] >= 3600:
        bucket.popleft()
    if len(bucket) >= max(1, settings.rate_limit_per_hour):
        oldest_request = bucket[0]
        retry_after = max(1, int(3600 - (now - oldest_request)))
        raise HTTPException(
            status_code=429,
            detail="Too many enquiries from this connection. Please try again later.",
            headers={
                "Retry-After": str(retry_after),
                "X-RateLimit-Limit": str(max(1, settings.rate_limit_per_hour)),
                "X-RateLimit-Remaining": "0",
                "X-RateLimit-Reset": str(int(now + retry_after)),
            },
        )
    bucket.append(now)


def client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-vercel-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",", 1)[0].strip()
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",", 1)[0].strip()
    return request.client.host if request.client else "unknown"


def supabase_headers() -> dict[str, str]:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        logger.error("Supabase server configuration is missing.")
        raise HTTPException(status_code=503, detail="Enquiry service is not configured yet. Please contact us directly.")
    return {
        "apikey": settings.supabase_service_role_key,
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


@api.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "maruthi-transport-api"}


@api.post("/api/enquiries", status_code=status.HTTP_201_CREATED)
async def submit_enquiry(payload: EnquiryInput, request: Request) -> dict[str, str | bool]:
    check_rate_limit(client_ip(request))
    headers = supabase_headers()
    base_url = settings.supabase_url.rstrip("/") + "/rest/v1"
    timeout = httpx.Timeout(10.0, connect=5.0)
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            item_response = await client.get(
                f"{base_url}/catalogue_items",
                params={"id": f"eq.{payload.item_id}", "is_active": "eq.true", "select": "id,name,item_type"},
                headers=headers,
            )
            item_response.raise_for_status()
            items = item_response.json()
            if not items:
                raise HTTPException(status_code=422, detail="That item is no longer available. Please refresh and choose another.")
            item = items[0]
            row = {
                "name": payload.name,
                "phone": payload.phone,
                "email": str(payload.email) if payload.email else None,
                "location": payload.location,
                "item_id": str(payload.item_id),
                "item_name": item["name"],
                "item_type": item["item_type"],
                "quantity": payload.quantity,
                "details": payload.details,
                "privacy_consent": payload.privacy_consent,
                "privacy_consent_at": datetime.now(timezone.utc).isoformat(),
                "privacy_notice_version": settings.privacy_notice_version,
                "status": "new",
            }
            response = await client.post(
                f"{base_url}/customer_enquiries",
                json=row,
                headers={**headers, "Prefer": "return=minimal"},
            )
            response.raise_for_status()
    except HTTPException:
        raise
    except httpx.HTTPStatusError as exc:
        logger.error("Supabase rejected an enquiry (HTTP %s).", exc.response.status_code)
        raise HTTPException(status_code=502, detail="We could not save your enquiry right now. Please try again.") from exc
    except (httpx.TimeoutException, httpx.RequestError) as exc:
        logger.warning("Supabase request failed: %s", exc)
        raise HTTPException(status_code=503, detail="Enquiry service is temporarily unavailable. Please try again shortly.") from exc
    except (ValueError, KeyError) as exc:
        logger.exception("Unexpected Supabase response while saving enquiry.")
        raise HTTPException(status_code=502, detail="The enquiry service returned an unexpected response.") from exc
    email_sent = await asyncio.to_thread(send_enquiry_notification, payload, item)
    return {"message": "Enquiry received successfully.", "notification_sent": email_sent}
