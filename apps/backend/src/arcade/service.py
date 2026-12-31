from collections.abc import Iterable
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.arcade.models import ArcadeRound
from src.arcade.schemas import Round, RoundsOut

# The date comes from the student's device, and its clock can be ahead
CLOCK_ERROR = timedelta(days=1)


def _utc(value: datetime) -> datetime:
    """SQLite drops the time zone; every date is stored in UTC."""
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


async def get_rounds(db: AsyncSession, student_id: UUID) -> RoundsOut:
    query = (
        select(ArcadeRound)
        .where(ArcadeRound.student_id == student_id)
        .order_by(ArcadeRound.played_at)
    )
    return RoundsOut(
        items=[
            Round(game=row.game, score=row.score, played_at=_utc(row.played_at))
            for row in (await db.exec(query)).all()
        ]
    )


async def add_rounds(db: AsyncSession, student_id: UUID, items: Iterable[Round]) -> None:
    """The moment it was played identifies a round, so sending it twice adds it once."""
    saved = {item.played_at for item in (await get_rounds(db, student_id)).items}
    for item in items:
        played_at = _utc(item.played_at)
        if played_at in saved or played_at > datetime.now(UTC) + CLOCK_ERROR:
            continue
        saved.add(played_at)
        db.add(
            ArcadeRound(
                student_id=student_id, played_at=played_at, game=item.game, score=item.score
            )
        )
    await db.commit()
