from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgres://embedded:changeme@localhost:15433/embedded_labs"
    content_dir: Path = Path("../../content")
    cors_origin: str = "http://localhost:5173"

    @property
    def sqlalchemy_url(self) -> str:
        for prefix in ("postgres://", "postgresql://"):
            if self.database_url.startswith(prefix):
                return self.database_url.replace(prefix, "postgresql+asyncpg://", 1)
        return self.database_url

    @property
    def content_path(self) -> Path:
        """Relative paths start at apps/backend, wherever the command runs."""
        return (BACKEND_DIR / self.content_dir).resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
