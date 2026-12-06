from fastapi import HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from ..config import settings


def verify_google_token(token: str) -> dict:
    try:
        info = id_token.verify_oauth2_token(token, google_requests.Request(), settings.GOOGLE_CLIENT_ID)
        return info
    except Exception as exc:
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {exc}")
