
from typing import Any

from app.providers.paystack_payment import PaystackPaymentProvider
from app.providers.paystack import (
    PaystackTemporaryError,
    PaystackPermanentError,
)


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
            raise PaymentVerificationError(
                "Expected amount must be a positive integer."
            )

    provider = PaystackPaymentProvider()

    try:
        transaction = provider.verify_payment(reference.strip())

    except PaystackTemporaryError:
        raise

    except PaystackPermanentError as exc:
        raise PaymentVerificationError(str(exc)) from None

    except Exception as exc:
        raise PaymentVerificationError(
            f"Paystack could not verify this transaction: {exc}"
        ) from None

    if not isinstance(transaction, dict):
        raise PaymentVerificationError("Paystack returned an invalid response.")

    if transaction.get("status") != "success":
        raise PaymentVerificationError(
            "Payment has not been confirmed as successful."
        )

    if transaction.get("reference") != reference.strip():
        raise PaymentVerificationError("Transaction reference does not match.")

    amount_minor = transaction.get("amount")
    currency = transaction.get("currency")

    if (
        isinstance(amount_minor, bool)
        or not isinstance(amount_minor, int)
        or amount_minor <= 0
    ):
        raise PaymentVerificationError(
            "Paystack returned an invalid payment amount."
        )

    if currency != expected_currency.strip().upper():
        raise PaymentVerificationError("Payment currency does not match.")

    if (
        expected_amount_minor is not None
        and amount_minor != expected_amount_minor
    ):
        raise PaymentVerificationError("Payment amount does not match.")

    transaction_id = transaction.get("id")

    if (
        isinstance(transaction_id, bool)
        or not isinstance(transaction_id, int)
        or transaction_id <= 0
    ):
        raise PaymentVerificationError(
            "Paystack returned an invalid transaction ID."
        )

    authorization = transaction.get("authorization")

    if not isinstance(authorization, dict):
        authorization = {}

    top_level_channel = transaction.get("channel")
    authorization_channel = authorization.get("channel")

    if (
        top_level_channel
        and authorization_channel
        and top_level_channel != authorization_channel
    ):
        raise PaymentVerificationError(
            "Paystack returned conflicting payment channel details."
        )

    channel = top_level_channel or authorization_channel

    if channel != "dedicated_nuban":
        raise PaymentVerificationError(
            "Payment was not received through a dedicated virtual account."
        )

    receiver_account_number = authorization.get(
        "receiver_bank_account_number"
    )

    receiver_bank = authorization.get("receiver_bank")

    return {
        "verified": True,
        "provider": "paystack",
        "provider_payment_id": str(transaction_id),
        "reference": transaction["reference"],
        "amount_minor": amount_minor,
        "currency": currency,
        "paid_at": transaction.get("paid_at"),
        "channel": channel,
        "receiver_account_number": receiver_account_number,
        "receiver_bank": receiver_bank,
        "destination_confirmed": False,
        "eligible_for_salary_credit": False,
        "message": (
            "Paystack confirmed the transaction, but its destination "
            "has not been verified against a salary account."
        ),
    }
