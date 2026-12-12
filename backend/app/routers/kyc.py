
import logging
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.core.security import get_current_user, get_admin_supabase
from app.providers.ninja_sandbox import NinjaSandboxProvider

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/kyc",
    tags=["KYC Verification"],
)




class KYCRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id_type: Literal["nin", "bvn", "ndl", "passport"] = Field(alias="idType")
    id_number: str = Field(alias="idNumber", min_length=5)
    first_name: str = Field(alias="firstName", min_length=1)
    last_name: str = Field(alias="lastName", min_length=1)
    date_of_birth: str | None = Field(default=None, alias="dateOfBirth")


@router.post("/start")
def start_kyc(
    data: KYCRequest,
    current_user=Depends(get_current_user),
    admin_db=Depends(get_admin_supabase),
):
    if data.id_type == "passport" and not data.date_of_birth:
        raise HTTPException(
            status_code=422,
            detail="Date of birth is required for passport verification.",
        )

    user_id = str(current_user.id)

    try:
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
                detail="User profile not found.",
            )

        country_code = profile.data[0].get("country_code")
        ninja_provider = NinjaSandboxProvider()

        result = ninja_provider.verify_identity(
            id_type=data.id_type,
            id_number=data.id_number.strip(),
            first_name=data.first_name.strip(),
            last_name=data.last_name.strip(),
            date_of_birth=data.date_of_birth,
        )

        if not result.get("found", False):
            status = "rejected"
        elif result.get("recommendation") == "reject":
            status = "rejected"
        elif (
            result.get("recommendation") == "accept"
            or result.get("verified") is True
        ):
            status = "in_progress"
        else:
            status = "pending"

        now = datetime.now(timezone.utc).isoformat()

        record = {
            "user_id": user_id,
            "provider": "ninja_sandbox",
            "provider_reference": result.get("reference") or f"ninja_{user_id}_{int(datetime.now(timezone.utc).timestamp())}",
            "country_code": country_code,
            "status": status,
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
            raise RuntimeError("Could not save the KYC verification record.")

        admin_db.table("profiles").update({
            "kyc_status": status,
            "updated_at": now,
        }).eq("id", user_id).execute()

        return {
            "message": "Identity verification completed.",
            "verification": saved.data[0],
            "result": {
                "found": result.get("found"),
                "verified": result.get("verified"),
                "score": result.get("score"),
                "recommendation": result.get("recommendation"),
                "mismatches": result.get("mismatches"),
            },
            "provider": "ninja_sandbox",
            "environment": "sandbox",
        }

    except HTTPException:
        raise
    except RuntimeError as exc:
        logger.exception("Ninja Sandbox verification failed.")
        raise HTTPException(
            status_code=502,
            detail="Ninja Sandbox could not complete identity verification.",
        ) from exc
    except Exception as exc:
        logger.exception("KYC start failed.")
        raise HTTPException(
            status_code=500,
            detail="Could not save identity verification.",
        ) from exc


@router.get("/status")
def get_kyc_status(
    current_user=Depends(get_current_user),
    admin_db=Depends(get_admin_supabase),
):
    try:
        response = (
            admin_db.table("kyc_verifications")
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
            "provider": response.data[0].get("provider"),
            "environment": "sandbox",
        }

    except Exception as exc:
        logger.exception("KYC status retrieval failed.")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve verification status.",
        ) from exc
