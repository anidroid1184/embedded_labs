from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel


class StepProgress(SQLModel, table=True):
    """One row for each step a student has completed."""

    __tablename__ = "step_progress"

    student_id: UUID = Field(primary_key=True, foreign_key="students.id", ondelete="CASCADE")
    lesson_id: UUID = Field(primary_key=True, foreign_key="lessons.id", ondelete="CASCADE")
    step_id: str = Field(primary_key=True)
    completed_at: datetime = Field(sa_type=DateTime(timezone=True))
    attempts: int = 1
