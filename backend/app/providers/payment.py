
from abc import ABC, abstractmethod
from typing import Any


class PaymentProvider(ABC):
    """
    Common interface for payment providers.

    Every payment provider connected to PaySplit
    must implement these methods.
    """

    @abstractmethod
    def pay_in(
        self,
        user_id: str,
        amount_minor: int,
        currency: str,
        reference: str,
        metadata: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        """Initiate a payment into a user's salary account."""
        pass

    @abstractmethod
    def verify_payment(
        self,
        reference: str
    ) -> dict[str, Any]:
        """Verify a payment with the payment provider."""
        pass

    @abstractmethod
    def transfer(
        self,
        amount_minor: int,
        currency: str,
        recipient_code: str,
        reference: str,
        reason: str
    ) -> dict[str, Any]:
        """Initiate an external beneficiary transfer."""
        pass

    @abstractmethod
    def handle_webhook(
        self,
        raw_body: bytes,
        headers: dict[str, str]
    ) -> dict[str, Any]:
        """Verify and process a payment provider webhook."""
        pass