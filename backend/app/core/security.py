
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import create_client

from supabase_client import supabase
from app.core.config import SUPABASE_URL, SUPABASE_SECRET_KEY


bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    try:
        response = supabase.auth.get_user(credentials.credentials)

        if not response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token."
            )

        return response.user

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not authenticate user."
        )


def get_admin_supabase():
    return create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)


def get_user_role(user_id: str):
    try:
        response = (
            get_admin_supabase()
            .table("profiles")
            .select("role")
            .eq("id", str(user_id))
            .limit(1)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User profile not found."
            )

        return response.data[0].get("role") or "user"

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not verify account permissions."
        )


def require_admin(
    current_user=Depends(get_current_user)
):
    role = get_user_role(current_user.id)

    if role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required."
        )

    return current_user


def require_customer(
    current_user=Depends(get_current_user)
):
    role = get_user_role(current_user.id)

    if role != "user":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account access required."
        )

    return current_user


def get_user_supabase(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    current_user=Depends(require_customer)
):
    """Create a database client for an authenticated customer."""
    client = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)
    client.postgrest.auth(credentials.credentials)
    return client
