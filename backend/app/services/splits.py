from typing import Any

from supabase_client import supabase


def execute_salary_split(salary_payment_id: str) -> dict[str, Any]:
    """
    Execute the database split engine for a confirmed salary payment.

    The database function checks that the salary payment is confirmed
    and that its salary receipt has been posted to the ledger.
    """
    response = supabase.rpc(
        "execute_salary_split",
        {"p_salary_payment_id": salary_payment_id},
    ).execute()

    return response.data