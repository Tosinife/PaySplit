
import hmac
import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Header, HTTPException

from supabase_client import supabase
from app.core.config import WEBHOOK_RETRY_SECRET
from app.services.webhook_processor import process_paystack_webhook


router = APIRouter(
    prefix="/webhooks",
    tags=["Webhook Retries"],
)

logger = logging.getLogger(__name__)

MAX_WEBHOOK_ATTEMPTS = 5
RETRY_BATCH_SIZE = 50


@router.post("/retry-due")
def retry_due_webhooks(
    x_webhook_retry_secret: str | None = Header(
        default=None,
        alias="X-Webhook-Retry-Secret",
    ),
):
    """Process webhook events whose scheduled retry time has arrived."""

    # 1. Ensure the server has a configured retry secret.
    if not WEBHOOK_RETRY_SECRET:
        logger.error("Webhook retry secret is not configured.")

        raise HTTPException(
            status_code=503,
            detail="Webhook retry worker is not configured.",
        )

    # 2. Authenticate the scheduled worker.
    if (
        not x_webhook_retry_secret
        or not hmac.compare_digest(
            x_webhook_retry_secret,
            WEBHOOK_RETRY_SECRET,
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid retry worker authorization.",
        )

    # 3. Find eligible Paystack events.
    current_time = datetime.now(timezone.utc).isoformat()

    try:
        response = (
            supabase.table("webhook_events")
            .select(
                "provider_event_id,event_type,payload,attempt_count"
            )
            .eq("provider", "paystack")
            .eq("processing_status", "failed")
            .eq("retryable", True)
            .lte("next_retry_at", current_time)
            .lt("attempt_count", MAX_WEBHOOK_ATTEMPTS)
            .order("next_retry_at")
            .limit(RETRY_BATCH_SIZE)
            .execute()
        )

    except Exception:
        logger.exception("Could not fetch due webhook retries.")

        raise HTTPException(
            status_code=500,
            detail="Could not fetch due webhook retries.",
        )

    events = response.data or []

    results: dict[str, Any] = {
        "checked": len(events),
        "processed": 0,
        "deferred": 0,
        "failed": 0,
        "skipped": 0,
    }

    # 4. Process each event through the existing processor.
    for event in events:
        provider_event_id = event.get("provider_event_id")
        event_type = event.get("event_type")
        payload = event.get("payload")

        if (
            not isinstance(provider_event_id, str)
            or not isinstance(event_type, str)
            or not isinstance(payload, dict)
        ):
            logger.error("A webhook retry record has invalid data.")
            results["failed"] += 1
            continue

        event_data = payload.get("data")

        if not isinstance(event_data, dict):
            event_data = {}

        try:
            result = process_paystack_webhook(
                provider_event_id=provider_event_id,
                event_type=event_type,
                event_data=event_data,
            )

            if result.get("claimed") is False:
                results["skipped"] += 1

            elif result.get("verified") is False:
                results["failed"] += 1

            elif result.get("processed"):
                results["processed"] += 1

            else:
                results["deferred"] += 1

        except Exception:
            logger.exception(
                "Scheduled retry failed for webhook %s.",
                provider_event_id,
            )
            results["failed"] += 1

    logger.info(
        "Webhook retry batch completed: %s",
        results,
    )

    return {
        "success": True,
        "message": "Webhook retry batch completed.",
        **results,
    }
