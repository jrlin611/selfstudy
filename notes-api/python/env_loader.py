import os
from pathlib import Path

from dotenv import load_dotenv


def load_project_env():
    """
    Load env from backend directory.
    - If APP_ENV exists, load .env.<APP_ENV> first
    - Then always load .env
    """
    base_dir = Path(__file__).resolve().parent
    app_env = (os.getenv("APP_ENV") or "").strip().lower()

    if app_env:
        scoped = base_dir / f".env.{app_env}"
        if scoped.exists():
            load_dotenv(scoped, override=False)

    load_dotenv(base_dir / ".env", override=False)
