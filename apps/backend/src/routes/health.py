from src.database import get_db
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter()


@router.get("/health")
async def health() -> dict[str, str]:
    """/health endpoint - Return ok if server is alive"""
    # Debe integrarse un schema de respuesta.
    return {"status": "ok"}


@router.get("/ready")
async def ready(db: AsyncSession = Depends(get_db)) -> Response:
    """/ready endpoint - Return Response object"""
    # Aca estamos integrando un objeto para retonrar pero en health no?
    try:
        # Se debe integrar un ORM, las consultas propias son peligrosas
        await db.execute(text("SELECT 1"))
        return Response(
            content='{"status":"ready"}',
            media_type="application/json",
            status_code=status.HTTP_200_OK,
        )
    except Exception:
        return Response(
            content='{"status":"unavailable"}',
            media_type="application/json",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

