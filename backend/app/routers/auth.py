
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from supabase_client import supabase
from app.core.security import get_current_user


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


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


@router.post("/register")
def register_user(data: RegisterRequest):
    try:
        # Create the Supabase Auth account.
        response = supabase.auth.sign_up({
            "email": data.email,
            "password": data.password,
            "options": {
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

        # Create the user's profile using the backend service client.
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
            "message": "Registration successful. Check your email if confirmation is required.",
            "user_id": user_id,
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



@router.get("/me")
def get_my_account(current_user=Depends(get_current_user)):
    return {
        "message": "You are authenticated",
        "user_id": current_user.id,
        "email": current_user.email
    }

