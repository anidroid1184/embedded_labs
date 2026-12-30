"""Copies content/ into the database. Safe to run on every start."""

import json
from pathlib import Path
from uuid import UUID

from sqlmodel import delete, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.lessons.models import Lesson, LessonStep, Unit


def _read(path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    data.pop("$schema", None)
    return data


async def seed_course(db: AsyncSession, content_path: Path) -> None:
    folders = sorted(path.parent for path in content_path.glob("units/*/unit.json"))
    if not folders:
        raise FileNotFoundError(f"no units found in {content_path}: check CONTENT_DIR")

    # Lessons no longer in content/ stay in the table but leave the path.
    await db.exec(update(Lesson).values(unit_slug=None))
    await db.exec(delete(LessonStep))

    unit_slugs = []
    for unit_position, folder in enumerate(folders):
        unit = Unit(position=unit_position, **_read(folder / "unit.json"))
        await db.merge(unit)
        await db.flush()
        unit_slugs.append(unit.slug)

        files = sorted(path for path in folder.glob("*.json") if path.name != "unit.json")
        for position, path in enumerate(files):
            data = _read(path)
            steps = data.pop("steps")
            lesson_id = UUID(data.pop("id"))
            await db.merge(Lesson(id=lesson_id, unit_slug=unit.slug, position=position, **data))
            await db.flush()
            for step_position, step in enumerate(steps):
                db.add(
                    LessonStep(
                        lesson_id=lesson_id,
                        id=step.pop("id"),
                        position=step_position,
                        kind=step.pop("kind"),
                        content=step,
                    )
                )

    await db.exec(delete(Unit).where(Unit.slug.not_in(unit_slugs)))
    await db.commit()
