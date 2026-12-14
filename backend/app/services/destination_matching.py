
from typing import Any

from supabase_client import supabase


def normalize_bank_name(value: str) -> str:
    """Normalize bank names for case-insensitive comparison."""
    return " ".join(value.split()).casefold()


def match_paystack_destination(
    receiver_account_number: str | None,
    receiver_bank: str | None,
    currency: str,
) -> dict[str, Any]:
    """
    Match a verified Paystack receiving account to one active
    real Paystack salary account.

    Both account number and bank must match.
    Demo accounts are never eligible.
    This function does not credit money or execute splits.
    """

    if (
        not isinstance(receiver_account_number, str)
        or not receiver_account_number.strip()
    ):
        return {
            "matched": False,
            "message": "Receiving account number is missing.",
        }

    if not isinstance(receiver_bank, str) or not receiver_bank.strip():
        return {
            "matched": False,
            "message": "Receiving bank is missing.",
        }

    if not isinstance(currency, str) or not currency.strip():
        return {
            "matched": False,
            "message": "Payment currency is missing.",
        }

    response = (
        supabase.table("salary_accounts")
        .select(
            "id, user_id, provider, account_number, "
            "bank_name, currency, status, metadata"
        )
        .eq("provider", "paystack")
        .eq("account_number", receiver_account_number.strip())
        .eq("status", "active")
        .execute()
    )

    eligible_accounts = []

    for account in response.data or []:
        metadata = account.get("metadata") or {}

        if not isinstance(metadata, dict):
            continue

        if metadata.get("demo_only") is not False:
            continue

        account_currency = account.get("currency")
        account_bank = account.get("bank_name")

        if (
            not isinstance(account_currency, str)
            or account_currency.upper() != currency.strip().upper()
        ):
            continue

        if (
            not isinstance(account_bank, str)
            or normalize_bank_name(account_bank)
            != normalize_bank_name(receiver_bank)
        ):
            continue

        eligible_accounts.append(account)

    if len(eligible_accounts) == 0:
        return {
            "matched": False,
            "message": (
                "No eligible active Paystack salary account "
                "matches the receiving account and bank."
            ),
        }

    if len(eligible_accounts) > 1:
        return {
            "matched": False,
            "message": (
                "Multiple salary accounts match this destination. "
                "Manual investigation is required."
            ),
        }

    account = eligible_accounts[0]

    return {
        "matched": True,
        "salary_account_id": account["id"],
        "user_id": account["user_id"],
        "account_number": account["account_number"],
        "bank_name": account["bank_name"],
        "currency": account["currency"],
        "message": "Paystack destination matched successfully.",
    }
