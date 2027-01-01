from sqlalchemy.orm import selectinload
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.i18n import Locale, localize
from src.lessons.constants import GRADED_KINDS, PUBLISHED
from src.lessons.exceptions import LessonNotFound
from src.lessons.models import Lesson, Unit
from src.lessons.schemas import LessonDetail, LessonSummary, UnitOut, step_payload


def _base_fields(lesson: Lesson, language: Locale) -> dict:
    return {
        "id": lesson.id,
        "slug": lesson.slug,
        "kind": lesson.kind,
        "status": lesson.status,
        "minutes": lesson.minutes,
        "title": localize(lesson.title, language),
        "summary": localize(lesson.summary, language),
    }


async def get_course(db: AsyncSession, language: Locale) -> list[UnitOut]:
    query = (
        select(Unit)
        .order_by(Unit.position)
        .options(selectinload(Unit.lessons).selectinload(Lesson.steps))
    )
    units = (await db.exec(query)).all()
    return [
        UnitOut(
            slug=unit.slug,
            stage=localize(unit.stage, language),
            title=localize(unit.title, language),
            summary=localize(unit.summary, language),
            boss=localize(unit.boss, language),
            links=localize(unit.links, language),
            lessons=[
                LessonSummary(
                    **_base_fields(lesson, language),
                    step_ids=[step.id for step in lesson.steps],
                    graded_ids=[step.id for step in lesson.steps if step.kind in GRADED_KINDS],
                )
                for lesson in unit.lessons
                if lesson.status == PUBLISHED
            ],
        )
        for unit in units
    ]


async def get_lesson(db: AsyncSession, slug: str) -> Lesson:
    query = select(Lesson).where(Lesson.slug == slug).options(selectinload(Lesson.steps))
    lesson = (await db.exec(query)).one_or_none()
    if lesson is None:
        raise LessonNotFound(slug)
    return lesson


async def get_lesson_detail(db: AsyncSession, slug: str, language: Locale) -> LessonDetail:
    lesson = await get_lesson(db, slug)
    return LessonDetail(
        **_base_fields(lesson, language),
        steps=[
            step_payload(step.id, step.kind, localize(step.content, language))
            for step in lesson.steps
        ],
    )
