
import pytest

from app.providers.paystack import (
    PaystackTemporaryError,
    PaystackPermanentError,
)

from app.services.payment_verification import (
    PaymentVerificationError,
    verify_paystack_payment,
)


@pytest.fixture
def valid_transaction():
    return {
        "id": 123456789,
        "status": "success",
        "reference": "salary_ref_001",
        "amount": 50000000,
        "currency": "NGN",
        "paid_at": "2026-12-13T10:00:00.000Z",
        "channel": "dedicated_nuban",
        "authorization": {
            "receiver_bank_account_number": "0123456789",
            "receiver_bank": "Test Bank",
        },
    }


def mock_paystack(monkeypatch, transaction):
    class FakePaystackProvider:
        def verify_payment(self, reference):
            return transaction

    monkeypatch.setattr(
        "app.services.payment_verification.PaystackPaymentProvider",
        FakePaystackProvider,
    )


def test_valid_payment_is_verified(monkeypatch, valid_transaction):
    mock_paystack(monkeypatch, valid_transaction)

    result = verify_paystack_payment(
        reference="salary_ref_001",
        expected_currency="NGN",
        expected_amount_minor=50000000,
    )

    assert result["verified"] is True
    assert result["provider"] == "paystack"
    assert result["provider_payment_id"] == "123456789"
    assert result["channel"] == "dedicated_nuban"
    assert result["receiver_account_number"] == "0123456789"
    assert result["receiver_bank"] == "Test Bank"
    assert result["destination_confirmed"] is False
    assert result["eligible_for_salary_credit"] is False


def test_unsuccessful_payment_is_rejected(monkeypatch, valid_transaction):
    valid_transaction["status"] = "failed"
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_incorrect_reference_is_rejected(monkeypatch, valid_transaction):
    valid_transaction["reference"] = "different_reference"
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_currency_mismatch_is_rejected(monkeypatch, valid_transaction):
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "USD")


def test_amount_mismatch_is_rejected(monkeypatch, valid_transaction):
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment(
            "salary_ref_001",
            "NGN",
            expected_amount_minor=60000000,
        )


def test_zero_amount_is_rejected(monkeypatch, valid_transaction):
    valid_transaction["amount"] = 0
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_wrong_channel_is_rejected(monkeypatch, valid_transaction):
    valid_transaction["channel"] = "card"
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_missing_channel_is_rejected(monkeypatch, valid_transaction):
    valid_transaction.pop("channel")
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_conflicting_channels_are_rejected(monkeypatch, valid_transaction):
    valid_transaction["authorization"]["channel"] = "card"
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_missing_receiver_account_is_not_confirmed(
    monkeypatch, valid_transaction
):
    valid_transaction["authorization"].pop(
        "receiver_bank_account_number"
    )
    mock_paystack(monkeypatch, valid_transaction)

    result = verify_paystack_payment("salary_ref_001", "NGN")

    assert result["verified"] is True
    assert result["receiver_account_number"] is None
    assert result["destination_confirmed"] is False
    assert result["eligible_for_salary_credit"] is False


def test_invalid_transaction_id_is_rejected(monkeypatch, valid_transaction):
    valid_transaction["id"] = 0
    mock_paystack(monkeypatch, valid_transaction)

    with pytest.raises(PaymentVerificationError):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_temporary_paystack_error_is_reraised(monkeypatch):
    def temporary_failure(self, reference):
        raise PaystackTemporaryError("Paystack is temporarily unavailable.")

    monkeypatch.setattr(
        "app.services.payment_verification.PaystackPaymentProvider.verify_payment",
        temporary_failure,
    )

    with pytest.raises(
        PaystackTemporaryError,
        match="temporarily unavailable",
    ):
        verify_paystack_payment("salary_ref_001", "NGN")


def test_permanent_paystack_error_becomes_verification_error(monkeypatch):
    def permanent_failure(self, reference):
        raise PaystackPermanentError("Paystack rejected the request.")

    monkeypatch.setattr(
        "app.services.payment_verification.PaystackPaymentProvider.verify_payment",
        permanent_failure,
    )

    with pytest.raises(
        PaymentVerificationError,
        match="Paystack rejected the request",
    ):
        verify_paystack_payment("salary_ref_001", "NGN")
