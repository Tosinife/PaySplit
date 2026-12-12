
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from supabase import create_client

from supabase_client import supabase

from app.core.config import (
    SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    FRONTEND_CALLBACK_URL,
    PASSWORD_RESET_REDIRECT_URL,
)

from app.core.security import (
    get_current_user,
    get_user_role,
    get_admin_supabase,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# =========================================================
# REQUEST MODELS
# =========================================================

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


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    code: str
    password: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    first_name: str | None = Field(default=None, max_length=75)
    last_name: str | None = Field(default=None, max_length=75)
    phone_number: str | None = Field(default=None, max_length=20)
    employer: str | None = Field(default=None, max_length=150)
    monthly_salary: float | None = Field(default=None, ge=0)
    expected_payday: int | None = Field(default=None, ge=1, le=31)


class NotificationPreferencesUpdate(BaseModel):
    push_notifications: bool | None = None
    sms_alerts: bool | None = None
    email_notifications: bool | None = None
    salary_payment_notifications: bool | None = None
    split_allocation_notifications: bool | None = None
    wallet_activity_notifications: bool | None = None
    security_alerts: bool | None = None


# =========================================================
# DEFAULT NOTIFICATION SETTINGS
# =========================================================

NOTIFICATION_DEFAULTS = {
    "push_notifications": True,
    "sms_alerts": True,
    "email_notifications": True,
    "salary_payment_notifications": True,
    "split_allocation_notifications": True,
    "wallet_activity_notifications": True,
    "security_alerts": True,
}


# =========================================================
# PROFILE FORMATTER
# =========================================================

def format_profile(user, profile):
    full_name = (profile.get("full_name") or "").strip()
    name_parts = full_name.split()

    return {
        "message": "Account information retrieved successfully.",
        "user_id": str(user.id),
        "email": user.email,
        "role": get_user_role(user.id),
        "full_name": full_name,
        "first_name": name_parts[0] if name_parts else "",
        "last_name": " ".join(name_parts[1:]) if len(name_parts) > 1 else "",
        "phone_number": profile.get("phone") or "",
        "employer": profile.get("employer") or "",
        "monthly_salary": profile.get("monthly_salary"),
        "expected_payday": profile.get("expected_payday"),
        "country_code": profile.get("country_code") or "NG",
        "preferred_currency": profile.get("preferred_currency") or "NGN",
        "kyc_status": profile.get("kyc_status"),
    }


# =========================================================
# REGISTRATION
# =========================================================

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

        logger.warning(
            "SIGNUP CHECK: user_received=%s, identities_count=%s, session_created=%s",
            bool(response.user),
            len(response.user.identities or []) if response.user else 0,
            bool(response.session)
        )

        if not response.user:
            raise HTTPException(
                status_code=400,
                detail="Registration could not be completed."
            )

        user_id = str(response.user.id)

        admin_supabase = get_admin_supabase()
        auth_check = admin_supabase.auth.admin.get_user_by_id(user_id)

        if not auth_check.user:
            raise RuntimeError(
                "Supabase Auth did not persist the newly registered user."
            )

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
            admin_supabase.table("profiles")
            .upsert(profile_data, on_conflict="id")
            .execute()
        )

        if not profile_response.data:
            raise RuntimeError("Profile creation returned no data.")

        return {
            "message": (
                "Registration successful. Check your email and "
                "click the confirmation link to activate your account."
            ),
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
            detail=(
                "Registration could not be completed. "
                "Check the backend terminal for details."
            )
        )


# =========================================================
# RESEND EMAIL CONFIRMATION
# =========================================================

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


# =========================================================
# LOGIN
# =========================================================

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
            "user_id": str(response.user.id),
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


# =========================================================
# REFRESH SESSION
# =========================================================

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


# =========================================================
# CURRENT USER PROFILE
# =========================================================

@router.get("/me")
def get_my_account(current_user=Depends(get_current_user)):
    try:
        admin_db = get_admin_supabase()

        response = (
            admin_db.table("profiles")
            .select(
                "full_name, phone, employer, monthly_salary, "
                "expected_payday, country_code, preferred_currency, "
                "kyc_status"
            )
            .eq("id", str(current_user.id))
            .limit(1)
            .execute()
        )

        profile = response.data[0] if response.data else {}

        return format_profile(current_user, profile)

    except HTTPException:
        raise

    except Exception:
        logger.exception("Account profile retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve your account information."
        )


# =========================================================
# UPDATE PROFILE
# =========================================================

@router.patch("/me")
def update_my_account(
    data: ProfileUpdateRequest,
    current_user=Depends(get_current_user)
):
    try:
        admin_db = get_admin_supabase()
        user_id = str(current_user.id)

        existing_response = (
            admin_db.table("profiles")
            .select("full_name, phone")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )

        if not existing_response.data:
            raise HTTPException(
                status_code=404,
                detail="Your profile could not be found."
            )

        existing_profile = existing_response.data[0]
        updates = {}

        if (
            "first_name" in data.model_fields_set
            or "last_name" in data.model_fields_set
        ):
            current_parts = (
                existing_profile.get("full_name") or ""
            ).split()

            current_first = current_parts[0] if current_parts else ""
            current_last = (
                " ".join(current_parts[1:])
                if len(current_parts) > 1 else ""
            )

            first_name = (
                data.first_name.strip()
                if data.first_name is not None
                else current_first
            )

            last_name = (
                data.last_name.strip()
                if data.last_name is not None
                else current_last
            )

            full_name = f"{first_name} {last_name}".strip()

            if not full_name:
                raise HTTPException(
                    status_code=400,
                    detail="First name and last name cannot both be empty."
                )

            updates["full_name"] = full_name

        if "phone_number" in data.model_fields_set:
            phone = (data.phone_number or "").strip()

            if phone and len(phone) < 7:
                raise HTTPException(
                    status_code=400,
                    detail="Enter a valid phone number."
                )

            updates["phone"] = phone or None

        if "employer" in data.model_fields_set:
            updates["employer"] = (
                data.employer.strip() if data.employer else None
            )

        if "monthly_salary" in data.model_fields_set:
            updates["monthly_salary"] = data.monthly_salary

        if "expected_payday" in data.model_fields_set:
            updates["expected_payday"] = data.expected_payday

        if not updates:
            raise HTTPException(
                status_code=400,
                detail="No profile changes were provided."
            )

        updates["updated_at"] = datetime.now(timezone.utc).isoformat()

        saved_response = (
            admin_db.table("profiles")
            .update(updates)
            .eq("id", user_id)
            .select(
                "full_name, phone, employer, monthly_salary, "
                "expected_payday, country_code, preferred_currency, "
                "kyc_status"
            )
            .execute()
        )

        if not saved_response.data:
            raise RuntimeError("Profile update returned no data.")

        profile = saved_response.data[0]

        logger.info("Profile updated for user %s", user_id)

        return {
            "message": "Your profile has been updated successfully.",
            **format_profile(current_user, profile)
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Account profile update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not save your profile changes. Please try again."
        )


# =========================================================
# GET NOTIFICATION PREFERENCES
# =========================================================

@router.get("/notification-preferences")
def get_notification_preferences(
    current_user=Depends(get_current_user)
):
    try:
        admin_db = get_admin_supabase()
        user_id = str(current_user.id)

        existing = (
            admin_db.table("notification_preferences")
            .select("*")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        if existing.data:
            preferences = existing.data[0]

        else:
            now = datetime.now(timezone.utc).isoformat()

            new_preferences = {
                "user_id": user_id,
                **NOTIFICATION_DEFAULTS,
                "created_at": now,
                "updated_at": now,
            }

            created = (
                admin_db.table("notification_preferences")
                .insert(new_preferences)
                .execute()
            )

            if not created.data:
                raise RuntimeError(
                    "Could not create notification preferences."
                )

            preferences = created.data[0]

        return {
            "message": "Notification preferences retrieved successfully.",
            "preferences": {
                key: preferences.get(key, default)
                for key, default in NOTIFICATION_DEFAULTS.items()
            }
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Notification preferences retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not load notification preferences."
        )


# =========================================================
# UPDATE NOTIFICATION PREFERENCES
# =========================================================

@router.patch("/notification-preferences")
def update_notification_preferences(
    data: NotificationPreferencesUpdate,
    current_user=Depends(get_current_user)
):
    try:
        updates = {
            key: value
            for key, value in data.model_dump(
                exclude_unset=True
            ).items()
            if value is not None
        }

        if not updates:
            raise HTTPException(
                status_code=400,
                detail="No notification preference changes were provided."
            )

        admin_db = get_admin_supabase()
        user_id = str(current_user.id)

        existing = (
            admin_db.table("notification_preferences")
            .select("id")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        now = datetime.now(timezone.utc).isoformat()

        if existing.data:
            saved = (
                admin_db.table("notification_preferences")
                .update({
                    **updates,
                    "updated_at": now,
                })
                .eq("user_id", user_id)
                .select("*")
                .execute()
            )

        else:
            saved = (
                admin_db.table("notification_preferences")
                .insert({
                    "user_id": user_id,
                    **NOTIFICATION_DEFAULTS,
                    **updates,
                    "created_at": now,
                    "updated_at": now,
                })
                .select("*")
                .execute()
            )

        if not saved.data:
            raise RuntimeError(
                "Notification preference update returned no data."
            )

        preferences = saved.data[0]

        return {
            "message": "Notification preferences updated successfully.",
            "preferences": {
                key: preferences.get(key, default)
                for key, default in NOTIFICATION_DEFAULTS.items()
            }
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Notification preferences update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not save notification preferences."
        )


# =========================================================
# FORGOT PASSWORD
# =========================================================

@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordRequest):
    try:
        supabase.auth.reset_password_for_email(
            data.email,
            options={
                "redirect_to": PASSWORD_RESET_REDIRECT_URL
            }
        )

        return {
            "message": (
                "If an account exists with that email, "
                "a password recovery link will be sent."
            )
        }

    except Exception:
        logger.exception("Password recovery email request failed")

        return {
            "message": (
                "If an account exists with that email, "
                "a password recovery link will be sent."
            )
        }


# =========================================================
# RESET PASSWORD USING RECOVERY CODE
# =========================================================

@router.post("/reset-password")
def reset_password(data: ResetPasswordRequest):
    try:
        response = supabase.auth.exchange_code_for_session(data.code)

        if not response.user:
            raise RuntimeError("Recovery session could not be verified.")

        update_response = supabase.auth.update_user({
            "password": data.password
        })

        if not update_response.user:
            raise RuntimeError("Password update was not confirmed.")

        return {
            "message": "Your password has been reset successfully."
        }

    except Exception:
        logger.exception("Password reset failed")
        raise HTTPException(
            status_code=400,
            detail=(
                "Your password reset link is invalid or expired. "
                "Please request a new one."
            )
        )


# =========================================================
# CHANGE PASSWORD WHILE LOGGED IN
# =========================================================

@router.post("/change-password")
def change_password(
    data: ChangePasswordRequest,
    current_user=Depends(get_current_user)
):
    try:
        if data.current_password == data.new_password:
            raise HTTPException(
                status_code=400,
                detail="Your new password must be different from your current password."
            )

        if not current_user.email:
            raise HTTPException(
                status_code=400,
                detail="Your account email could not be retrieved."
            )

        # Create an independent client for password verification.
        auth_client = create_client(
            SUPABASE_URL,
            SUPABASE_SECRET_KEY
        )

        # Verify the user's current password.
        login_response = auth_client.auth.sign_in_with_password({
            "email": current_user.email,
            "password": data.current_password
        })

        if (
            not login_response.user
            or str(login_response.user.id) != str(current_user.id)
            or not login_response.session
        ):
            raise HTTPException(
                status_code=401,
                detail="Your current password is incorrect."
            )

        # Update the password using the verified session.
        update_response = auth_client.auth.update_user({
            "password": data.new_password
        })

        if not update_response.user:
            raise RuntimeError("Password update was not confirmed.")

        logger.info(
            "Password changed successfully for user %s",
            current_user.id
        )

        return {
            "message": "Your password has been changed successfully."
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Password change failed")
        raise HTTPException(
            status_code=400,
            detail="Could not change your password. Check your current password and try again."
        )
