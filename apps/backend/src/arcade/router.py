from fastapi import APIRouter

from src.arcade import service
from src.arcade.schemas import Rounds, RoundsOut
from src.database import Database
from src.students.dependencies import CurrentStudent

router = APIRouter(prefix="/arcade", tags=["arcade"])


@router.get("/rounds")
async def get_rounds(student: CurrentStudent, db: Database) -> RoundsOut:
    """Every round the student has finished, oldest first."""
    return await service.get_rounds(db, student.id)


@router.post("/rounds")
async def add_rounds(payload: Rounds, student: CurrentStudent, db: Database) -> RoundsOut:
    """Saves one round, or many when they come from the browser."""
    await service.add_rounds(db, student.id, payload.items)
    return await service.get_rounds(db, student.id)
