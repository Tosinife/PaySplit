# PaySplit

PaySplit is a web-based financial management application designed to help users manage salary funds, create wallets, configure automatic split rules, manage beneficiaries, and track transactions.

## Project Status

**Status: Under development — local development and integration testing.**

The React frontend and FastAPI backend are implemented and have passed initial local startup and build checks.

Some external financial integrations and production-critical verification processes are not yet implemented. PaySplit must not be treated as ready for real-money transactions.

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Backend
- Python
- FastAPI
- Supabase
- PostgreSQL
- Paystack integration (partial)
- Ninja Sandbox identity verification

## Main Features

- User registration and login
- Email confirmation through Supabase
- User dashboard
- Beneficiary management
- Wallet management
- Split rule management
- Transaction history
- Analytics interface
- Identity verification integration
- Administrator dashboard

## Authentication

PaySplit uses Supabase Authentication.

The registration process:

1. A user submits their registration details.
2. The backend creates the account through Supabase.
3. Supabase sends an email confirmation link.
4. The user opens the link and returns to the PaySplit callback page.
5. The user can then log in.

Email confirmation has been tested locally.

## Phone Number Verification — Current Limitation

Phone numbers are collected during registration and stored as contact information in the user's profile.

SMS delivery and phone-number ownership verification are not currently implemented. No SMS OTP provider is configured, so PaySplit does not claim that a phone number has been verified.

A future production implementation requires:
- An SMS provider and credentials.
- OTP generation and delivery.
- OTP expiration and one-time-use enforcement.
- Retry limits and abuse protection.
- A phone verification status stored against the user's profile.

## Identity Verification

PaySplit currently integrates with Ninja Sandbox for identity verification testing.

**Important:** The integration is configured for Sandbox only. Use test identity information supplied for the provider's sandbox. Do not submit real BVN, NIN, passport, or other sensitive identity information to the Sandbox.

The current integration performs identity matching but does not implement biometric liveness verification.

An identity match alone does not mean that a user has completed KYC. Verification can remain `in_progress`, with liveness status `pending`, until the required checks are implemented and completed.

Ninja Sandbox must not be represented as a completed production KYC solution.

## Salary Account Provisioning — Current Limitation

The current demo salary-account flow creates simulated accounts for development and testing.

These accounts are not real bank accounts and cannot receive actual salary payments.

Real salary-account provisioning requires a supported banking or account-provisioning provider, verified account ownership, and the appropriate production integration.

## Paystack Integration — Current Limitation

Paystack transaction verification is implemented to check transaction references, payment status, currency, and amount.

However:

- Dedicated salary-account pay-ins are not implemented for the current Paystack business account.
- Successful transaction verification does not independently establish that funds reached a user's designated salary account.
- The current verification service does not authorize salary crediting because the payment destination has not been confirmed.
- Outgoing transfers are not implemented.

A verified Paystack transaction must not automatically be treated as a verified salary deposit.

## Webhooks — Current Limitation

The Paystack webhook endpoint validates webhook signatures and records received events.

It does not currently process successful payment events into salary receipts or automatically trigger salary splits.

This restriction is intentional. Salary credits and split execution must only occur after the payment destination and transaction have been independently verified.

## Salary Splitting and Financial Ledger

The backend contains financial ledger tables and database functions for:

- Creating user ledger accounts.
- Recording verified salary receipts.
- Executing salary split rules.
- Recording wallet and beneficiary allocations.
- Tracking split-run statuses.

The database enforces balanced ledger transactions and checks that split runs are associated with valid posted salary receipts.

Split execution must only be invoked after the corresponding salary receipt has been securely verified and posted.

## Beneficiary Payouts — Current Limitation

Beneficiary allocations can be recorded as payable ledger balances.

However, the actual outgoing transfer to a beneficiary is not implemented because the required transfer-provider integration is not available.

A pending beneficiary allocation must not be presented as a completed bank transfer.

## Development Environment Configuration

Create environment files locally. Never commit secret keys, passwords, access tokens, or other credentials.

### Backend

Configure the following variables in `backend/.env`:

```env
SUPABASE_URL=
SUPABASE_SECRET_KEY=
PAYSTACK_SECRET_KEY=
FRONTEND_CALLBACK_URL=http://localhost:5173/auth/callback

NINJA_ENVIRONMENT=sandbox
NINJA_PUBLIC_KEY=
NINJA_SECRET_KEY=
```

The backend also uses its configured development-mode setting for demo-only functionality. Do not enable development-only financial flows in production.

### Frontend

Configure `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Use the appropriate deployed API URL when configuring the production frontend environment.

## Running Locally

### Backend

Open a terminal in the project root:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### Frontend

Open another terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Frontend URL:

`http://localhost:5173`

To create a production frontend build:

```powershell
npm.cmd run build
```

## Deployment

The project has existing deployment configurations:

- Frontend: Vercel
- Backend: Render
- Database and authentication: Supabase

Deployment configuration and environment variables must be verified before a new release. Local changes are not automatically reflected in deployed applications.

## Testing and Verification

Initial checks completed:

- Backend starts successfully.
- Backend root endpoint responds successfully.
- FastAPI documentation is accessible.
- Python application modules compile successfully.
- Frontend dependencies install successfully.
- Frontend production build completes successfully.
- Main frontend navigation pages have been manually checked.

Automated project-level tests and full end-to-end financial integration tests remain outstanding.

No real-money transfers should be used as a substitute for safe integration testing.

## Outstanding Work

Before production readiness, the following work remains:

1. Complete and test the real salary-account provisioning integration.
2. Implement independent payment destination verification.
3. Complete safe Paystack webhook processing and salary-credit handling.
4. Implement outgoing beneficiary transfers.
5. Complete identity verification and biometric liveness checks.
6. Implement phone-number OTP verification if required.
7. Complete frontend-to-backend authentication and live-data integration testing.
8. Add automated backend and frontend tests.
9. Review security, access control, database permissions, and financial transaction handling.
10. Perform deployment verification and production-readiness checks.

## Security Notes

- Never commit `.env` files or credentials.
- Do not use real identity information with Sandbox providers.
- Do not treat simulated salary accounts as real bank accounts.
- Do not credit salary payments without independent payment and destination verification.
- Do not mark pending beneficiary allocations as completed transfers.
- Keep financial database functions restricted to authorized roles.
- Do not enable development-only financial functionality in production.
