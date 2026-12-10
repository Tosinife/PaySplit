
from supabase import Client, create_client

from app.core.config import SUPABASE_URL, SUPABASE_SECRET_KEY


# Create one reusable Supabase client
supabase: Client = create_client(
    SUPABASE_URL,
    SUPABASE_SECRET_KEY
)
