
import hashlib
import logging

from fastapi import APIRouter, HTTPException, Request

from supabase_client import supabase
from app.providers.paystack_payment import PaystackPaymentProvider

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])

logger = logging.getLogger(__name__)

paystack_provider = PaystackPaymentProvider()


@router.post("/paystack")
async def receive_paystack_webhook(request: Request):
    raw_body = await request.body()

    try:
        payload = paystack_provider.handle_webhook(
            raw_body,
            dict(request.headers),
        )
    except ValueError as exc:
        message = str(exc)

        if "signature" in message.lower():
            raise HTTPException(status_code=401, detail=message)

        raise HTTPException(status_code=400, detail=message)

    event_type = payload["event"]
    event_data = payload["data"]

    resource_id = event_data.get("id") or event_data.get("reference")

    if resource_id is None:
        resource_id = hashlib.sha256(raw_body).hexdigest()

    provider_event_id = f"{event_type}:{resource_id}"

    event_record = {
        "provider": "paystack",
        "provider_event_id": provider_event_id,
        "event_type": event_type,
        "payload": payload,
        "processing_status": "received",
    }

    try:
        result = (
            supabase.table("webhook_events")
            .upsert(
                event_record,
                on_conflict="provider,provider_event_id",
                ignore_duplicates=True,
            )
            .execute()
        )

        saved = bool(result.data)

        return {
            "received": True,
            "duplicate": not saved,
            "message": (
                "Webhook recorded."
                if saved
                else "Webhook was already received."
            ),
        }

    except Exception:
        logger.exception("Paystack webhook could not be recorded.")
        raise HTTPException(
            status_code=500,
            detail="Could not record webhook.",
        )
