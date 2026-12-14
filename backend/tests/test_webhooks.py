
import hashlib
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from main import app
from app.routers import webhooks


client = TestClient(app)


@pytest.fixture
def valid_payload():
    return {
        "event": "subscription.create",
        "data": {
            "id": 12345,
            "reference": "test_reference_123",
        },
    }


@pytest.fixture
def mock_webhook_dependencies(monkeypatch):
    mock_provider = MagicMock()
    mock_provider.handle_webhook.return_value = {
        "event": "subscription.create",
        "data": {
            "id": 12345,
            "reference": "test_reference_123",
        },
    }

    mock_table = MagicMock()
    mock_execute = MagicMock()
    mock_execute.execute.return_value = MagicMock(data=[{"id": "event-1"}])

    mock_table.upsert.return_value = mock_execute

    mock_supabase = MagicMock()
    mock_supabase.table.return_value = mock_table

    monkeypatch.setattr(
        webhooks,
        "paystack_provider",
        mock_provider,
    )
    monkeypatch.setattr(
        webhooks,
        "supabase",
        mock_supabase,
    )

    mock_processor = MagicMock(
        return_value={
            "processed": True,
            "message": "Event recorded successfully.",
        }
    )

    monkeypatch.setattr(
        webhooks,
        "process_paystack_webhook",
        mock_processor,
    )

    return {
        "provider": mock_provider,
        "supabase": mock_supabase,
        "table": mock_table,
        "processor": mock_processor,
    }


def test_invalid_signature_returns_401(
    mock_webhook_dependencies,
):
    mock_webhook_dependencies["provider"].handle_webhook.side_effect = (
        ValueError("Invalid Paystack webhook signature.")
    )

    response = client.post(
        "/webhooks/paystack",
        content=b'{"event":"subscription.create","data":{}}',
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid Paystack webhook signature."
    )


def test_invalid_payload_returns_400(
    mock_webhook_dependencies,
):
    mock_webhook_dependencies["provider"].handle_webhook.side_effect = (
        ValueError("Invalid Paystack webhook payload.")
    )

    response = client.post(
        "/webhooks/paystack",
        content=b"not-valid-json",
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Invalid Paystack webhook payload."
    )


def test_valid_webhook_is_recorded_and_processed(
    mock_webhook_dependencies,
):
    response = client.post(
        "/webhooks/paystack",
        content=b'{"event":"subscription.create","data":{"id":12345}}',
    )

    assert response.status_code == 200
    assert response.json()["received"] is True
    assert response.json()["processed"] is True

    mock_webhook_dependencies["table"].upsert.assert_called_once()

    recorded_event = (
        mock_webhook_dependencies["table"]
        .upsert.call_args.args[0]
    )

    assert recorded_event["provider"] == "paystack"
    assert recorded_event["event_type"] == "subscription.create"
    assert recorded_event["provider_event_id"] == (
        "subscription.create:12345"
    )
    assert recorded_event["processing_status"] == "received"

    mock_webhook_dependencies["processor"].assert_called_once_with(
        provider_event_id="subscription.create:12345",
        event_type="subscription.create",
        event_data={
            "id": 12345,
            "reference": "test_reference_123",
        },
    )


def test_database_recording_failure_returns_500(
    mock_webhook_dependencies,
):
    mock_webhook_dependencies["table"].upsert.side_effect = (
        Exception("Database unavailable")
    )

    response = client.post(
        "/webhooks/paystack",
        content=b'{"event":"subscription.create","data":{"id":12345}}',
    )

    assert response.status_code == 500
    assert response.json()["detail"] == "Could not record webhook."

    mock_webhook_dependencies["processor"].assert_not_called()


def test_processing_failure_returns_500(
    mock_webhook_dependencies,
):
    mock_webhook_dependencies["processor"].side_effect = (
        RuntimeError("Processing failed")
    )

    response = client.post(
        "/webhooks/paystack",
        content=b'{"event":"subscription.create","data":{"id":12345}}',
    )

    assert response.status_code == 500
    assert response.json()["detail"] == (
        "Webhook processing failed. Paystack may retry."
    )


def test_webhook_without_resource_id_uses_payload_hash(
    mock_webhook_dependencies,
):
    raw_body = b'{"event":"subscription.create","data":{}}'

    mock_webhook_dependencies["provider"].handle_webhook.return_value = {
        "event": "subscription.create",
        "data": {},
    }

    response = client.post(
        "/webhooks/paystack",
        content=raw_body,
    )

    expected_hash = hashlib.sha256(raw_body).hexdigest()

    assert response.status_code == 200

    recorded_event = (
        mock_webhook_dependencies["table"]
        .upsert.call_args.args[0]
    )

    assert recorded_event["provider_event_id"] == (
        f"subscription.create:{expected_hash}"
    )


def test_duplicate_webhook_preserves_existing_event(
    mock_webhook_dependencies,
):
    response = client.post(
        "/webhooks/paystack",
        content=b'{"event":"subscription.create","data":{"id":12345}}',
    )

    assert response.status_code == 200

    upsert_call = (
        mock_webhook_dependencies["table"].upsert.call_args
    )

    assert upsert_call.kwargs["on_conflict"] == (
        "provider,provider_event_id"
    )
    assert upsert_call.kwargs["ignore_duplicates"] is True
