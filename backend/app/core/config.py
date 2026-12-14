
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

FRONTEND_CALLBACK_URL = os.getenv(
    "FRONTEND_CALLBACK_URL",
    "http://localhost:5173/auth/callback"
)

PASSWORD_RESET_REDIRECT_URL = os.getenv(
    "PASSWORD_RESET_REDIRECT_URL",
    "http://localhost:5173/reset-password"
)

# Paystack
PAYSTACK_SECRET_KEY = os.getenv("PAYSTACK_SECRET_KEY")
PAYSTACK_BASE_URL = os.getenv(
    "PAYSTACK_BASE_URL",
    "https://api.paystack.co"
)

# Ninja Verification - Sandbox Only
NINJA_ENVIRONMENT = "sandbox"
NINJA_BASE_URL = "https://api.sandbox.ninja.boucloud.io"
NINJA_PUBLIC_KEY = os.getenv("NINJA_PUBLIC_KEY")
NINJA_SECRET_KEY = os.getenv("NINJA_SECRET_KEY")

# Development mode
DEVELOPMENT_MODE = (
    os.getenv("DEVELOPMENT_MODE", "false").lower() == "true"
)

# Scheduled webhook retry worker
WEBHOOK_RETRY_SECRET = os.getenv("WEBHOOK_RETRY_SECRET")
