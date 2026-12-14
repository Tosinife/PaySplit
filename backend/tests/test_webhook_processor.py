
import pytest
from datetime import datetime, timezone

from app.providers.paystack import PaystackTemporaryError
from app.services import webhook_processor as processor
from app.services.payment_verification import PaymentVerificationError


class FakeResponse:
    def __init__(self, data):
        self.data = data


class FakeRPC:
    def __init__(self, result):
        self.result = result

    def execute(self):
        return FakeResponse(self.result)


class FakeTable:
    def __init__(self, database):
        self.database = database
        self.update_data = None

    def update(self, data):
        self.update_data = data
        return self

    def eq(self, field, value):
        return self

    def execute(self):
        self.database.updates.append(self.update_data)
        return FakeResponse([{"id": "event-001"}])


class FakeSupabase:
    def __init__(self, claim_result):
        self.claim_result = claim_result
        self.updates = []

    def rpc(self, function_name, arguments):
        assert function_name == "claim_webhook_event"
        return FakeRPC(self.claim_result)

    def table(self, table_name):
        assert table_name == "webhook_events"
        return FakeTable(self)


@pytest.fixture
def fake_database(monkeypatch):
    database = FakeSupabase({
        "claimed": True,
        "event_id": "event-001",
        "attempt_count": 1,
        "processing_status": "processing",
    })

    monkeypatch.setattr(processor, "supabase", database)

    return database


@pytest.fixture
def valid_verification():
    return {
        "verified": True,
        "provider": "paystack",
        "provider_payment_id": "123456789",
        "reference": "salary_ref_001",
        "amount_minor": 50000000,
        "currency": "NGN",
        "receiver_account_number": "0123456789",
        "receiver_bank": "Test Bank",
    }


def test_non_charge_event_is_recorded_as_processed(
    fake_database, monkeypatch
):
    def unexpected_verification(*args, **kwargs):
        pytest.fail("Non-charge events should not verify payments.")

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        unexpected_verification,
    )

    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="subscription.create",
        event_data={},
    )

    assert result["processed"] is True
    assert fake_database.updates[-1]["processing_status"] == "processed"


def test_matched_destination_is_deferred_without_crediting(
    fake_database, monkeypatch, valid_verification
):
    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        lambda **kwargs: valid_verification,
    )

    monkeypatch.setattr(
        processor,
        "match_paystack_destination",
        lambda **kwargs: {
            "matched": True,
            "salary_account_id": "salary-account-001",
            "user_id": "user-001",
            "message": "Destination matched.",
        },
    )

    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={
            "reference": "salary_ref_001",
            "currency": "NGN",
        },
    )

    assert result["verified"] is True
    assert result["destination_matched"] is True
    assert result["salary_credited"] is False
    assert result["split_executed"] is False
    assert fake_database.updates[-1]["processing_status"] == "deferred"


def test_unmatched_destination_is_deferred(
    fake_database, monkeypatch, valid_verification
):
    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        lambda **kwargs: valid_verification,
    )

    monkeypatch.setattr(
        processor,
        "match_paystack_destination",
        lambda **kwargs: {
            "matched": False,
            "message": "No matching salary account.",
        },
    )

    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={
            "reference": "salary_ref_001",
            "currency": "NGN",
        },
    )

    assert result["verified"] is True
    assert result["destination_matched"] is False
    assert result["salary_credited"] is False
    assert result["split_executed"] is False
    assert fake_database.updates[-1]["processing_status"] == "deferred"


def test_payment_verification_error_marks_event_failed(
    fake_database, monkeypatch
):
    def failed_verification(**kwargs):
        raise PaymentVerificationError("Payment could not be verified.")

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        failed_verification,
    )

    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={
            "reference": "salary_ref_001",
            "currency": "NGN",
        },
    )

    assert result["processed"] is False
    assert result["verified"] is False
    assert fake_database.updates[-1]["processing_status"] == "failed"
    assert fake_database.updates[-1]["error_message"] == (
        "Payment could not be verified."
    )


def test_missing_reference_marks_event_failed(fake_database):
    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={"currency": "NGN"},
    )

    assert result["processed"] is False
    assert result["verified"] is False
    assert fake_database.updates[-1]["processing_status"] == "failed"


def test_missing_currency_marks_event_failed(fake_database):
    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={"reference": "salary_ref_001"},
    )

    assert result["processed"] is False
    assert result["verified"] is False
    assert fake_database.updates[-1]["processing_status"] == "failed"


def test_unclaimed_event_is_not_processed(monkeypatch):
    database = FakeSupabase({
        "claimed": False,
        "message": "Event is already processing.",
    })

    monkeypatch.setattr(processor, "supabase", database)

    result = processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={},
    )

    assert result["processed"] is False
    assert result["claimed"] is False
    assert "duplicate" not in result
    assert database.updates == []


def test_unexpected_error_marks_event_failed_and_reraises(
    fake_database, monkeypatch
):
    def unexpected_error(**kwargs):
        raise RuntimeError("Unexpected test error.")

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        unexpected_error,
    )

    with pytest.raises(RuntimeError, match="Unexpected test error."):
        processor.process_paystack_webhook(
            provider_event_id="event-001",
            event_type="charge.success",
            event_data={
                "reference": "salary_ref_001",
                "currency": "NGN",
            },
        )

    assert fake_database.updates[-1]["processing_status"] == "failed"
    assert fake_database.updates[-1]["retryable"] is True
    assert fake_database.updates[-1]["next_retry_at"] is not None


def test_incomplete_test_webhook_does_not_credit_salary(
    fake_database, monkeypatch
):
    def unexpected_verification(*args, **kwargs):
        pytest.fail(
            "Incomplete webhook data must be rejected before verification."
        )

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        unexpected_verification,
    )

    result = processor.process_paystack_webhook(
        provider_event_id="charge.success:987654321",
        event_type="charge.success",
        event_data={
            "id": 987654321,
            "reference": "test-webhook-check",
        },
    )

    assert result["processed"] is False
    assert result["verified"] is False
    assert fake_database.updates[-1]["processing_status"] == "failed"
    assert fake_database.updates[-1]["retryable"] is False
    assert result["message"] == (
        "Webhook does not contain a valid currency."
    )


def test_temporary_paystack_error_marks_event_failed_and_reraises(
    fake_database, monkeypatch
):
    def temporary_failure(**kwargs):
        raise PaystackTemporaryError(
            "Paystack is temporarily unavailable."
        )

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        temporary_failure,
    )

    with pytest.raises(
        PaystackTemporaryError,
        match="temporarily unavailable",
    ):
        processor.process_paystack_webhook(
            provider_event_id="event-001",
            event_type="charge.success",
            event_data={
                "reference": "salary_ref_001",
                "currency": "NGN",
            },
        )

    update = fake_database.updates[-1]

    assert update["processing_status"] == "failed"
    assert update["error_message"] == (
        "Paystack is temporarily unavailable."
    )
    assert update["retryable"] is True
    assert update["next_retry_at"] is not None


@pytest.mark.parametrize(
    ("attempt_count", "expected_minutes"),
    [
        (1, 1),
        (2, 5),
        (3, 15),
        (4, 30),
    ],
)
def test_retry_schedule_uses_expected_delays(
    fake_database,
    attempt_count,
    expected_minutes,
):
    before = datetime.now(timezone.utc)

    processor.schedule_webhook_retry(
        provider_event_id="event-001",
        error_message="Temporary test failure.",
        attempt_count=attempt_count,
    )

    after = datetime.now(timezone.utc)

    update = fake_database.updates[-1]

    assert update["processing_status"] == "failed"
    assert update["retryable"] is True
    assert update["error_message"] == "Temporary test failure."

    scheduled_time = datetime.fromisoformat(
        update["next_retry_at"]
    )

    earliest = before.timestamp() + expected_minutes * 60
    latest = after.timestamp() + expected_minutes * 60

    assert earliest <= scheduled_time.timestamp() <= latest


def test_fifth_failed_attempt_disables_retry(fake_database):
    processor.schedule_webhook_retry(
        provider_event_id="event-001",
        error_message="Final test failure.",
        attempt_count=5,
    )

    update = fake_database.updates[-1]

    assert update["processing_status"] == "failed"
    assert update["retryable"] is False
    assert update["next_retry_at"] is None


def test_permanent_verification_failure_is_not_retryable(
    fake_database, monkeypatch
):
    def failed_verification(**kwargs):
        raise PaymentVerificationError(
            "Payment could not be verified."
        )

    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        failed_verification,
    )

    processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={
            "reference": "salary_ref_001",
            "currency": "NGN",
        },
    )

    update = fake_database.updates[-1]

    assert update["processing_status"] == "failed"
    assert update["retryable"] is False
    assert update["next_retry_at"] is None


def test_deferred_event_is_not_retryable(
    fake_database, monkeypatch, valid_verification
):
    monkeypatch.setattr(
        processor,
        "verify_paystack_payment",
        lambda **kwargs: valid_verification,
    )

    monkeypatch.setattr(
        processor,
        "match_paystack_destination",
        lambda **kwargs: {
            "matched": False,
            "message": "No matching salary account.",
        },
    )

    processor.process_paystack_webhook(
        provider_event_id="event-001",
        event_type="charge.success",
        event_data={
            "reference": "salary_ref_001",
            "currency": "NGN",
        },
    )

    update = fake_database.updates[-1]

    assert update["processing_status"] == "deferred"
    assert update["retryable"] is False
    assert update["next_retry_at"] is None
