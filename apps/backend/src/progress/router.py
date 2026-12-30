from fastapi import APIRouter

from src.database import Database
from src.progress import service
from src.progress.schemas import CompletedStep, ImportRequest, ProgressOut
from src.students.dependencies import CurrentStudent

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("")
async def get_progress(student: CurrentStudent, db: Database) -> ProgressOut:
    """Every step the student has completed."""
    return await service.get_progress(db, student.id)


@router.put("")
async def complete_step(item: CompletedStep, student: CurrentStudent, db: Database) -> ProgressOut:
    """Marks one step as completed."""
    await service.complete_step(db, student.id, item)
    return await service.get_progress(db, student.id)


@router.post("/import")
async def import_progress(
    payload: ImportRequest, student: CurrentStudent, db: Database
) -> ProgressOut:
    """Merges progress that was saved in the browser."""
    await service.import_progress(db, student.id, payload.items)
    return await service.get_progress(db, student.id)
