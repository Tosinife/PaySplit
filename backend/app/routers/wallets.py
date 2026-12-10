
import logging
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user, get_user_supabase

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/wallets",
    tags=["Wallets"]
)


class WalletCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(default="savings", min_length=2, max_length=50)
    target_minor: int | None = Field(default=None, gt=0)
    currency: str = Field(default="NGN", min_length=3, max_length=3)


class WalletUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    target_minor: int | None = Field(default=None, gt=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)


def format_wallet(item):
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item["category"],
        "target_minor": item["target_minor"],
        "currency": item["currency"],
        "created_at": item["created_at"],
        "updated_at": item["updated_at"]
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_wallet(
    data: WalletCreate,
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        wallet_data = data.model_dump()
        wallet_data["user_id"] = str(current_user.id)
        wallet_data["category"] = wallet_data["category"].lower()
        wallet_data["currency"] = wallet_data["currency"].upper()

        response = (
            db.table("wallets")
            .insert(wallet_data)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Could not create wallet."
            )

        return {
            "message": "Wallet created successfully.",
            "wallet": format_wallet(response.data[0])
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Wallet creation failed")
        raise HTTPException(
            status_code=500,
            detail="Could not create wallet."
        )



@router.get("/")
def get_wallets(
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase),
):
    user_id = str(current_user.id)

    try:
        # Get the user's wallets.
        wallet_response = (
            db.table("wallets")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )

        wallets = wallet_response.data or []

        if not wallets:
            return {"count": 0, "wallets": []}

        wallet_ids = [wallet["id"] for wallet in wallets]

        # Get ledger accounts belonging to these wallets.
        account_response = (
            db.table("ledger_accounts")
            .select("id,wallet_id")
            .eq("user_id", user_id)
            .eq("account_type", "wallet")
            .in_("wallet_id", wallet_ids)
            .execute()
        )

        accounts = account_response.data or []

        balances = {wallet_id: 0 for wallet_id in wallet_ids}

        if accounts:
            account_ids = [account["id"] for account in accounts]

            # Only posted transactions can affect wallet balances.
            transaction_response = (
                db.table("ledger_transactions")
                .select("id")
                .eq("user_id", user_id)
                .eq("status", "posted")
                .execute()
            )

            transaction_ids = [
                transaction["id"]
                for transaction in (transaction_response.data or [])
            ]

            if transaction_ids:
                entry_response = (
                    db.table("ledger_entries")
                    .select("account_id,direction,amount_minor")
                    .in_("account_id", account_ids)
                    .in_("transaction_id", transaction_ids)
                    .execute()
                )

                account_to_wallet = {
                    account["id"]: account["wallet_id"]
                    for account in accounts
                }

                for entry in entry_response.data or []:
                    wallet_id = account_to_wallet.get(entry["account_id"])
                    amount = entry["amount_minor"]

                    if wallet_id is None:
                        continue

                    if entry["direction"] == "credit":
                        balances[wallet_id] += amount
                    elif entry["direction"] == "debit":
                        balances[wallet_id] -= amount

        result = []

        for wallet in wallets:
            formatted = format_wallet(wallet)
            formatted["balance_minor"] = balances[wallet["id"]]
            result.append(formatted)

        return {
            "count": len(result),
            "wallets": result,
        }

    except Exception:
        logger.exception("Wallet retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve wallets.",
        )


@router.patch("/{wallet_id}")
def update_wallet(
    wallet_id: UUID,
    data: WalletUpdate,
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
                detail="Provide at least one field to update."
            )

        if "category" in updates:
            updates["category"] = updates["category"].lower()

        if "currency" in updates:
            updates["currency"] = updates["currency"].upper()

        updates["updated_at"] = datetime.now(timezone.utc).isoformat()

        response = (
            db.table("wallets")
            .update(updates)
            .eq("id", str(wallet_id))
            .eq("user_id", str(current_user.id))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found."
            )

        return {
            "message": "Wallet updated successfully.",
            "wallet": format_wallet(response.data[0])
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Wallet update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not update wallet."
        )


@router.delete("/{wallet_id}")
def delete_wallet(
    wallet_id: UUID,
    current_user=Depends(get_current_user),
    db=Depends(get_user_supabase)
):
    try:
        response = (
            db.table("wallets")
            .delete()
            .eq("id", str(wallet_id))
            .eq("user_id", str(current_user.id))
            .select("id")
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found or it cannot be deleted."
            )

        return {
            "message": "Wallet deleted successfully."
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Wallet deletion failed")
        raise HTTPException(
            status_code=409,
            detail="Wallet cannot be deleted while it is in use."
        )
