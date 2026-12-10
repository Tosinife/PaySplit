
import logging
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.config import DEVELOPMENT_MODE
from app.core.security import (
    get_user_supabase,
    get_current_user,
    get_admin_supabase,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/salary-accounts",
    tags=["Salary Accounts"]
)


@router.get("/me")
def get_my_salary_account(
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        response = (
            db.table("salary_accounts")
            .select(
                "id, provider, account_name, account_number, "
                "bank_name, currency, status, metadata, "
                "created_at, updated_at"
            )
            .eq("user_id", str(current_user.id))
            .limit(1)
            .execute()
        )

        if not response.data:
            return {
                "has_salary_account": False,
                "message": "No salary account has been provisioned yet."
            }

        account = response.data[0]

        return {
            "has_salary_account": True,
            "salary_account": account,
            "demo_only": account.get("metadata", {}).get("demo_only", False)
        }

    except Exception:
        logger.exception("Salary account retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve salary account."
        )


@router.post("/demo", status_code=201)
def provision_demo_salary_account(
    current_user=Depends(get_current_user),
    admin_db=Depends(get_admin_supabase)
):
    if not DEVELOPMENT_MODE:
        raise HTTPException(
            status_code=403,
            detail="Demo salary account provisioning is disabled."
        )

    user_id = str(current_user.id)

    try:
        profile_response = (
            admin_db.table("profiles")
            .select("full_name, preferred_currency, kyc_status")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )

        if not profile_response.data:
            raise HTTPException(
                status_code=404,
                detail="User profile not found."
            )

        profile = profile_response.data[0]

        if profile["kyc_status"] != "verified":
            raise HTTPException(
                status_code=403,
                detail="Complete identity verification before provisioning."
            )

        verification_response = (
            admin_db.table("kyc_verifications")
            .select("id")
            .eq("user_id", user_id)
            .eq("provider", "development")
            .eq("status", "verified")
            .eq("liveness_status", "passed")
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )

        if not verification_response.data:
            raise HTTPException(
                status_code=403,
                detail="Verified identity and passed liveness are required."
            )

        existing = (
            admin_db.table("salary_accounts")
            .select("id")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        if existing.data:
            raise HTTPException(
                status_code=409,
                detail="A salary account already exists for this user."
            )

        currency = (
            profile.get("preferred_currency") or "NGN"
        ).upper()

        if len(currency) != 3:
            raise HTTPException(
                status_code=400,
                detail="Invalid preferred currency."
            )

        demo_reference = f"demo_{uuid4().hex}"

        account_data = {
            "user_id": user_id,
            "provider": "development",
            "provider_account_id": demo_reference,
            "account_name": profile.get("full_name") or "PaySplit Demo User",
            "account_number": f"DEMO-{uuid4().hex[:8].upper()}",
            "bank_name": "PaySplit Demo Bank (Simulated)",
            "currency": currency,
            "status": "active",
            "metadata": {
                "demo_only": True,
                "real_bank_account": False,
                "notice": "This is a simulated account. It cannot receive real transfers."
            }
        }

        saved = (
            admin_db.table("salary_accounts")
            .insert(account_data)
            .execute()
        )

        if not saved.data:
            raise RuntimeError("Demo salary account was not created.")

        return {
            "message": "Demo salary account created successfully.",
            "salary_account": saved.data[0],
            "demo_only": True,
            "notice": "This account is simulated and cannot receive real bank transfers."
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Demo salary account provisioning failed")
        raise HTTPException(
            status_code=500,
            detail="Could not provision demo salary account."
        )
