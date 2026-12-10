
from abc import ABC, abstractmethod
from typing import Any


class VerificationProvider(ABC):
    """
    Common interface for identity verification providers.

    Every provider connected to PaySplit must implement
    these methods.
    """

    @abstractmethod
    def start_verification(
        self,
        user_id: str,
        email: str,
        country_code: str
    ) -> dict[str, Any]:
        """Start an identity and liveness verification."""
        pass

    @abstractmethod
    def get_status(
        self,
        provider_reference: str
    ) -> dict[str, Any]:
        """Retrieve the latest verification status."""
        pass

    @abstractmethod
    def handle_webhook(
        self,
        payload: dict[str, Any],
        headers: dict[str, str]
    ) -> dict[str, Any]:
        """Process a provider verification callback."""
        pass
