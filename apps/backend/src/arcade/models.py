from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel


class ArcadeRound(SQLModel, table=True):
    """One finished round. Records, XP and missions are calculated from these."""

    __tablename__ = "arcade_rounds"

    student_id: UUID = Field(primary_key=True, foreign_key="students.id", ondelete="CASCADE")
    played_at: datetime = Field(primary_key=True, sa_type=DateTime(timezone=True))
    game: str
    score: int
