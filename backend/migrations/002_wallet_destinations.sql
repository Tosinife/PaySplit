
BEGIN;

-- 1. Create Wallets.
CREATE TABLE IF NOT EXISTS public.wallets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name text NOT NULL,
    category text NOT NULL DEFAULT 'savings',
    target_minor bigint,
    currency character(3) NOT NULL DEFAULT 'NGN',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT wallets_id_user_id_unique UNIQUE (id, user_id),
    CONSTRAINT wallets_target_positive
        CHECK (target_minor IS NULL OR target_minor > 0)
);

CREATE INDEX IF NOT EXISTS wallets_user_id_idx
ON public.wallets(user_id);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own wallets" ON public.wallets;
DROP POLICY IF EXISTS "Users can create their own wallets" ON public.wallets;
DROP POLICY IF EXISTS "Users can update their own wallets" ON public.wallets;
DROP POLICY IF EXISTS "Users can delete their own wallets" ON public.wallets;

CREATE POLICY "Users can view their own wallets"
ON public.wallets FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own wallets"
ON public.wallets FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own wallets"
ON public.wallets FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own wallets"
ON public.wallets FOR DELETE TO authenticated
USING (auth.uid() = user_id);


-- 2. Add the Wallet reference to split rules.
ALTER TABLE public.split_rules
ADD COLUMN IF NOT EXISTS wallet_id uuid;


-- 3. Create a Wallet for every existing savings rule.
INSERT INTO public.wallets (
    id, user_id, name, category, currency
)
SELECT
    id, user_id, 'Savings', 'savings', currency
FROM public.split_rules
WHERE destination_type = 'savings'
ON CONFLICT (id) DO NOTHING;


-- 4. Remove old destination constraints.
ALTER TABLE public.split_rules
DROP CONSTRAINT IF EXISTS valid_split_destination;

ALTER TABLE public.split_rules
DROP CONSTRAINT IF EXISTS split_rules_destination_type_check;


-- 5. Convert existing savings rules into Wallet rules.
UPDATE public.split_rules
SET
    wallet_id = id,
    destination_type = 'wallet'
WHERE destination_type = 'savings';


-- 6. Add the new destination constraints.
ALTER TABLE public.split_rules
ADD CONSTRAINT split_rules_destination_type_check
CHECK (destination_type IN ('wallet', 'beneficiary'));

ALTER TABLE public.split_rules
ADD CONSTRAINT valid_split_destination
CHECK (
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
);


-- 7. Ensure the Wallet belongs to the same user.
ALTER TABLE public.split_rules
DROP CONSTRAINT IF EXISTS split_wallet_belongs_to_user;

ALTER TABLE public.split_rules
ADD CONSTRAINT split_wallet_belongs_to_user
FOREIGN KEY (wallet_id, user_id)
REFERENCES public.wallets(id, user_id)
ON DELETE RESTRICT;


-- 8. Allow equal priorities.
ALTER TABLE public.split_rules
DROP CONSTRAINT IF EXISTS unique_user_priority;


-- 9. Enforce one rule per Wallet or Beneficiary.
CREATE UNIQUE INDEX IF NOT EXISTS one_rule_per_wallet
ON public.split_rules(wallet_id)
WHERE wallet_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS one_rule_per_beneficiary
ON public.split_rules(beneficiary_id)
WHERE beneficiary_id IS NOT NULL;


-- 10. Support deterministic execution order.
CREATE INDEX IF NOT EXISTS split_rules_execution_order_idx
ON public.split_rules(user_id, priority, created_at, id);

COMMIT;
