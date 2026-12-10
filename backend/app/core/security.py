
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import create_client

from supabase_client import supabase
from app.core.config import SUPABASE_URL, SUPABASE_SECRET_KEY


bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials

    try:
        response = supabase.auth.get_user(token)

        if not response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token"
            )

        return response.user

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not authenticate user"
        )


def get_user_supabase(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    current_user=Depends(get_current_user)
):
    """Create a client scoped to the authenticated user's token."""
    client = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)
    client.postgrest.auth(credentials.credentials)
    return client


def get_admin_supabase():
    """Create a backend-only service client for admin operations."""
    return create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)


def require_admin(
    current_user=Depends(get_current_user),
    admin_db=Depends(get_admin_supabase)
):
    """Allow access only to users with the admin role."""
    try:
        response = (
            admin_db.table("profiles")
            .select("role")
            .eq("id", str(current_user.id))
            .single()
            .execute()
        )

        if not response.data or response.data.get("role") != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrator access required."
            )

        return current_user

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not verify administrator permissions."
        )
