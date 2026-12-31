from collections.abc import Iterable
from datetime import UTC, datetime
from uuid import UUID

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.lessons.exceptions import StepNotFound
from src.lessons.models import Lesson, LessonStep
from src.lessons.service import get_lesson
from src.progress.models import StepProgress
from src.progress.schemas import CompletedStep, ImportedStep, ProgressItem, ProgressOut


async def get_progress(db: AsyncSession, student_id: UUID) -> ProgressOut:
    query = (
        select(StepProgress, Lesson.slug)
        .join(Lesson, Lesson.id == StepProgress.lesson_id)
        .where(StepProgress.student_id == student_id)
        .order_by(StepProgress.completed_at)
    )
    return ProgressOut(
        items=[
            ProgressItem(
                lesson_slug=slug,
                step_id=row.step_id,
                attempts=row.attempts,
                # SQLite drops the time zone; every date is stored in UTC
                completed_at=row.completed_at.replace(tzinfo=row.completed_at.tzinfo or UTC),
            )
            for row, slug in (await db.exec(query)).all()
        ]
    )


async def complete_step(db: AsyncSession, student_id: UUID, item: CompletedStep) -> None:
    """Repeating a step keeps its first date and its best number of attempts."""
    lesson = await get_lesson(db, item.lesson_slug)
    if item.step_id not in {step.id for step in lesson.steps}:
        raise StepNotFound(item.lesson_slug, item.step_id)
    saved = await db.get(StepProgress, (student_id, lesson.id, item.step_id))
    if saved is None:
        saved = StepProgress(
            student_id=student_id,
            lesson_id=lesson.id,
            step_id=item.step_id,
            completed_at=datetime.now(UTC),
            attempts=item.attempts,
        )
    saved.attempts = min(saved.attempts, item.attempts)
    db.add(saved)
    await db.commit()


async def import_progress(
    db: AsyncSession, student_id: UUID, items: Iterable[ImportedStep]
) -> None:
    """Adds progress saved in the browser. Skips unknown steps and known progress."""
    query = select(Lesson.slug, Lesson.id, LessonStep.id).join(
        LessonStep, LessonStep.lesson_id == Lesson.id
    )
    lesson_ids = {(slug, step): lesson for slug, lesson, step in (await db.exec(query)).all()}
    saved = {(item.lesson_slug, item.step_id) for item in (await get_progress(db, student_id)).items}

    for item in items:
        key = (item.lesson_slug, item.step_id)
        if key in saved or key not in lesson_ids:
            continue
        saved.add(key)
        db.add(
            StepProgress(
                student_id=student_id,
                lesson_id=lesson_ids[key],
                step_id=item.step_id,
                completed_at=min(item.completed_at.astimezone(UTC), datetime.now(UTC)),
                attempts=item.attempts,
            )
        )
    await db.commit()
