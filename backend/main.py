
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.auth import router as auth_router
from app.routers.beneficiaries import router as beneficiaries_router
from app.routers.split_rules import router as split_rules_router
from app.routers.kyc import router as kyc_router
from app.routers.admin import router as admin_router
from app.routers.salary_accounts import router as salary_accounts_router
from app.routers.webhooks import router as webhooks_router
from app.routers.webhook_retries import router as webhook_retries_router
from app.routers.wallets import router as wallets_router
from app.routers.splits import router as splits_router


app = FastAPI(
    title="PaySplit API",
    description="Backend API for PaySplit salary allocation platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://pay-split-eight.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(beneficiaries_router)
app.include_router(split_rules_router)
app.include_router(kyc_router)
app.include_router(admin_router)
app.include_router(salary_accounts_router)
app.include_router(webhooks_router)
app.include_router(webhook_retries_router)
app.include_router(wallets_router)
app.include_router(splits_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to PaySplit API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
