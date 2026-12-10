
from typing import Any

from app.providers.paystack_payment import PaystackPaymentProvider


class PaymentVerificationError(Exception):
    """Raised when a payment cannot be safely verified."""


def verify_paystack_payment(
    reference: str,
    expected_currency: str,
    expected_amount_minor: int | None = None,
) -> dict[str, Any]:
    """Verify a Paystack transaction without crediting a salary account."""

    if not reference or not reference.strip():
        raise PaymentVerificationError("Payment reference is required.")

    if not expected_currency or not expected_currency.strip():
        raise PaymentVerificationError("Expected currency is required.")

    if expected_amount_minor is not None:
        if (
            isinstance(expected_amount_minor, bool)
            or not isinstance(expected_amount_minor, int)
            or expected_amount_minor <= 0
        ):
            raise PaymentVerificationError("Expected amount must be a positive integer.")

    provider = PaystackPaymentProvider()

    try:
        transaction = provider.verify_payment(reference.strip())
    except Exception as exc:
        raise PaymentVerificationError(
            f"Paystack could not verify this transaction: {exc}"
        ) from None

    if not isinstance(transaction, dict):
        raise PaymentVerificationError("Paystack returned an invalid response.")

    if transaction.get("status") != "success":
        raise PaymentVerificationError("Payment has not been confirmed as successful.")

    if transaction.get("reference") != reference.strip():
        raise PaymentVerificationError("Transaction reference does not match.")

    amount_minor = transaction.get("amount")
    currency = transaction.get("currency")

    if (
        isinstance(amount_minor, bool)
        or not isinstance(amount_minor, int)
        or amount_minor <= 0
    ):
        raise PaymentVerificationError("Paystack returned an invalid payment amount.")

    if currency != expected_currency.strip().upper():
        raise PaymentVerificationError("Payment currency does not match.")

    if (
        expected_amount_minor is not None
        and amount_minor != expected_amount_minor
    ):
        raise PaymentVerificationError("Payment amount does not match.")

    return {
        "verified": True,
        "provider": "paystack",
        "reference": transaction["reference"],
        "amount_minor": amount_minor,
        "currency": currency,
        "paid_at": transaction.get("paid_at"),
        "channel": transaction.get("channel"),
        "destination_confirmed": False,
        "eligible_for_salary_credit": False,
        "message": (
            "Paystack confirmed the transaction, but its destination "
            "has not been verified against a salary account."
        ),
    }