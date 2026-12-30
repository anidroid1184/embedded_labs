from datetime import datetime
from typing import Annotated

from pydantic import AwareDatetime, Field

from src.schemas import ApiSchema

Attempts = Annotated[int, Field(ge=1, le=1000)]


class CompletedStep(ApiSchema):
    lesson_slug: str
    step_id: str
    attempts: Attempts = 1


class ImportedStep(CompletedStep):
    completed_at: AwareDatetime


class ImportRequest(ApiSchema):
    items: Annotated[list[ImportedStep], Field(max_length=5000)]


class ProgressItem(CompletedStep):
    completed_at: datetime


class ProgressOut(ApiSchema):
    items: list[ProgressItem]
