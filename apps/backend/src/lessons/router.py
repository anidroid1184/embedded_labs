from fastapi import APIRouter

from src.database import Database
from src.i18n import Language
from src.lessons import service
from src.lessons.schemas import LessonDetail, UnitOut

router = APIRouter(tags=["lessons"])


@router.get("/course")
async def get_course(db: Database, language: Language) -> list[UnitOut]:
    """The whole learning path: units in order, each with its published lessons."""
    return await service.get_course(db, language)


@router.get("/lessons/{slug}", response_model_exclude_unset=True)
async def get_lesson(slug: str, db: Database, language: Language) -> LessonDetail:
    """One lesson with all its steps."""
    return await service.get_lesson_detail(db, slug, language)
