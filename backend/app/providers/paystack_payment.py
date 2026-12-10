
import json
from typing import Any

from app.providers.payment import PaymentProvider
from app.providers.paystack import (
    PaystackClient,
    verify_paystack_signature,
)


class PaystackPaymentProvider(PaymentProvider):
    """Paystack implementation of the payment-provider interface."""

    def __init__(self):
        self.client = PaystackClient()

    def pay_in(
        self,
        user_id: str,
        amount_minor: int,
        currency: str,
        reference: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        raise NotImplementedError(
            "Dedicated salary-account pay-ins are not enabled "
            "for this Paystack business account."
        )

    def verify_payment(self, reference: str) -> dict[str, Any]:
        return self.client.verify_transaction(reference)

    def transfer(
        self,
        amount_minor: int,
        currency: str,
        recipient_code: str,
        reference: str,
        reason: str,
    ) -> dict[str, Any]:
        raise NotImplementedError(
            "Paystack transfers have not yet been implemented."
        )

    def handle_webhook(
        self,
        raw_body: bytes,
        headers: dict[str, str],
    ) -> dict[str, Any]:
        normalized_headers = {
            key.lower(): value
            for key, value in headers.items()
        }

        signature = normalized_headers.get("x-paystack-signature", "")

        if not verify_paystack_signature(raw_body, signature):
            raise ValueError("Invalid Paystack webhook signature.")

        try:
            payload = json.loads(raw_body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise ValueError("Invalid Paystack webhook payload.") from None

        if not isinstance(payload, dict):
            raise ValueError("Invalid Paystack webhook payload.")

        if not isinstance(payload.get("event"), str):
            raise ValueError("Missing Paystack webhook event type.")

        if not isinstance(payload.get("data"), dict):
            raise ValueError("Invalid Paystack webhook event data.")

        return payload
