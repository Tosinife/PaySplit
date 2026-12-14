
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from main import app
from app.routers import webhook_retries


client = TestClient(app)


@pytest.fixture
def retry_dependencies(monkeypatch):
    monkeypatch.setattr(
        webhook_retries,
        "WEBHOOK_RETRY_SECRET",
        "test-retry-secret",
    )

    mock_table = MagicMock()
    mock_query = MagicMock()

    mock_table.select.return_value = mock_query
    mock_query.eq.return_value = mock_query
    mock_query.lte.return_value = mock_query
    mock_query.lt.return_value = mock_query
    mock_query.order.return_value = mock_query
    mock_query.limit.return_value = mock_query

    mock_supabase = MagicMock()
    mock_supabase.table.return_value = mock_table

    monkeypatch.setattr(
        webhook_retries,
        "supabase",
        mock_supabase,
    )

    mock_processor = MagicMock()

    monkeypatch.setattr(
        webhook_retries,
        "process_paystack_webhook",
        mock_processor,
    )

    return {
        "table": mock_table,
        "query": mock_query,
        "supabase": mock_supabase,
        "processor": mock_processor,
    }


def test_missing_server_secret_returns_503(
    retry_dependencies,
    monkeypatch,
):
    monkeypatch.setattr(
        webhook_retries,
        "WEBHOOK_RETRY_SECRET",
        None,
    )

    response = client.post("/webhooks/retry-due")

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Webhook retry worker is not configured."
    )

    retry_dependencies["supabase"].table.assert_not_called()


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"X-Webhook-Retry-Secret": "wrong-secret"},
    ],
)
def test_missing_or_invalid_secret_returns_401(
    retry_dependencies,
    headers,
):
    response = client.post(
        "/webhooks/retry-due",
        headers=headers,
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid retry worker authorization."
    )

    retry_dependencies["supabase"].table.assert_not_called()
    retry_dependencies["processor"].assert_not_called()


def test_valid_secret_processes_due_events(
    retry_dependencies,
):
    events = [
        {
            "provider_event_id": "event-processed",
            "event_type": "charge.success",
            "payload": {"data": {"reference": "ref-1"}},
            "attempt_count": 1,
        },
        {
            "provider_event_id": "event-deferred",
            "event_type": "charge.success",
            "payload": {"data": {"reference": "ref-2"}},
            "attempt_count": 2,
        },
        {
            "provider_event_id": "event-failed",
            "event_type": "charge.success",
            "payload": {"data": {"reference": "ref-3"}},
            "attempt_count": 3,
        },
        {
            "provider_event_id": "event-skipped",
            "event_type": "charge.success",
            "payload": {"data": {"reference": "ref-4"}},
            "attempt_count": 1,
        },
    ]

    retry_dependencies["query"].execute.return_value = MagicMock(
        data=events
    )

    def process_event(
        provider_event_id,
        event_type,
        event_data,
    ):
        if provider_event_id == "event-processed":
            return {
                "claimed": True,
                "processed": True,
            }

        if provider_event_id == "event-deferred":
            return {
                "claimed": True,
                "processed": False,
            }

        if provider_event_id == "event-failed":
            raise RuntimeError("Temporary processing failure")

        return {
            "claimed": False,
            "processed": False,
        }

    retry_dependencies["processor"].side_effect = process_event

    response = client.post(
        "/webhooks/retry-due",
        headers={
            "X-Webhook-Retry-Secret": "test-retry-secret",
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["success"] is True
    assert result["checked"] == 4
    assert result["processed"] == 1
    assert result["deferred"] == 1
    assert result["failed"] == 1
    assert result["skipped"] == 1

    assert retry_dependencies["supabase"].table.call_args.args == (
        "webhook_events",
    )

    assert retry_dependencies["processor"].call_count == 4


def test_empty_retry_queue_returns_zero_counts(
    retry_dependencies,
):
    retry_dependencies["query"].execute.return_value = MagicMock(
        data=[]
    )

    response = client.post(
        "/webhooks/retry-due",
        headers={
            "X-Webhook-Retry-Secret": "test-retry-secret",
        },
    )

    assert response.status_code == 200

    assert response.json() == {
        "success": True,
        "message": "Webhook retry batch completed.",
        "checked": 0,
        "processed": 0,
        "deferred": 0,
        "failed": 0,
        "skipped": 0,
    }

    retry_dependencies["processor"].assert_not_called()


def test_database_failure_returns_500(
    retry_dependencies,
):
    retry_dependencies["query"].execute.side_effect = (
        Exception("Database unavailable")
    )

    response = client.post(
        "/webhooks/retry-due",
        headers={
            "X-Webhook-Retry-Secret": "test-retry-secret",
        },
    )

    assert response.status_code == 500
    assert response.json()["detail"] == (
        "Could not fetch due webhook retries."
    )

    retry_dependencies["processor"].assert_not_called()
