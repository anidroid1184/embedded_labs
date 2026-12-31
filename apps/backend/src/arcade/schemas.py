from typing import Annotated, Literal

from pydantic import AwareDatetime, Field

from src.schemas import ApiSchema


class Round(ApiSchema):
    game: Literal["bits", "hex", "ops"]
    # A round lasts one minute, so a higher score is not a real one
    score: Annotated[int, Field(ge=0, le=200)]
    played_at: AwareDatetime


class Rounds(ApiSchema):
    items: Annotated[list[Round], Field(max_length=5000)]


class RoundsOut(ApiSchema):
    items: list[Round]
