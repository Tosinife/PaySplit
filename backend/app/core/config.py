
import os
from pathlib import Path

from dotenv import load_dotenv


# Locate backend/.env
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"

load_dotenv(ENV_FILE)

# Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL is missing from backend/.env")

if not SUPABASE_SECRET_KEY:
    raise RuntimeError("SUPABASE_SECRET_KEY is missing from backend/.env")

# Paystack
PAYSTACK_SECRET_KEY = os.getenv("PAYSTACK_SECRET_KEY")
PAYSTACK_BASE_URL = os.getenv(
    "PAYSTACK_BASE_URL",
    "https://api.paystack.co"
)

# Ninja Verification
NINJA_ENVIRONMENT = os.getenv("NINJA_ENVIRONMENT", "sandbox").lower()

if NINJA_ENVIRONMENT not in ("sandbox", "live"):
    raise RuntimeError(
        "NINJA_ENVIRONMENT must be either 'sandbox' or 'live'."
    )

NINJA_BASE_URL = (
    "https://api.sandbox.ninja.boucloud.io"
    if NINJA_ENVIRONMENT == "sandbox"
    else "https://api.ninja.boucloud.io"
)

NINJA_PUBLIC_KEY = os.getenv("NINJA_PUBLIC_KEY")
NINJA_SECRET_KEY = os.getenv("NINJA_SECRET_KEY")

# These will be populated after we create the hosted KYC flow.
NINJA_KYC_FLOW_ID = os.getenv("NINJA_KYC_FLOW_ID")
NINJA_KYC_WEBHOOK_SECRET = os.getenv("NINJA_KYC_WEBHOOK_SECRET")

# Development mode
DEVELOPMENT_MODE = (
    os.getenv("DEVELOPMENT_MODE", "false").lower() == "true"
)
