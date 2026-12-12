
import httpx

from app.core.config import NINJA_BASE_URL, NINJA_SECRET_KEY


class NinjaSandboxProvider:
    def __init__(self):
        if not NINJA_SECRET_KEY:
            raise RuntimeError("NINJA_SECRET_KEY is missing.")

        self.url = f"{NINJA_BASE_URL}/api/identity/identify"

        self.headers = {
            "Authorization": f"Bearer {NINJA_SECRET_KEY}",
            "Content-Type": "application/json",
        }

    def verify_identity(
        self,
        id_type: str,
        id_number: str,
        first_name: str,
        last_name: str,
        date_of_birth: str | None = None,
    ) -> dict:
        payload = {
            "idType": id_type,
            "mode": "verify",
            "idNumber": id_number,
            "firstName": first_name,
            "lastName": last_name,
        }

        if date_of_birth:
            payload["dateOfBirth"] = date_of_birth

        try:
            response = httpx.post(
                self.url,
                headers=self.headers,
                json=payload,
                timeout=30,
            )
            response.raise_for_status()
            return response.json()

        except httpx.HTTPStatusError as exc:
            try:
                detail = exc.response.json()
            except ValueError:
                detail = exc.response.text

            raise RuntimeError(
                f"Ninja verification failed: {detail}"
            ) from exc

        except httpx.RequestError as exc:
            raise RuntimeError(
                "Could not connect to Ninja Sandbox."
            ) from exc
