
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from supabase_client import supabase

from app.services.destination_matching import (
    match_paystack_destination,
)

from app.services.payment_verification import (
    PaymentVerificationError,
    verify_paystack_payment,
)

from app.providers.paystack import PaystackTemporaryError


logger = logging.getLogger(__name__)


RETRY_DELAYS_MINUTES = {
    1: 1,
    2: 5,
    3: 15,
    4: 30,
}

MAX_WEBHOOK_ATTEMPTS = 5


def update_webhook_event(
    provider: str,
    provider_event_id: str,
    processing_status: str,
    error_message: str | None = None,
    retryable: bool = False,
    retry_delay_minutes: int | None = None,
) -> None:
    """Update webhook status and retry scheduling information."""

    update_data: dict[str, Any] = {
        "processing_status": processing_status,
        "error_message": error_message,
        "retryable": retryable,
        "next_retry_at": None,
    }

    if processing_status == "processed":
        update_data["processed_at"] = (
            datetime.now(timezone.utc).isoformat()
        )
    else:
        update_data["processed_at"] = None

    if retryable and retry_delay_minutes is not None:
        update_data["next_retry_at"] = (
            datetime.now(timezone.utc)
            + timedelta(minutes=retry_delay_minutes)
        ).isoformat()

    result = (
        supabase.table("webhook_events")
        .update(update_data)
        .eq("provider", provider)
        .eq("provider_event_id", provider_event_id)
        .execute()
    )

    if not result.data:
        raise RuntimeError(
            f"Webhook event could not be updated: {provider_event_id}"
        )


def schedule_webhook_retry(
    provider_event_id: str,
    error_message: str,
    attempt_count: int,
) -> None:
    """Schedule a retry when attempts remain."""

    retry_delay = RETRY_DELAYS_MINUTES.get(attempt_count)

    if retry_delay is None:
        logger.error(
            "Webhook %s exhausted its %s attempts.",
            provider_event_id,
            MAX_WEBHOOK_ATTEMPTS,
        )

        update_webhook_event(
            "paystack",
            provider_event_id,
            "failed",
            error_message,
            retryable=False,
        )
        return

    update_webhook_event(
        "paystack",
        provider_event_id,
        "failed",
        error_message,
        retryable=True,
        retry_delay_minutes=retry_delay,
    )

    logger.warning(
        "Webhook %s will be retried in %s minute(s). "
        "Attempt: %s/%s.",
        provider_event_id,
        retry_delay,
        attempt_count,
        MAX_WEBHOOK_ATTEMPTS,
    )


def process_paystack_webhook(
    provider_event_id: str,
    event_type: str,
    event_data: dict[str, Any],
) -> dict[str, Any]:
    """
    Claim and independently verify a Paystack webhook.

    Destination matching is implemented, but salary crediting
    and split execution remain disabled until production safeguards
    and Paystack DVA approval are complete.
    """

    claim_response = supabase.rpc(
        "claim_webhook_event",
        {
            "p_provider": "paystack",
            "p_provider_event_id": provider_event_id,
        },
    ).execute()

    claim = claim_response.data

    if not isinstance(claim, dict) or not claim.get("claimed"):
        return {
            "processed": False,
            "claimed": False,
            "message": (
                claim.get("message", "Event could not be claimed.")
                if isinstance(claim, dict)
                else "Event could not be claimed."
            ),
        }

    attempt_count = claim.get("attempt_count", 1)

    try:
        # Non-charge events do not trigger salary processing.
        if event_type != "charge.success":
            update_webhook_event(
                "paystack",
                provider_event_id,
                "processed",
            )

            return {
                "processed": True,
                "message": (
                    "Event recorded; no salary payment action required."
                ),
            }

        reference = event_data.get("reference")

        if not isinstance(reference, str) or not reference.strip():
            raise PaymentVerificationError(
                "Successful charge event has no valid reference."
            )

        expected_currency = event_data.get("currency")

        if not isinstance(expected_currency, str):
            raise PaymentVerificationError(
                "Webhook does not contain a valid currency."
            )

        verification = verify_paystack_payment(
            reference=reference,
            expected_currency=expected_currency,
        )

        destination = match_paystack_destination(
            receiver_account_number=verification.get(
                "receiver_account_number"
            ),
            receiver_bank=verification.get("receiver_bank"),
            currency=verification["currency"],
        )

        # No matching real salary account: defer without crediting.
        if not destination["matched"]:
            update_webhook_event(
                "paystack",
                provider_event_id,
                "deferred",
                destination["message"],
            )

            return {
                "processed": False,
                "verified": True,
                "salary_credited": False,
                "split_executed": False,
                "destination_matched": False,
                "message": destination["message"],
            }

        # Destination matched, but salary crediting remains disabled.
        update_webhook_event(
            "paystack",
            provider_event_id,
            "deferred",
            (
                "Destination matched successfully, but salary crediting "
                "and split execution are not yet enabled."
            ),
        )

        return {
            "processed": False,
            "verified": True,
            "salary_credited": False,
            "split_executed": False,
            "destination_matched": True,
            "salary_account_id": destination["salary_account_id"],
            "message": (
                "Destination matched. Salary crediting remains disabled."
            ),
        }

    except PaystackTemporaryError as exc:
        logger.warning(
            "Temporary Paystack error for webhook %s: %s",
            provider_event_id,
            exc,
        )

        schedule_webhook_retry(
            provider_event_id,
            str(exc),
            attempt_count,
        )

        raise

    except PaymentVerificationError as exc:
        # Permanent verification failures are not automatically retried.
        update_webhook_event(
            "paystack",
            provider_event_id,
            "failed",
            str(exc),
            retryable=False,
        )

        return {
            "processed": False,
            "verified": False,
            "message": str(exc),
        }

    except Exception:
        logger.exception(
            "Paystack webhook processing failed: %s",
            provider_event_id,
        )

        try:
            schedule_webhook_retry(
                provider_event_id,
                "Unexpected webhook processing error.",
                attempt_count,
            )
        except Exception:
            logger.exception(
                "Could not update failed webhook retry status."
            )

        raise
