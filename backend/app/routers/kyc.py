
import logging
from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from supabase_client import supabase
from app.core.config import DEVELOPMENT_MODE
from app.core.security import (
    get_current_user,
    require_admin,
    get_admin_supabase,
)
from app.providers.development_verification import (
    DevelopmentVerificationProvider,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/kyc",
    tags=["KYC Verification"]
)

verification_provider = DevelopmentVerificationProvider()


class DevelopmentKYCResult(BaseModel):
    status: Literal[
        "pending",
        "in_progress",
        "verified",
        "rejected",
        "expired",
        "failed",
    ]
    liveness_status: Literal[
        "pending",
        "passed",
        "failed",
    ]


@router.post("/start")
def start_kyc(
    current_user=Depends(get_current_user),
    admin_db=Depends(get_admin_supabase)
):
    if not DEVELOPMENT_MODE:
        raise HTTPException(
            status_code=503,
            detail="No live KYC provider is configured."
        )

    user_id = str(current_user.id)

    try:
        existing = (
            admin_db.table("kyc_verifications")
            .select("*")
            .eq("user_id", user_id)
            .in_("status", ["pending", "in_progress"])
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )

        if existing.data:
            return {
                "message": "You already have an active verification.",
                "verification": existing.data[0],
                "development_only": True,
            }

        profile = (
            admin_db.table("profiles")
            .select("country_code")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )

        if not profile.data:
            raise HTTPException(
                status_code=404,
                detail="User profile not found."
            )

        country_code = profile.data[0]["country_code"]

        result = verification_provider.start_verification(
            user_id=user_id,
            email=current_user.email,
            country_code=country_code,
        )

        now = datetime.now(timezone.utc).isoformat()

        record = {
            "user_id": user_id,
            "provider": "development",
            "provider_reference": result["provider_reference"],
            "country_code": country_code,
            "status": "pending",
            "liveness_status": "pending",
            "created_at": now,
            "updated_at": now,
        }

        saved = (
            admin_db.table("kyc_verifications")
            .insert(record)
            .execute()
        )

        if not saved.data:
            raise RuntimeError("Verification record was not saved.")

        (
            admin_db.table("profiles")
            .update({"kyc_status": "pending"})
            .eq("id", user_id)
            .execute()
        )

        return {
            "message": result["message"],
            "verification": saved.data[0],
            "development_only": True,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("KYC start failed")
        raise HTTPException(
            status_code=500,
            detail="Could not start identity verification."
        )


@router.get("/status")
def get_kyc_status(current_user=Depends(get_current_user)):
    try:
        response = (
            supabase.table("kyc_verifications")
            .select("*")
            .eq("user_id", str(current_user.id))
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )

        if not response.data:
            return {
                "status": "not_started",
                "message": "Identity verification has not started.",
            }

        return {
            "verification": response.data[0],
            "development_only": (
                response.data[0]["provider"] == "development"
            ),
        }

    except Exception:
        logger.exception("KYC status retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve verification status."
        )


@router.post("/development/{verification_id}/result")
def set_development_kyc_result(
    verification_id: UUID,
    data: DevelopmentKYCResult,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase),
):
    if not DEVELOPMENT_MODE:
        raise HTTPException(
            status_code=403,
            detail="Development KYC simulation is disabled."
        )

    if data.status == "verified" and data.liveness_status != "passed":
        raise HTTPException(
            status_code=422,
            detail="Identity can only be verified when liveness has passed."
        )

    try:
        existing = (
            admin_db.table("kyc_verifications")
            .select("id, user_id, provider")
            .eq("id", str(verification_id))
            .limit(1)
            .execute()
        )

        if not existing.data:
            raise HTTPException(
                status_code=404,
                detail="KYC verification record not found."
            )

        record = existing.data[0]

        if record["provider"] != "development":
            raise HTTPException(
                status_code=403,
                detail="Only development verification records can be simulated."
            )

        now = datetime.now(timezone.utc).isoformat()

        updated = (
            admin_db.table("kyc_verifications")
            .update({
                "status": data.status,
                "liveness_status": data.liveness_status,
                "updated_at": now,
            })
            .eq("id", str(verification_id))
            .execute()
        )

        profile_status = (
            "rejected" if data.status == "failed"
            else data.status
        )

        if data.status == "verified":
            profile_status = "verified"

        admin_db.table("profiles").update({
            "kyc_status": profile_status,
            "updated_at": now,
        }).eq("id", record["user_id"]).execute()

        return {
            "message": "Development KYC result saved.",
            "verification": updated.data[0],
            "profile_kyc_status": profile_status,
            "development_only": True,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Development KYC result update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not update development KYC result."
        )
