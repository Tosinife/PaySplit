
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from supabase_client import supabase
from supabase import create_client
from app.core.config import SUPABASE_URL, SUPABASE_SECRET_KEY
from app.core.security import get_current_user, get_user_role


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

FRONTEND_CALLBACK_URL = "http://localhost:5173/auth/callback"


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=7, max_length=20)
    country_code: str = Field(default="NG", min_length=2, max_length=2)
    preferred_currency: str = Field(default="NGN", min_length=3, max_length=3)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshSessionRequest(BaseModel):
    refresh_token: str


class ResendConfirmationRequest(BaseModel):
    email: EmailStr


@router.post("/register")
def register_user(data: RegisterRequest):
    try:
        response = supabase.auth.sign_up({
            "email": data.email,
            "password": data.password,
            "options": {
                "email_redirect_to": FRONTEND_CALLBACK_URL,
                "data": {
                    "full_name": data.full_name.strip(),
                    "phone": data.phone.strip()
                }
            }
        })

        if not response.user:
            raise HTTPException(
                status_code=400,
                detail="Registration could not be completed."
            )

        user_id = str(response.user.id)
        now = datetime.now(timezone.utc).isoformat()

        profile_data = {
            "id": user_id,
            "full_name": data.full_name.strip(),
            "phone": data.phone.strip(),
            "country_code": data.country_code.upper(),
            "preferred_currency": data.preferred_currency.upper(),
            "kyc_status": "pending",
            "created_at": now,
            "updated_at": now
        }

        profile_response = (
            supabase.table("profiles")
            .upsert(profile_data, on_conflict="id")
            .execute()
        )

        if not profile_response.data:
            raise RuntimeError("Profile creation returned no data.")

        return {
            "message": "Registration successful. Check your email and click the confirmation link to activate your account.",
            "user_id": user_id,
            "email": data.email,
            "profile": {
                "full_name": data.full_name.strip(),
                "country_code": data.country_code.upper(),
                "preferred_currency": data.preferred_currency.upper(),
                "kyc_status": "pending"
            }
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Registration or profile creation failed")
        raise HTTPException(
            status_code=400,
            detail="Registration could not be completed. Check the backend terminal for details."
        )


@router.post("/resend-confirmation")
def resend_confirmation_email(data: ResendConfirmationRequest):
    try:
        supabase.auth.resend({
            "type": "signup",
            "email": data.email,
            "options": {
                "email_redirect_to": FRONTEND_CALLBACK_URL
            }
        })

        return {
            "message": "A new confirmation link has been sent to your email."
        }

    except Exception:
        logger.exception("Resending confirmation email failed")
        raise HTTPException(
            status_code=400,
            detail="Could not resend the confirmation email. Please try again."
        )


@router.post("/login")
def login_user(data: LoginRequest):
    try:
        response = supabase.auth.sign_in_with_password({
            "email": data.email,
            "password": data.password
        })

        if not response.session:
            raise HTTPException(
                status_code=401,
                detail="Login failed. No active session was returned."
            )

        return {
            "message": "Login successful",
            "user_id": response.user.id,
            "access_token": response.session.access_token,
            "refresh_token": response.session.refresh_token,
            "token_type": "bearer"
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Supabase login failed")
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password, or login could not be completed."
        )


@router.post("/refresh")
def refresh_session(data: RefreshSessionRequest):
    try:
        auth_client = create_client(
            SUPABASE_URL,
            SUPABASE_SECRET_KEY
        )

        response = auth_client.auth.refresh_session(
            data.refresh_token
        )

        if not response.session:
            raise HTTPException(
                status_code=401,
                detail="Session expired. Please log in again."
            )

        return {
            "access_token": response.session.access_token,
            "refresh_token": response.session.refresh_token,
            "token_type": "bearer"
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Session refresh failed")
        raise HTTPException(
            status_code=401,
            detail="Session expired. Please log in again."
        )


@router.get("/me")
def get_my_account(current_user=Depends(get_current_user)):
    role = get_user_role(current_user.id)

    return {
        "message": "You are authenticated",
        "user_id": str(current_user.id),
        "email": current_user.email,
        "role": role
    }
