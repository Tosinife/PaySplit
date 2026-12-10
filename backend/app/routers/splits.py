
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.security import get_current_user, get_user_supabase
from app.services.splits import execute_salary_split

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/splits",
    tags=["Salary Splits"]
)


@router.post("/run/{salary_payment_id}")
def run_salary_split(
    salary_payment_id: UUID,
    current_user=Depends(get_current_user),
    client=Depends(get_user_supabase),
):
    """Execute a split for a confirmed salary payment belonging to the user."""
    try:
        payment = (
            client.table("salary_payments")
            .select("id")
            .eq("id", str(salary_payment_id))
            .eq("user_id", str(current_user.id))
            .limit(1)
            .execute()
        )

        if not payment.data:
            raise HTTPException(
                status_code=404,
                detail="Salary payment not found."
            )

        return execute_salary_split(str(salary_payment_id))

    except HTTPException:
        raise

    except Exception:
        logger.exception("Salary split execution failed")
        raise HTTPException(
            status_code=400,
            detail="Could not execute salary split. Check payment status and ledger records."
        )


@router.get("/history")
def get_split_history(
    limit: int = Query(default=50, ge=1, le=100),
    current_user=Depends(get_current_user),
    client=Depends(get_user_supabase),
):
    """Return the user's split runs and their allocation details."""
    try:
        runs_response = (
            client.table("split_runs")
            .select("*")
            .eq("user_id", str(current_user.id))
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )

        runs = runs_response.data or []

        if not runs:
            return {
                "count": 0,
                "runs": []
            }

        run_ids = [run["id"] for run in runs]

        allocations_response = (
            client.table("split_allocations")
            .select("*")
            .eq("user_id", str(current_user.id))
            .in_("split_run_id", run_ids)
            .order("priority")
            .order("created_at")
            .execute()
        )

        allocations = allocations_response.data or []

        allocations_by_run = {}

        for allocation in allocations:
            run_id = allocation["split_run_id"]
            allocations_by_run.setdefault(run_id, []).append(allocation)

        for run in runs:
            run["allocations"] = allocations_by_run.get(run["id"], [])

        return {
            "count": len(runs),
            "runs": runs
        }

    except Exception:
        logger.exception("Could not retrieve split history")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve split history."
        )
