
from typing import Any

from supabase_client import supabase


def ensure_user_ledger_accounts(user_id: str) -> dict[str, Any]:
    """
    Initialize missing ledger accounts for a user.
    Safe to retry because the database function prevents duplicates.
    """
    response = supabase.rpc(
        "ensure_user_ledger_accounts",
        {"p_user_id": user_id},
    ).execute()

    return response.data


def post_verified_salary_payment(
    user_id: str,
    salary_account_id: str,
    provider: str,
    provider_payment_id: str,
    reference: str,
    amount_minor: int,
    currency: str,
    paid_at: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Post a salary payment only after independent provider verification.

    Never call this with unverified provider data.
    """
    response = supabase.rpc(
        "post_verified_salary_payment",
        {
            "p_user_id": user_id,
            "p_salary_account_id": salary_account_id,
            "p_provider": provider,
            "p_provider_payment_id": provider_payment_id,
            "p_reference": reference,
            "p_amount_minor": amount_minor,
            "p_currency": currency.upper(),
            "p_paid_at": paid_at,
            "p_metadata": metadata or {},
        },
    ).execute()

    return response.data
