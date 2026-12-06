import hashlib
import hmac

import razorpay

from ..config import settings

_client: razorpay.Client | None = None


def get_client() -> razorpay.Client:
    global _client
    if _client is None:
        _client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    return _client


def create_order(amount_rupees: float, receipt: str, notes: dict | None = None) -> dict:
    return get_client().order.create({
        "amount": int(amount_rupees * 100),
        "currency": "INR",
        "receipt": receipt,
        "notes": notes or {},
    })


def verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    body = f"{order_id}|{payment_id}".encode()
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(), body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)
