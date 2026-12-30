from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import StringConstraints

from src.i18n import Locale
from src.schemas import ApiSchema
from src.students.constants import DEFAULT_AVATAR

Avatar = Literal["green", "cyan", "amber", "red"]
DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)]


class StudentProfile(ApiSchema):
    """What the student can edit. An empty name means they have not chosen one."""

    display_name: DisplayName = ""
    avatar: Avatar = DEFAULT_AVATAR
    locale: Locale = "en"


class StudentOut(StudentProfile):
    id: UUID
    created_at: datetime
