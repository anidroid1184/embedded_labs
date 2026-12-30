from fastapi import APIRouter, Response, status
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import select

from src.database import Database
from src.health.schemas import HealthStatus

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> HealthStatus:
    """The process is alive."""
    return HealthStatus(status="ok")


@router.get("/ready")
async def ready(db: Database, response: Response) -> HealthStatus:
    """The process can reach the database."""
    try:
        await db.exec(select(1))
    except (SQLAlchemyError, OSError):
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthStatus(status="unavailable")
    return HealthStatus(status="ready")
