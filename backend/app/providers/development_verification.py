
from uuid import uuid4

from app.providers.verification import VerificationProvider


class DevelopmentVerificationProvider(VerificationProvider):
    """
    Development-only provider.

    This simulates verification responses for local testing.
    It does not perform real identity or liveness checks.
    """

    def __init__(self):
        self.verifications = {}

    def start_verification(
        self,
        user_id: str,
        email: str,
        country_code: str
    ) -> dict:
        reference = f"dev_{uuid4().hex}"

        result = {
            "provider_reference": reference,
            "status": "pending",
            "liveness_status": "pending",
            "message": "Development verification started."
        }

        self.verifications[reference] = result

        return result

    def get_status(
        self,
        provider_reference: str
    ) -> dict:
        result = self.verifications.get(provider_reference)

        if not result:
            return {
                "status": "not_found",
                "message": "Verification reference not found."
            }

        return result.copy()

    def handle_webhook(
        self,
        payload: dict,
        headers: dict
    ) -> dict:
        reference = payload.get("provider_reference")
        status = payload.get("status")
        liveness_status = payload.get("liveness_status")

        allowed_statuses = {
            "pending",
            "in_progress",
            "verified",
            "rejected",
            "expired",
            "failed"
        }

        allowed_liveness = {
            "pending",
            "passed",
            "failed"
        }

        if reference not in self.verifications:
            raise ValueError("Unknown verification reference.")

        if status not in allowed_statuses:
            raise ValueError("Invalid verification status.")

        if liveness_status not in allowed_liveness:
            raise ValueError("Invalid liveness status.")

        self.verifications[reference].update({
            "status": status,
            "liveness_status": liveness_status
        })

        return self.verifications[reference].copy()
