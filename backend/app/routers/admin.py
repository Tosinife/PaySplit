
import logging

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.core.config import DEVELOPMENT_MODE
from app.core.security import require_admin, get_admin_supabase

logger = logging.getLogger(__name__)


class DemoSalaryPaymentRequest(BaseModel):
    user_id: UUID
    amount_minor: int = Field(gt=0)
    reference: str = Field(
        min_length=1,
        max_length=100,
        pattern=r"^[A-Za-z0-9_-]+$"
    )


router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"]
)


@router.get("/dashboard")
def get_admin_dashboard(
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    try:
        # Count customer accounts only, excluding administrators.
        response = (
            admin_db.table("profiles")
            .select("id, role, kyc_status")
            .eq("role", "user")
            .execute()
        )

        users = response.data or []

        total_users = len(users)

        verified_users = sum(
            1 for user in users
            if user.get("kyc_status") == "verified"
        )

        # Retrieve confirmed salary payments.
        payments = []
        offset = 0
        page_size = 1000

        while True:
            payment_response = (
                admin_db.table("salary_payments")
                .select("amount_minor, currency")
                .eq("status", "confirmed")
                .range(offset, offset + page_size - 1)
                .execute()
            )

            page = payment_response.data or []
            payments.extend(page)

            if len(page) < page_size:
                break

            offset += page_size

        # Keep payment totals separate for each currency.
        salary_totals = {}

        for payment in payments:
            currency = payment.get("currency") or "NGN"

            salary_totals.setdefault(
                currency,
                {
                    "currency": currency,
                    "amount_minor": 0,
                    "payment_count": 0
                }
            )

            salary_totals[currency]["amount_minor"] += (
                payment.get("amount_minor") or 0
            )
            salary_totals[currency]["payment_count"] += 1

        return {
            "total_users": total_users,
            "verified_users": verified_users,
            "unverified_users": total_users - verified_users,
            "confirmed_salary_payments": list(salary_totals.values()),
            "admin_email": admin.email
        }

    except Exception:
        logger.exception("Admin dashboard retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not load admin dashboard."
        )


@router.get("/users")
def get_admin_users(
    search: str | None = Query(default=None, max_length=100),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    try:
        columns = (
            "id, full_name, phone, country_code, "
            "preferred_currency, kyc_status, role, created_at"
        )

        if search and search.strip():
            term = search.strip()

            # Search names, but return customers only.
            name_response = (
                admin_db.table("profiles")
                .select(columns)
                .eq("role", "user")
                .ilike("full_name", f"%{term}%")
                .execute()
            )

            # Search phone numbers, but return customers only.
            phone_response = (
                admin_db.table("profiles")
                .select(columns)
                .eq("role", "user")
                .ilike("phone", f"%{term}%")
                .execute()
            )

            # Merge results without returning duplicate users.
            users_by_id = {}

            for user in name_response.data or []:
                users_by_id[user["id"]] = user

            for user in phone_response.data or []:
                users_by_id[user["id"]] = user

            users = list(users_by_id.values())

            users.sort(
                key=lambda user: user.get("created_at") or "",
                reverse=True
            )

        else:
            response = (
                admin_db.table("profiles")
                .select(columns)
                .eq("role", "user")
                .order("created_at", desc=True)
                .execute()
            )

            users = response.data or []

        return {
            "users": users,
            "count": len(users)
        }

    except Exception:
        logger.exception("Admin user search failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve users."
        )


@router.get("/users/{user_id}")
def get_admin_user_details(
    user_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    """Allow administrators to inspect an individual customer account."""
    try:
        profile_response = (
            admin_db.table("profiles")
            .select("*")
            .eq("id", user_id)
            .eq("role", "user")
            .limit(1)
            .execute()
        )

        if not profile_response.data:
            raise HTTPException(
                status_code=404,
                detail="User not found."
            )

        def get_user_records(table_name: str):
            response = (
                admin_db.table(table_name)
                .select("*")
                .eq("user_id", user_id)
                .limit(100)
                .execute()
            )
            return response.data or []

        return {
            "profile": profile_response.data[0],
            "kyc_verifications": get_user_records("kyc_verifications"),
            "salary_accounts": get_user_records("salary_accounts"),
            "wallets": get_user_records("wallets"),
            "beneficiaries": get_user_records("beneficiaries"),
            "split_rules": get_user_records("split_rules"),
            "salary_payments": get_user_records("salary_payments"),
            "ledger_transactions": get_user_records("ledger_transactions"),
            "split_runs": get_user_records("split_runs")
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Admin user details retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve user details."
        )


@router.get("/split-runs")
def get_admin_split_runs(
    limit: int = 50,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    """Allow administrators to inspect split runs and allocations."""
    try:
        if limit < 1 or limit > 100:
            raise HTTPException(
                status_code=422,
                detail="Limit must be between 1 and 100."
            )

        runs_response = (
            admin_db.table("split_runs")
            .select("*")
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
            admin_db.table("split_allocations")
            .select("*")
            .in_("split_run_id", run_ids)
            .order("priority")
            .order("created_at")
            .execute()
        )

        allocations_by_run = {}

        for allocation in allocations_response.data or []:
            run_id = allocation["split_run_id"]

            allocations_by_run.setdefault(
                run_id, []
            ).append(allocation)

        for run in runs:
            run["allocations"] = allocations_by_run.get(
                run["id"], []
            )

        return {
            "count": len(runs),
            "runs": runs
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Admin split-run retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve split runs."
        )


@router.get("/salary-payments")
def get_admin_salary_payments(
    limit: int = 10,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    try:
        if limit < 1 or limit > 100:
            raise HTTPException(
                status_code=422,
                detail="Limit must be between 1 and 100."
            )

        # Return only the fields needed by the admin dashboard.
        response = (
            admin_db.table("salary_payments")
            .select(
                "id, user_id, reference, amount_minor, "
                "currency, status, created_at"
            )
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )

        payments = response.data or []

        user_ids = list({
            payment["user_id"]
            for payment in payments
            if payment.get("user_id")
        })

        profiles = {}

        if user_ids:
            profile_response = (
                admin_db.table("profiles")
                .select("id, full_name")
                .eq("role", "user")
                .in_("id", user_ids)
                .execute()
            )

            profiles = {
                profile["id"]: profile
                for profile in profile_response.data or []
            }

        for payment in payments:
            payment["user"] = profiles.get(
                payment.get("user_id")
            )

        return {
            "count": len(payments),
            "payments": payments
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Admin salary payment retrieval failed")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve salary payments."
        )


@router.post("/demo-salary-payments")
def create_demo_salary_payment(
    data: DemoSalaryPaymentRequest,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_supabase)
):
    if not DEVELOPMENT_MODE:
        raise HTTPException(
            status_code=403,
            detail="Demo salary payments are disabled."
        )

    try:
        # Find the user's active demo salary account.
        account_response = (
            admin_db.table("salary_accounts")
            .select("id, user_id, currency, status, provider, metadata")
            .eq("user_id", str(data.user_id))
            .eq("provider", "development")
            .eq("status", "active")
            .limit(1)
            .execute()
        )

        if not account_response.data:
            raise HTTPException(
                status_code=404,
                detail="User has no active demo salary account."
            )

        account = account_response.data[0]

        if account.get("metadata", {}).get("demo_only") is not True:
            raise HTTPException(
                status_code=403,
                detail="This is not a demo salary account."
            )

        # Record the simulated salary receipt.
        payment_response = admin_db.rpc(
            "post_demo_salary_payment",
            {
                "p_user_id": str(data.user_id),
                "p_salary_account_id": account["id"],
                "p_provider_payment_id": data.reference,
                "p_reference": data.reference,
                "p_amount_minor": data.amount_minor,
                "p_currency": account["currency"],
                "p_metadata": {
                    "initiated_by": str(admin.id),
                    "demo_only": True
                }
            }
        ).execute()

        payment_result = payment_response.data

        if not payment_result or not payment_result.get("success"):
            raise RuntimeError(
                "Demo salary payment could not be posted."
            )

        # Execute the existing salary split engine.
        split_response = admin_db.rpc(
            "execute_salary_split",
            {
                "p_salary_payment_id": payment_result["salary_payment_id"]
            }
        ).execute()

        return {
            "message": "Demo salary payment processed.",
            "demo_only": True,
            "payment": payment_result,
            "split": split_response.data
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Demo salary payment failed")
        raise HTTPException(
            status_code=500,
            detail="Could not process demo salary payment."
        )
