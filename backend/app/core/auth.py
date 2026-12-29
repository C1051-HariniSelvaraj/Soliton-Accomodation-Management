import os
from functools import lru_cache
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import PyJWKClientError, PyJWTError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User

bearer_scheme = HTTPBearer(auto_error=False)


@lru_cache(maxsize=4)
def _get_jwks_client(tenant_id: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(
        f"https://login.microsoftonline.com/{tenant_id}/discovery/v2.0/keys"
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    app_environment = os.getenv("APP_ENV", "development").strip().lower()
    dev_auth_enabled = os.getenv("DEV_AUTH_ENABLED", "").strip().lower() in {
        "1",
        "true",
        "yes",
    }

    if app_environment == "development" and dev_auth_enabled:
        email = os.getenv("DEV_USER_EMAIL", "").strip()
        if not email:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="DEV_USER_EMAIL must be configured when development authentication is enabled.",
            )
        user = db.scalar(
            select(User).where(func.lower(User.email) == email.lower())
        )
    else:
        if credentials is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication is required.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        tenant_id = os.getenv("ENTRA_TENANT_ID", "").strip()
        audience = os.getenv("ENTRA_API_AUDIENCE", "").strip()
        if not tenant_id or not audience:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Entra authentication is not configured.",
            )

        issuer = f"https://login.microsoftonline.com/{tenant_id}/v2.0"
        try:
            signing_key = _get_jwks_client(tenant_id).get_signing_key_from_jwt(
                credentials.credentials
            )
            claims = jwt.decode(
                credentials.credentials,
                signing_key.key,
                algorithms=["RS256"],
                audience=audience,
                issuer=issuer,
            )
            entra_oid = UUID(claims["oid"])
        except (KeyError, ValueError, PyJWKClientError, PyJWTError) as error:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="The access token is invalid.",
                headers={"WWW-Authenticate": "Bearer"},
            ) from error

        user = db.scalar(select(User).where(User.entra_oid == entra_oid))

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No matching employee account was found.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is disabled.",
        )
    if user.role != "EMPLOYEE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="An employee account is required.",
        )
    return user
