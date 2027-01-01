from typing import Any
from uuid import UUID

from sqlmodel import JSON, Field, Relationship, SQLModel

from src.lessons.constants import DRAFT


class Unit(SQLModel, table=True):
    __tablename__ = "units"

    slug: str = Field(primary_key=True)
    position: int
    # Consecutive units with the same stage are shown together
    stage: dict[str, str] = Field(sa_type=JSON)
    title: dict[str, str] = Field(sa_type=JSON)
    summary: dict[str, str] = Field(sa_type=JSON)
    # The bug that guards the unit test
    boss: dict[str, str] = Field(sa_type=JSON)
    # Where to keep reading
    links: list[dict[str, Any]] = Field(sa_type=JSON)

    lessons: list["Lesson"] = Relationship(
        back_populates="unit", sa_relationship_kwargs={"order_by": "Lesson.position"}
    )


class Lesson(SQLModel, table=True):
    __tablename__ = "lessons"

    id: UUID = Field(primary_key=True)
    slug: str = Field(unique=True)
    # Empty when the lesson was removed from content/. The row stays because
    # student progress points to it.
    unit_slug: str | None = Field(default=None, foreign_key="units.slug")
    position: int = 0
    kind: str = "lesson"
    status: str = DRAFT
    minutes: int = 5
    title: dict[str, str] = Field(sa_type=JSON)
    summary: dict[str, str] = Field(sa_type=JSON)

    unit: Unit | None = Relationship(back_populates="lessons")
    steps: list["LessonStep"] = Relationship(
        back_populates="lesson",
        cascade_delete=True,
        sa_relationship_kwargs={"order_by": "LessonStep.position"},
    )


class LessonStep(SQLModel, table=True):
    __tablename__ = "lesson_steps"

    lesson_id: UUID = Field(primary_key=True, foreign_key="lessons.id", ondelete="CASCADE")
    id: str = Field(primary_key=True)
    position: int
    kind: str
    # Everything else in the step, as described in content/schema/lesson.schema.json
    content: dict[str, Any] = Field(sa_type=JSON)

    lesson: Lesson = Relationship(back_populates="steps")
