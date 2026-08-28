from src.database import get_db
from src.i18n import normalize_locale, pick_locale
from src.models import Lesson
from src.schemas import LessonDetail, LessonStepOut, LessonSummary, Locale
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

router = APIRouter(prefix="/api/v1")


@router.get("/lessons", response_model=list[LessonSummary])
async def list_lessons(
    locale: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[LessonSummary]:
    """/lessons endpoint - Return the lessons obtained"""
    # nombres de variables poco indicativos
    # Locale funciona para cambiar el idioma, deberia estar correctamente documentado
    lenguage: Locale = normalize_locale(locale)
    # Aca usaremos mejor SQL model
    result = await db.execute(select(Lesson).order_by(Lesson.slug.asc()))
    # Falta verificar la conexion
    # Falta agregar un modelo de respuesta directo para conseguir la informacion
    # podemos incluir un servicio que se encargue solo de ello
    lessons = result.scalars().all()
    return [
        LessonSummary(
            id=lesson.id,
            slug=lesson.slug,
            title=pick_locale(lesson.title, lenguage),
            status=lesson.status,
            summary=pick_locale(lesson.summary, lenguage),
        )
        for lesson in lessons
    ]


@router.get("/lessons/{slug}", response_model=LessonDetail)
async def get_lesson(
    slug: str,
    locale: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> LessonDetail:
    """/lessons/{slug} endpoint - Return detailed information about one specific lesson"""
    lenguage: Locale = normalize_locale(locale)
    result = await db.execute(
        select(Lesson).where(Lesson.slug == slug).options(selectinload(Lesson.steps))
    )
    lesson = result.scalar_one_or_none()
    if lesson is None:
        raise HTTPException(status_code=404, detail=f"lesson '{slug}' not found")

    steps = sorted(lesson.steps, key=lambda s: s.position)
    return LessonDetail(
        id=lesson.id,
        slug=lesson.slug,
        title=pick_locale(lesson.title, lenguage),
        status=lesson.status,
        summary=pick_locale(lesson.summary, lenguage),
        steps=[
            LessonStepOut(
                id=step.id,
                kind=step.kind,
                title=pick_locale(step.title, lenguage),
                narration=pick_locale(step.narration, lenguage),
                visual=step.visual,
            )
            for step in steps
        ],
    )
