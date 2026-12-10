
import logging
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user, get_user_supabase


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/beneficiaries",
    tags=["Beneficiaries"]
)


class BeneficiaryCreate(BaseModel):
    account_holder_name: str = Field(min_length=2, max_length=150)
    bank_name: str = Field(min_length=2, max_length=100)
    bank_code: str = Field(min_length=1, max_length=20)
    country_code: str = Field(min_length=2, max_length=2)
    currency: str = Field(min_length=3, max_length=3)


class BeneficiaryUpdate(BaseModel):
    account_holder_name: str | None = Field(default=None, min_length=2, max_length=150)
    bank_name: str | None = Field(default=None, min_length=2, max_length=100)
    bank_code: str | None = Field(default=None, min_length=1, max_length=20)
    country_code: str | None = Field(default=None, min_length=2, max_length=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)


def format_beneficiary(item):
    """Return beneficiary information without exposing internal provider references."""
    return {
        "id": item["id"],
        "account_holder_name": item["account_holder_name"],
        "bank_name": item["bank_name"],
        "bank_code": item["bank_code"],
        "masked_account_number": item["masked_account_number"],
        "country_code": item["country_code"],
        "currency": item["currency"],
        "created_at": item["created_at"],
        "updated_at": item["updated_at"]
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_beneficiary(
    data: BeneficiaryCreate,
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        beneficiary_data = data.model_dump()

        beneficiary_data["country_code"] = beneficiary_data["country_code"].upper()
        beneficiary_data["currency"] = beneficiary_data["currency"].upper()
        beneficiary_data["user_id"] = str(current_user.id)

        response = db.table("beneficiaries").insert(
            beneficiary_data
        ).execute()

        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Could not create beneficiary"
            )

        return {
            "message": "Beneficiary created successfully",
            "beneficiary": format_beneficiary(response.data[0])
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Beneficiary creation failed")
        raise HTTPException(
            status_code=500,
            detail="Could not create beneficiary"
        )


@router.get("/")
def get_beneficiaries(
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        response = (
            db.table("beneficiaries")
            .select("*")
            .eq("user_id", str(current_user.id))
            .order("created_at", desc=True)
            .execute()
        )

        return {
            "count": len(response.data),
            "beneficiaries": [
                format_beneficiary(item) for item in response.data
            ]
        }

    except Exception:
        logger.exception("Fetching beneficiaries failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve beneficiaries"
        )


@router.patch("/{beneficiary_id}")
def update_beneficiary(
    beneficiary_id: UUID,
    data: BeneficiaryUpdate,
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        updates = data.model_dump(
            exclude_unset=True,
            exclude_none=True
        )

        if not updates:
            raise HTTPException(
                status_code=400,
                detail="Provide at least one field to update"
            )

        if "country_code" in updates:
            updates["country_code"] = updates["country_code"].upper()

        if "currency" in updates:
            updates["currency"] = updates["currency"].upper()

        updates["updated_at"] = datetime.now(timezone.utc).isoformat()

        response = (
            db.table("beneficiaries")
            .update(updates)
            .eq("id", str(beneficiary_id))
            .eq("user_id", str(current_user.id))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Beneficiary not found"
            )

        return {
            "message": "Beneficiary updated successfully",
            "beneficiary": format_beneficiary(response.data[0])
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Beneficiary update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not update beneficiary"
        )


@router.delete("/{beneficiary_id}")
def delete_beneficiary(
    beneficiary_id: UUID,
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        response = (
            db.table("beneficiaries")
            .delete()
            .eq("id", str(beneficiary_id))
            .eq("user_id", str(current_user.id))
            .select("id")
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Beneficiary not found"
            )

        return {
            "message": "Beneficiary deleted successfully"
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Beneficiary deletion failed")
        raise HTTPException(
            status_code=500,
            detail="Could not delete beneficiary"
        )
