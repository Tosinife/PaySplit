
BEGIN;

-- 1. Dedicated salary collection accounts
CREATE TABLE IF NOT EXISTS public.salary_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    provider TEXT NOT NULL,
    provider_account_id TEXT NOT NULL,
    account_name TEXT,
    account_number TEXT,
    bank_name TEXT,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'suspended', 'closed')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT salary_accounts_one_per_user UNIQUE (user_id),
    CONSTRAINT salary_accounts_provider_reference
        UNIQUE (provider, provider_account_id)
);

-- 2. Incoming salary payments
CREATE TABLE IF NOT EXISTS public.salary_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    salary_account_id UUID NOT NULL
        REFERENCES public.salary_accounts(id) ON DELETE RESTRICT,
    provider TEXT NOT NULL,
    provider_payment_id TEXT NOT NULL,
    reference TEXT NOT NULL,
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency VARCHAR(3) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'failed', 'reversed')),
    paid_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT salary_payments_provider_reference
        UNIQUE (provider, provider_payment_id)
);

CREATE INDEX IF NOT EXISTS idx_salary_payments_user
ON public.salary_payments(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_salary_payments_account
ON public.salary_payments(salary_account_id, status);

-- 3. Each split execution
CREATE TABLE IF NOT EXISTS public.split_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    salary_payment_id UUID REFERENCES public.salary_payments(id) ON DELETE RESTRICT,
    idempotency_key TEXT NOT NULL,
    salary_amount_minor BIGINT NOT NULL CHECK (salary_amount_minor > 0),
    allocated_amount_minor BIGINT NOT NULL DEFAULT 0
        CHECK (allocated_amount_minor >= 0),
    remaining_amount_minor BIGINT NOT NULL
        CHECK (remaining_amount_minor >= 0),
    currency VARCHAR(3) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'processing',
            'completed',
            'partially_completed',
            'failed'
        )),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT split_runs_user_idempotency
        UNIQUE (user_id, idempotency_key)
);

-- A salary payment can have only one split run.
CREATE UNIQUE INDEX IF NOT EXISTS idx_split_runs_one_per_payment
ON public.split_runs(salary_payment_id)
WHERE salary_payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_split_runs_user
ON public.split_runs(user_id, created_at DESC);

-- 4. Results for individual split rules
CREATE TABLE IF NOT EXISTS public.split_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    split_run_id UUID NOT NULL
        REFERENCES public.split_runs(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    split_rule_id UUID REFERENCES public.split_rules(id) ON DELETE SET NULL,
    destination_type TEXT NOT NULL
        CHECK (destination_type IN ('wallet', 'beneficiary')),
    wallet_id UUID,
    beneficiary_id UUID,
    priority INTEGER NOT NULL,
    requested_amount_minor BIGINT NOT NULL
        CHECK (requested_amount_minor >= 0),
    allocated_amount_minor BIGINT NOT NULL DEFAULT 0
        CHECK (allocated_amount_minor >= 0),
    status TEXT NOT NULL
        CHECK (status IN ('allocated', 'skipped', 'pending', 'failed')),
    skip_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT split_allocations_destination CHECK (
        (
            destination_type = 'wallet'
            AND wallet_id IS NOT NULL
            AND beneficiary_id IS NULL
        )
        OR
        (
            destination_type = 'beneficiary'
            AND beneficiary_id IS NOT NULL
            AND wallet_id IS NULL
        )
    ),

    CONSTRAINT split_allocations_wallet_owner
        FOREIGN KEY (wallet_id, user_id)
        REFERENCES public.wallets(id, user_id)
        ON DELETE RESTRICT,

    CONSTRAINT split_allocations_beneficiary_owner
        FOREIGN KEY (beneficiary_id, user_id)
        REFERENCES public.beneficiaries(id, user_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_split_allocations_run
ON public.split_allocations(split_run_id);

-- 5. Ledger accounts
CREATE TABLE IF NOT EXISTS public.ledger_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    account_type TEXT NOT NULL
        CHECK (account_type IN (
            'salary',
            'wallet',
            'beneficiary_payable',
            'platform_clearing'
        )),
    salary_account_id UUID
        REFERENCES public.salary_accounts(id) ON DELETE RESTRICT,
    wallet_id UUID,
    beneficiary_id UUID,
    currency VARCHAR(3) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT ledger_accounts_wallet_owner
        FOREIGN KEY (wallet_id, user_id)
        REFERENCES public.wallets(id, user_id)
        ON DELETE RESTRICT,

    CONSTRAINT ledger_accounts_beneficiary_owner
        FOREIGN KEY (beneficiary_id, user_id)
        REFERENCES public.beneficiaries(id, user_id)
        ON DELETE RESTRICT,

    CONSTRAINT ledger_accounts_valid_owner CHECK (
        (
            account_type = 'platform_clearing'
            AND user_id IS NULL
            AND salary_account_id IS NULL
            AND wallet_id IS NULL
            AND beneficiary_id IS NULL
        )
        OR
        (
            account_type = 'salary'
            AND user_id IS NOT NULL
            AND salary_account_id IS NOT NULL
            AND wallet_id IS NULL
            AND beneficiary_id IS NULL
        )
        OR
        (
            account_type = 'wallet'
            AND user_id IS NOT NULL
            AND salary_account_id IS NULL
            AND wallet_id IS NOT NULL
            AND beneficiary_id IS NULL
        )
        OR
        (
            account_type = 'beneficiary_payable'
            AND user_id IS NOT NULL
            AND salary_account_id IS NULL
            AND wallet_id IS NULL
            AND beneficiary_id IS NOT NULL
        )
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_salary_account
ON public.ledger_accounts(salary_account_id)
WHERE salary_account_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_wallet
ON public.ledger_accounts(wallet_id)
WHERE wallet_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_beneficiary
ON public.ledger_accounts(beneficiary_id)
WHERE beneficiary_id IS NOT NULL;

-- 6. Ledger transactions
CREATE TABLE IF NOT EXISTS public.ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    reference TEXT NOT NULL UNIQUE,
    transaction_type TEXT NOT NULL
        CHECK (transaction_type IN (
            'salary_receipt',
            'wallet_allocation',
            'beneficiary_payout',
            'wallet_to_salary',
            'reversal'
        )),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'posted', 'failed', 'reversed')),
    salary_payment_id UUID
        REFERENCES public.salary_payments(id) ON DELETE RESTRICT,
    split_run_id UUID
        REFERENCES public.split_runs(id) ON DELETE RESTRICT,
    idempotency_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT ledger_transactions_idempotency
        UNIQUE (idempotency_key)
);

-- 7. Individual debit and credit entries
CREATE TABLE IF NOT EXISTS public.ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL
        REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT,
    account_id UUID NOT NULL
        REFERENCES public.ledger_accounts(id) ON DELETE RESTRICT,
    user_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    direction TEXT NOT NULL
        CHECK (direction IN ('debit', 'credit')),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency VARCHAR(3) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_account
ON public.ledger_entries(account_id, created_at);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_transaction
ON public.ledger_entries(transaction_id);

-- 8. Provider webhook event deduplication
CREATE TABLE IF NOT EXISTS public.webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL,
    provider_event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    processing_status TEXT NOT NULL DEFAULT 'received'
        CHECK (processing_status IN (
            'received',
            'processing',
            'processed',
            'failed'
        )),
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    error_message TEXT,

    CONSTRAINT webhook_events_provider_event
        UNIQUE (provider, provider_event_id)
);

-- Enable Row Level Security
ALTER TABLE public.salary_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.split_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.split_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Users can view only their own salary account
CREATE POLICY "Users can view their salary account"
ON public.salary_accounts
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own salary payments
CREATE POLICY "Users can view their salary payments"
ON public.salary_payments
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own split runs
CREATE POLICY "Users can view their split runs"
ON public.split_runs
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own split allocations
CREATE POLICY "Users can view their split allocations"
ON public.split_allocations
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own ledger accounts
CREATE POLICY "Users can view their ledger accounts"
ON public.ledger_accounts
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own ledger transactions
CREATE POLICY "Users can view their ledger transactions"
ON public.ledger_transactions
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can view only their own ledger entries
CREATE POLICY "Users can view their ledger entries"
ON public.ledger_entries
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- No authenticated-user policies are created for webhook_events.
-- Provider event processing will be handled by trusted backend operations.

COMMIT;


-- Ensure salary payments belong to the same user as their salary account
CREATE OR REPLACE FUNCTION public.validate_salary_payment_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.salary_accounts
        WHERE id = NEW.salary_account_id
          AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'Salary account does not belong to this user';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER salary_payment_owner_check
BEFORE INSERT OR UPDATE ON public.salary_payments
FOR EACH ROW
EXECUTE FUNCTION public.validate_salary_payment_owner();


-- Ensure ledger transactions balance before they can be posted
CREATE OR REPLACE FUNCTION public.validate_ledger_transaction_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    transaction_id_to_check UUID;
    total_debits BIGINT;
    total_credits BIGINT;
    entry_count INTEGER;
BEGIN
    transaction_id_to_check := COALESCE(NEW.transaction_id, OLD.transaction_id);

    SELECT
        COUNT(*),
        COALESCE(SUM(amount_minor) FILTER (WHERE direction = 'debit'), 0),
        COALESCE(SUM(amount_minor) FILTER (WHERE direction = 'credit'), 0)
    INTO entry_count, total_debits, total_credits
    FROM public.ledger_entries
    WHERE transaction_id = transaction_id_to_check;

    IF entry_count < 2 OR total_debits <> total_credits THEN
        RAISE EXCEPTION
            'Ledger transaction must have at least two entries and equal debits and credits';
    END IF;

    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER ledger_entries_balance_check
AFTER INSERT OR UPDATE OR DELETE ON public.ledger_entries
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION public.validate_ledger_transaction_balance();


-- Prevent posting a ledger transaction without balanced entries
CREATE OR REPLACE FUNCTION public.validate_posted_ledger_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    total_debits BIGINT;
    total_credits BIGINT;
    entry_count INTEGER;
BEGIN
    IF NEW.status = 'posted' THEN
        SELECT
            COUNT(*),
            COALESCE(SUM(amount_minor) FILTER (WHERE direction = 'debit'), 0),
            COALESCE(SUM(amount_minor) FILTER (WHERE direction = 'credit'), 0)
        INTO entry_count, total_debits, total_credits
        FROM public.ledger_entries
        WHERE transaction_id = NEW.id;

        IF entry_count < 2 OR total_debits <> total_credits THEN
            RAISE EXCEPTION 'Cannot post an unbalanced ledger transaction';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER posted_ledger_balance_check
BEFORE INSERT OR UPDATE OF status ON public.ledger_transactions
FOR EACH ROW
EXECUTE FUNCTION public.validate_posted_ledger_transaction();
