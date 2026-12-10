BEGIN;

-- A pending salary account may exist before Paystack
-- assigns its dedicated virtual account.
ALTER TABLE public.salary_accounts
ALTER COLUMN provider_account_id DROP NOT NULL;

-- Keep the Paystack customer reference separate from
-- the dedicated virtual account reference.
ALTER TABLE public.salary_accounts
ADD COLUMN IF NOT EXISTS provider_customer_code TEXT;

COMMIT;