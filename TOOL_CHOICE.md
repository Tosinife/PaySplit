# PaySplit – Tool Choice and Technical Approach

## 1. Project Overview

PaySplit is a full-stack fintech application designed to help salaried individuals automatically distribute incoming salary payments into multiple financial destinations based on predefined allocation rules.

The application uses a separate frontend and backend architecture, with a relational database for storing and managing application data.

## 2. Programming Languages

**Python:** Used for backend development because of its readability, flexibility and strong ecosystem for building APIs and implementing business logic.

**JavaScript:** Used to develop the frontend and handle interactions between the user interface and backend API.

## 3. Frameworks and Libraries

- **React:** Used to build reusable interface components and interactive application pages.
- **Vite:** Used as the frontend development and build tool.
- **Tailwind CSS:** Used for styling and responsive layouts.
- **React Router:** Used to manage frontend navigation.
- **Lucide React:** Used for interface icons.
- **FastAPI:** Used for backend API development, request validation and automatic API documentation.

## 4. Database and Backend Services

**Supabase:** Used as the hosted database platform.

**PostgreSQL:** Used as the relational database for storing user profiles, salary accounts, wallets, beneficiaries, split rules, salary payments, transactions and ledger records.

## 5. Development and Version Control Tools

- **Visual Studio Code:** Primary code editor.
- **Git:** Version control and tracking project changes.
- **GitHub:** Source code hosting and repository management.

## 6. Deployment Platforms

- **Vercel:** Used to deploy the React frontend.
- **Render:** Used to deploy the FastAPI backend.
- **Supabase Cloud:** Used to host the PostgreSQL database.

These platforms were selected to make the application accessible online while keeping the frontend, backend and database independently managed.

## 7. Architecture and Technical Approach

PaySplit follows a frontend-and-backend architecture.

The React frontend communicates with the FastAPI backend through HTTP API requests.

The backend handles authentication, validation, business logic, salary allocation processing and transaction operations.

Supabase PostgreSQL stores persistent application data.

The salary allocation engine processes confirmed salary payments against active split rules. Rules are executed according to their configured priority, with support for percentage-based and fixed-amount allocations.

Transaction and ledger records provide a history of financial operations.

The application also includes administrative functionality for managing users and viewing salary payment information.

## 8. Payment and Integration Approach

The project includes development-only simulated salary payment functionality for testing the salary allocation workflow.

The architecture is designed to support external financial service integrations. However, production dedicated salary account provisioning and actual external beneficiary bank transfers remain dependent on provider integration and approval.

Simulated transactions are not represented as real bank transfers.

## 9. Conclusion

The selected technologies provided a practical foundation for developing and deploying a full-stack fintech application.

The combination of React, FastAPI and PostgreSQL allowed the frontend, backend and database to be developed as separate but integrated components.

The deployment platforms made the application accessible online, while Git and GitHub supported source code management throughout development.