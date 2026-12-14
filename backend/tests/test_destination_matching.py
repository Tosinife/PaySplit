
import pytest

from app.services.destination_matching import match_paystack_destination


@pytest.fixture
def valid_account():
    return {
        "id": "salary-account-001",
        "user_id": "user-001",
        "provider": "paystack",
        "account_number": "0123456789",
        "bank_name": "Test Bank",
        "currency": "NGN",
        "status": "active",
        "metadata": {"demo_only": False},
    }


class FakeQuery:
    def __init__(self, accounts):
        self.accounts = accounts

    def select(self, fields):
        return self

    def eq(self, field, value):
        self.accounts = [
            account
            for account in self.accounts
            if account.get(field) == value
        ]
        return self

    def execute(self):
        class Response:
            data = self.accounts

        return Response()


class FakeSupabase:
    def __init__(self, accounts):
        self.accounts = accounts

    def table(self, table_name):
        assert table_name == "salary_accounts"
        return FakeQuery(self.accounts.copy())


def mock_supabase(monkeypatch, accounts):
    monkeypatch.setattr(
        "app.services.destination_matching.supabase",
        FakeSupabase(accounts),
    )


def test_valid_salary_account_matches(monkeypatch, valid_account):
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        receiver_account_number="0123456789",
        receiver_bank="Test Bank",
        currency="NGN",
    )

    assert result["matched"] is True
    assert result["salary_account_id"] == "salary-account-001"
    assert result["user_id"] == "user-001"


def test_demo_account_is_rejected(monkeypatch, valid_account):
    valid_account["metadata"] = {"demo_only": True}
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_wrong_account_number_is_rejected(monkeypatch, valid_account):
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "9999999999", "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_wrong_bank_is_rejected(monkeypatch, valid_account):
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Another Bank", "NGN"
    )

    assert result["matched"] is False


def test_wrong_currency_is_rejected(monkeypatch, valid_account):
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "USD"
    )

    assert result["matched"] is False


def test_inactive_account_is_rejected(monkeypatch, valid_account):
    valid_account["status"] = "suspended"
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_missing_receiver_account_is_rejected(monkeypatch):
    mock_supabase(monkeypatch, [])

    result = match_paystack_destination(
        None, "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_missing_receiver_bank_is_rejected(monkeypatch):
    mock_supabase(monkeypatch, [])

    result = match_paystack_destination(
        "0123456789", None, "NGN"
    )

    assert result["matched"] is False


def test_multiple_matching_accounts_are_rejected(
    monkeypatch, valid_account
):
    second_account = {
        **valid_account,
        "id": "salary-account-002",
        "user_id": "user-002",
    }

    mock_supabase(
        monkeypatch,
        [valid_account, second_account],
    )

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False
    assert "Multiple salary accounts" in result["message"]


def test_bank_name_matching_ignores_case_and_extra_spaces(
    monkeypatch, valid_account
):
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "  TEST   BANK  ", "NGN"
    )

    assert result["matched"] is True

def test_missing_demo_only_metadata_is_rejected(
    monkeypatch, valid_account
):
    valid_account["metadata"] = {}
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_null_demo_only_metadata_is_rejected(
    monkeypatch, valid_account
):
    valid_account["metadata"] = {"demo_only": None}
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False


def test_missing_metadata_object_is_rejected(
    monkeypatch, valid_account
):
    valid_account["metadata"] = None
    mock_supabase(monkeypatch, [valid_account])

    result = match_paystack_destination(
        "0123456789", "Test Bank", "NGN"
    )

    assert result["matched"] is False