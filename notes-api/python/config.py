import os

from env_loader import load_project_env

load_project_env()


def _env(key: str, default: str | None = None) -> str | None:
    val = os.getenv(key)
    if val is None:
        return default
    val = val.strip()
    return val if val else default


def _require(key: str) -> str:
    val = _env(key)
    if not val:
        raise RuntimeError(f"Missing env: {key}. Please fill notes-api/python/.env")
    return val


def _bool(key: str, default: str = "false") -> bool:
    return (_env(key, default) or default).lower() in ("1", "true", "yes", "on")


def _int(key: str, default: str) -> int:
    return int(_env(key, default) or default)


SECRET_KEY = _require("SECRET_KEY")
PORT = _int("PORT", "5000")
FLASK_HOST = _env("FLASK_HOST", "0.0.0.0") or "0.0.0.0"
FLASK_DEBUG = _bool("FLASK_DEBUG", "true")

CORS_ORIGINS = [i.strip() for i in (_require("CORS_ORIGINS").split(",")) if i.strip()]
BACKEND_PUBLIC_BASE_URL = _require("BACKEND_PUBLIC_BASE_URL")
FRONTEND_PUBLIC_BASE_URL = _require("FRONTEND_PUBLIC_BASE_URL")
VERIFY_SUCCESS_URL = _env("VERIFY_SUCCESS_URL") or f"{FRONTEND_PUBLIC_BASE_URL.rstrip('/')}/verify-success"
VERIFY_FAIL_URL = _env("VERIFY_FAIL_URL") or f"{FRONTEND_PUBLIC_BASE_URL.rstrip('/')}/verify-failed"

JWT_EXPIRE_HOURS = _int("JWT_EXPIRE_HOURS", "24")
EMAIL_VERIFY_SUBJECT = _env("EMAIL_VERIFY_SUBJECT", "邮箱验证 · 自学笔记") or "邮箱验证 · 自学笔记"
PASSWORD_RESET_SUBJECT = _env("PASSWORD_RESET_SUBJECT", "重置密码 · 自学笔记") or "重置密码 · 自学笔记"
PASSWORD_RESET_EXPIRE_MINUTES = _int("PASSWORD_RESET_EXPIRE_MINUTES", "30")
PASSWORD_RESET_URL = _env("PASSWORD_RESET_URL") or f"{FRONTEND_PUBLIC_BASE_URL.rstrip('/')}/reset-password"

MYSQL_HOST = _require("MYSQL_HOST")
MYSQL_USER = _require("MYSQL_USER")
MYSQL_PASSWORD = _require("MYSQL_PASSWORD")
MYSQL_DB = _require("MYSQL_DB")

DB_CONFIG = {
    "host": MYSQL_HOST,
    "user": MYSQL_USER,
    "password": MYSQL_PASSWORD,
    "database": MYSQL_DB,
}

SMTP_SERVER = _env("SMTP_SERVER")
SMTP_PORT = _int("SMTP_PORT", "465")
SENDER_EMAIL = _env("SENDER_EMAIL")
SENDER_PASSWORD = _env("SENDER_PASSWORD")

ADMIN_EMAIL = (_env("ADMIN_EMAIL", "admin@example.com") or "admin@example.com").lower()
ADMIN_PASSWORD = _env("ADMIN_PASSWORD", "admin123456") or "admin123456"
ADMIN_NAME = _env("ADMIN_NAME", "Admin") or "Admin"

ALLOW_MOCK_PAYMENT = _bool("ALLOW_MOCK_PAYMENT", "true")
ALLOW_DEV_VERIFY_URL = _bool("ALLOW_DEV_VERIFY_URL", "true")
PAYMENT_PRICE_NOTES_CNY = _env("PAYMENT_PRICE_NOTES_CNY", "9.90") or "9.90"
PAYMENT_SUBJECT = _env("PAYMENT_SUBJECT", "自学笔记 · 全部笔记解锁") or "自学笔记 · 全部笔记解锁"
