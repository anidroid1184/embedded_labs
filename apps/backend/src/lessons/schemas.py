from typing import Any
from uuid import UUID

from pydantic import ConfigDict

from src.schemas import ApiSchema


class LessonBase(ApiSchema):
    id: UUID
    slug: str
    kind: str
    status: str
    minutes: int
    title: str
    summary: str


class LessonSummary(LessonBase):
    step_ids: list[str]
    graded_ids: list[str]


class LessonStepOut(ApiSchema):
    """Steps also carry quiz, challenge, match, debug, visual, code... depending on their kind."""

    model_config = ConfigDict(extra="allow")

    id: str
    kind: str
    title: str
    narration: str


class LessonDetail(LessonBase):
    steps: list[LessonStepOut]


class UnitLink(ApiSchema):
    title: str
    url: str
    kind: str
    lang: str
    note: str


class UnitOut(ApiSchema):
    slug: str
    stage: str
    title: str
    summary: str
    boss: str
    links: list[UnitLink]
    lessons: list[LessonSummary]


def step_payload(step_id: str, kind: str, content: dict[str, Any]) -> LessonStepOut:
    return LessonStepOut(id=step_id, kind=kind, **content)
