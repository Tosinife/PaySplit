# PaySplit

**Automated Salary Allocation and Financial Management Platform**

PaySplit is a fintech application designed to help salaried individuals automatically distribute their incoming salary into multiple financial destinations based on rules they configure.

Users can create purpose-based wallets, add beneficiaries, establish salary allocation rules and monitor their transactions from a single dashboard.

The platform is designed to make salary management more organised, transparent and automated.

## Live Application

- **Frontend:** https://pay-split-eight.vercel.app
- **Backend API:** https://paysplit-backend-fh8h.onrender.com

## Project Overview

PaySplit addresses the challenge of manually distributing monthly income across savings, personal financial goals and payments to other people.

For example, a user receiving a monthly salary of ₦600,000 could configure allocation rules such as:

- 10% towards a savings destination.
- ₦100,000 for a beneficiary.
- ₦50,000 for another beneficiary.
- ₦200,000 towards personal savings.

When a confirmed salary payment is received, the platform processes the configured rules according to their priority and records the resulting allocations.

Users can monitor their financial activities through their dashboard and transaction history.

## Key Features

### User Features

- User dashboard with financial summaries.
- Wallet management.
- Beneficiary management.
- Salary split rule creation and management.
- Percentage-based and fixed-amount allocation rules.
- Rule prioritisation.
- Activate, pause and resume split rules.
- Transaction history and transaction details.
- CSV transaction export.
- Salary account and KYC status information.

### Admin Features

- Administrative dashboard.
- User management.
- User account and KYC information.
- Salary payment records.
- Development-only demo salary funding functionality.

### Salary Allocation Engine

The backend includes a salary allocation engine designed to:

- Process confirmed salary payments.
- Execute active split rules according to priority.
- Calculate percentage-based and fixed-amount allocations.
- Check available funds before allocation.
- Record wallet and beneficiary allocations.
- Maintain transaction and ledger records.
- Prevent duplicate allocation of the same salary payment.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application |
| Vite | Frontend development and build tool |
| Tailwind CSS | User interface styling |
| React Router | Frontend navigation |
| Lucide React | Interface icons |
| FastAPI | Backend API |
| Python | Backend development |
| Supabase | Database and backend data storage |
| PostgreSQL | Relational database |
| Git and GitHub | Version control and source code hosting |
| Vercel | Frontend deployment |
| Render | Backend deployment |

## System Architecture

PaySplit uses a frontend-and-backend architecture.

**Frontend**

The React application provides the user and administrative interfaces. It communicates with the backend through HTTP API requests.

**Backend**

The FastAPI application handles authentication, business logic, salary allocation, transaction processing and administrative operations.

**Database**

Supabase PostgreSQL stores application data, including user profiles, salary accounts, wallets, beneficiaries, split rules, salary payments, transactions and ledger records.

**Communication Flow**

1. A user interacts with the frontend.
2. The frontend sends requests to the FastAPI backend.
3. The backend validates requests and applies the relevant business logic.
4. Application data is retrieved from or stored in Supabase.
5. The backend returns the results to the frontend.

## Local Development Setup

### Prerequisites

Install the following:

- Python 3.10 or later.
- Node.js and npm.
- Git.
- A Supabase project with the required database schema.

### 1. Clone the Repository

```bash
git clone https://github.com/Tosinife/PaySplit.git
cd PaySplit
```

### 2. Backend Setup

Create and activate a Python virtual environment.

**Windows PowerShell:**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
pip install -r ../requirements.txt
```

Configure the backend environment variables in a `.env` file using the project's required Supabase credentials and application settings.

Do not commit secret keys, database passwords or environment files to GitHub.

Start the backend:

```powershell
uvicorn app.main:app --reload --port 8000
```

The local API will be available at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend
npm install
```

Create or configure the frontend `.env` file:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Vite will display the local frontend address in the terminal, normally:

```text
http://localhost:5173
```

## Environment Configuration

The application uses environment variables to keep configuration and sensitive credentials outside the source code.

Backend configuration includes the required Supabase connection details, authentication settings and application-specific environment variables.

Frontend configuration includes the backend API URL.

Use the existing environment variable names defined in the project. Never publish private credentials or production secrets.

## Deployment

PaySplit is deployed using separate hosting services for the frontend and backend.

- **Frontend hosting:** Vercel
- **Backend hosting:** Render
- **Database hosting:** Supabase

The frontend communicates with the deployed backend through the configured API URL.

## Security and Financial Integrity

The application incorporates backend validation and controlled transaction processing.

Important implementation considerations include:

- Authentication and role-based access control.
- Server-side validation of financial operations.
- Idempotency checks to prevent duplicate salary allocations.
- Ledger-based transaction recording.
- Validation of salary account ownership and payment status.
- Restricted development-only demo payment functionality.

Demo salary payments are simulated testing transactions and do not represent actual bank transfers.

## Current Implementation Status

The current implementation includes the main user and administrative interfaces, backend API, database integration, salary allocation logic, wallet management, beneficiary management, split rule management and transaction history.

The internal wallet allocation workflow is implemented.

Some external financial integrations remain dependent on provider approval and integration work. These include:

- Production dedicated salary account provisioning.
- Actual external beneficiary bank transfers.
- Production-ready salary payment confirmation and automated allocation through a live banking provider.

The demo payment functionality is intended for development and testing, not as a replacement for real salary payments.

## Project Structure

```text
PaySplit/
│
├── backend/
│   └── app/
│       ├── routers/
│       ├── services/
│       ├── models/
│       └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── public/
│   └── package.json
│
├── requirements.txt
├── README.md
└── .gitignore
```

*The structure above is a simplified overview of the application.*

## Author

**Oluwatosin Deborah Alebiosu**

GitHub: https://github.com/Tosinife

## Project Purpose

PaySplit was developed as a full-stack fintech project for the Talent Nation Build practical project assessment.

The project demonstrates frontend development, backend API development, database integration, financial business logic, transaction processing and application deployment.