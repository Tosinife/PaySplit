
import hashlib
import hmac
from urllib.parse import quote

import httpx

from app.core.config import PAYSTACK_SECRET_KEY, PAYSTACK_BASE_URL


class PaystackTemporaryError(RuntimeError):
    """A Paystack error that may succeed if retried later."""


class PaystackPermanentError(RuntimeError):
    """A Paystack error that requires correction or investigation."""


class PaystackClient:
    """Backend client for Paystack API operations."""

    def __init__(self):
        if not PAYSTACK_SECRET_KEY:
            raise RuntimeError(
                "PAYSTACK_SECRET_KEY is missing from backend/.env"
            )

        self.base_url = PAYSTACK_BASE_URL.rstrip("/")
        self.headers = {
            "Authorization": f"Bearer {PAYSTACK_SECRET_KEY}",
            "Content-Type": "application/json",
        }

    def _request(self, method: str, endpoint: str, payload=None, params=None):
        """Send an authenticated request to Paystack."""
        try:
            response = httpx.request(
                method,
                f"{self.base_url}/{endpoint.lstrip('/')}",
                headers=self.headers,
                json=payload,
                params=params,
                timeout=30.0,
            )

            response.raise_for_status()

            try:
                result = response.json()
            except ValueError:
                raise PaystackTemporaryError(
                    "Paystack returned an invalid response."
                ) from None

            if not isinstance(result, dict):
                raise PaystackTemporaryError(
                    "Paystack returned an invalid response."
                )

            if not result.get("status"):
                raise PaystackPermanentError(
                    result.get("message", "Paystack rejected the request")
                )

            return result.get("data")

        except httpx.HTTPStatusError as error:
            status_code = error.response.status_code

            try:
                message = error.response.json().get(
                    "message", "Paystack rejected the request"
                )
            except (ValueError, AttributeError):
                message = "Paystack rejected the request"

            error_message = (
                f"Paystack error ({status_code}): {message}"
            )

            if status_code == 429 or status_code >= 500:
                raise PaystackTemporaryError(error_message) from None

            raise PaystackPermanentError(error_message) from None

        except httpx.RequestError:
            raise PaystackTemporaryError(
                "Could not reach Paystack. Check your internet connection."
            ) from None

    def test_connection(self):
        """Check API authentication using Paystack's bank list endpoint."""
        data = self._request(
            "GET",
            "/bank",
            params={"country": "nigeria"},
        )

        return {
            "connected": True,
            "message": "Paystack API connection successful",
            "banks_returned": len(data or []),
        }

    def verify_transaction(self, reference: str):
        """Verify a Paystack transaction using its reference."""
        if not reference or not reference.strip():
            raise ValueError("Transaction reference is required.")

        encoded_reference = quote(reference.strip(), safe="")

        return self._request(
            "GET",
            f"/transaction/verify/{encoded_reference}",
        )

    def create_customer(
        self,
        email: str,
        first_name: str,
        last_name: str,
        phone: str,
    ):
        """Create a Paystack customer."""
        return self._request(
            "POST",
            "/customer",
            payload={
                "email": email,
                "first_name": first_name,
                "last_name": last_name,
                "phone": phone,
            },
        )

    def validate_customer_bank_account(
        self,
        customer_code: str,
        account_number: str,
        bvn: str,
        bank_code: str,
    ):
        """Validate a customer's bank account and BVN with Paystack."""
        return self._request(
            "POST",
            f"/customer/{customer_code}/identification",
            payload={
                "country": "NG",
                "type": "bank_account",
                "account_number": account_number,
                "bvn": bvn,
                "bank_code": bank_code,
            },
        )

    def create_dedicated_account(
        self,
        customer_code: str,
        preferred_bank: str = "test-bank",
    ):
        """Assign a dedicated virtual account to an existing customer."""
        return self._request(
            "POST",
            "/dedicated_account",
            payload={
                "customer": customer_code,
                "preferred_bank": preferred_bank,
            },
        )


def test_paystack_connection():
    client = PaystackClient()
    return client.test_connection()


def verify_paystack_signature(
    raw_body: bytes,
    signature: str,
) -> bool:
    if not PAYSTACK_SECRET_KEY or not signature:
        return False

    expected_signature = hmac.new(
        PAYSTACK_SECRET_KEY.encode("utf-8"),
        raw_body,
        hashlib.sha512,
    ).hexdigest()

    return hmac.compare_digest(expected_signature, signature)
