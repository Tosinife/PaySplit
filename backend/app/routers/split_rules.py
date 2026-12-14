
import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, model_validator
from postgrest.exceptions import APIError

from app.core.security import get_current_user, get_user_supabase

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/split-rules", tags=["Split Rules"])


# -------------------------
# REQUEST MODELS
# -------------------------

class SplitRuleCreate(BaseModel):
    rule_name: str = Field(default="Untitled rule", min_length=2, max_length=80)

    destination_type: Literal["wallet", "beneficiary"]
    allocation_type: Literal["fixed", "percentage"]

    wallet_id: UUID | None = None
    beneficiary_id: UUID | None = None

    amount_minor: int | None = Field(default=None, gt=0)
    percentage: Decimal | None = Field(default=None, gt=0, le=100)

    currency: str = Field(min_length=3, max_length=3)
    priority: int = Field(ge=1, le=10)

    status: Literal["draft", "active", "paused"] = "draft"
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_rule(self):
        self.rule_name = self.rule_name.strip()

        if len(self.rule_name) < 2:
            raise ValueError("Rule name must contain at least 2 characters.")

        if self.destination_type == "wallet":
            if self.wallet_id is None:
                raise ValueError("Wallet rules require a wallet_id")
            if self.beneficiary_id is not None:
                raise ValueError("Wallet rules must not have a beneficiary_id")

        if self.destination_type == "beneficiary":
            if self.beneficiary_id is None:
                raise ValueError("Beneficiary rules require a beneficiary_id")
            if self.wallet_id is not None:
                raise ValueError("Beneficiary rules must not have a wallet_id")

        if self.allocation_type == "fixed":
            if self.amount_minor is None:
                raise ValueError("Fixed rules require amount_minor")
            if self.percentage is not None:
                raise ValueError("Fixed rules must not have a percentage")

        if self.allocation_type == "percentage":
            if self.percentage is None:
                raise ValueError("Percentage rules require a percentage")
            if self.amount_minor is not None:
                raise ValueError("Percentage rules must not have amount_minor")

        # Keep the legacy field synchronized with the lifecycle status.
        self.is_active = self.status == "active"

        return self


class SplitRuleUpdate(BaseModel):
    rule_name: str | None = Field(default=None, min_length=2, max_length=80)

    destination_type: Literal["wallet", "beneficiary"] | None = None
    allocation_type: Literal["fixed", "percentage"] | None = None

    wallet_id: UUID | None = None
    beneficiary_id: UUID | None = None

    amount_minor: int | None = Field(default=None, gt=0)
    percentage: Decimal | None = Field(default=None, gt=0, le=100)

    currency: str | None = Field(default=None, min_length=3, max_length=3)
    priority: int | None = Field(default=None, ge=1, le=10)

    status: Literal["draft", "active", "paused"] | None = None
    is_active: bool | None = None


# -------------------------
# HELPER FUNCTIONS
# -------------------------

def get_active_percentage_total(client, user_id, exclude_id=None):
    query = (
        client.table("split_rules")
        .select("id, percentage")
        .eq("user_id", str(user_id))
        .eq("status", "active")
        .eq("is_active", True)
        .eq("allocation_type", "percentage")
    )

    response = query.execute()

    total = Decimal("0")

    for rule in response.data:
        if exclude_id and rule["id"] == str(exclude_id):
            continue

        if rule["percentage"] is not None:
            total += Decimal(str(rule["percentage"]))

    return total


def validate_percentage_allocation(
    client,
    user_id,
    percentage,
    exclude_id=None
):
    existing_total = get_active_percentage_total(
        client,
        user_id,
        exclude_id
    )

    if existing_total + percentage > Decimal("100"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Active percentage allocations cannot exceed 100%."
        )


def handle_database_error(error: APIError, operation: str):
    error_code = getattr(error, "code", None)

    if error_code == "23505":
        raise HTTPException(
            status_code=409,
            detail="This Wallet or Beneficiary already has a split rule."
        )

    if error_code == "23503":
        raise HTTPException(
            status_code=400,
            detail="The selected Wallet or Beneficiary does not exist or does not belong to your account."
        )

    if error_code == "23514":
        raise HTTPException(
            status_code=422,
            detail="The split rule violates a database constraint."
        )

    if error_code == "42501":
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to perform this operation."
        )

    logger.error("Database error during %s: %s", operation, error)

    raise HTTPException(
        status_code=500,
        detail=f"Could not {operation}."
    )


# -------------------------
# CREATE SPLIT RULE
# -------------------------

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_split_rule(
    rule: SplitRuleCreate,
    client=Depends(get_user_supabase),
    current_user=Depends(get_current_user)
):
    try:
        # New rules are always created in Draft unless the request
        # explicitly supplies another lifecycle status.
        data = rule.model_dump(mode="json", exclude={"is_active"})
        data["currency"] = data["currency"].upper()
        data["user_id"] = str(current_user.id)
        data["is_active"] = rule.status == "active"

        if (
            rule.status == "active"
            and rule.allocation_type == "percentage"
        ):
            validate_percentage_allocation(
                client,
                current_user.id,
                rule.percentage
            )

        response = client.table("split_rules").insert(data).execute()

        return {
            "message": "Split rule created successfully",
            "rule": response.data[0]
        }

    except APIError as error:
        handle_database_error(error, "create split rule")

    except HTTPException:
        raise

    except Exception:
        logger.exception("Unexpected error while creating split rule")
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while creating the split rule."
        )


# -------------------------
# GET ALL SPLIT RULES
# -------------------------

@router.get("/")
def get_split_rules(
    client=Depends(get_user_supabase),
    current_user=Depends(get_current_user)
):
    try:
        response = (
            client.table("split_rules")
            .select("*")
            .eq("user_id", str(current_user.id))
            .order("priority")
            .order("created_at")
            .order("id")
            .execute()
        )

        return {
            "count": len(response.data),
            "rules": response.data
        }

    except Exception:
        logger.exception("Could not retrieve split rules")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve split rules."
        )


# -------------------------
# UPDATE SPLIT RULE
# -------------------------

@router.patch("/{rule_id}")
def update_split_rule(
    rule_id: UUID,
    updates: SplitRuleUpdate,
    client=Depends(get_user_supabase),
    current_user=Depends(get_current_user)
):
    try:
        existing_response = (
            client.table("split_rules")
            .select("*")
            .eq("id", str(rule_id))
            .eq("user_id", str(current_user.id))
            .limit(1)
            .execute()
        )

        if not existing_response.data:
            raise HTTPException(status_code=404, detail="Split rule not found.")

        existing_rule = existing_response.data[0]

        changes = updates.model_dump(
            exclude_unset=True,
            mode="json"
        )

        # Support older frontend clients that still send is_active.
        if "status" not in changes and "is_active" in changes:
            changes["status"] = (
                "active" if changes["is_active"] else "paused"
            )

        merged_rule = {
            **existing_rule,
            **changes
        }

        validated_rule = SplitRuleCreate.model_validate(merged_rule)

        update_data = validated_rule.model_dump(mode="json")
        update_data["currency"] = update_data["currency"].upper()
        update_data["updated_at"] = datetime.now(
            timezone.utc
        ).isoformat()

        if (
            validated_rule.status == "active"
            and validated_rule.allocation_type == "percentage"
        ):
            validate_percentage_allocation(
                client,
                current_user.id,
                validated_rule.percentage,
                exclude_id=rule_id
            )

        response = (
            client.table("split_rules")
            .update(update_data)
            .eq("id", str(rule_id))
            .eq("user_id", str(current_user.id))
            .execute()
        )

        if not response.data:
            raise HTTPException(status_code=404, detail="Split rule not found.")

        return {
            "message": "Split rule updated successfully",
            "rule": response.data[0]
        }

    except APIError as error:
        handle_database_error(error, "update split rule")

    except HTTPException:
        raise

    except Exception:
        logger.exception("Unexpected error while updating split rule")
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while updating the split rule."
        )


# -------------------------
# DELETE SPLIT RULE
# -------------------------

@router.delete("/{rule_id}")
def delete_split_rule(
    rule_id: UUID,
    client=Depends(get_user_supabase),
    current_user=Depends(get_current_user)
):
    try:
        response = (
            client.table("split_rules")
            .delete()
            .eq("id", str(rule_id))
            .eq("user_id", str(current_user.id))
            .execute()
        )

        if not response.data:
            raise HTTPException(status_code=404, detail="Split rule not found.")

        return {
            "message": "Split rule deleted successfully",
            "deleted_id": str(rule_id)
        }

    except APIError as error:
        handle_database_error(error, "delete split rule")

    except HTTPException:
        raise

    except Exception:
        logger.exception("Unexpected error while deleting split rule")
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while deleting the split rule."
        )
