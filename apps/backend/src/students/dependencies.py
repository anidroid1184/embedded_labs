from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header

from src.database import Database
from src.students.constants import STUDENT_HEADER
from src.students.exceptions import UnknownStudent
from src.students.models import Student


async def get_current_student(
    db: Database,
    guest_id: Annotated[str | None, Header(alias=STUDENT_HEADER)] = None,
) -> Student:
    """Finds who is making the request.

    Today a student is whoever holds the id: there is no password. When sign-in
    arrives, check the token here. Every route already depends on this function,
    so none of them has to change.
    """
    try:
        student_id = UUID(guest_id or "")
    except ValueError:
        raise UnknownStudent from None
    student = await db.get(Student, student_id)
    if student is None:
        raise UnknownStudent
    return student


CurrentStudent = Annotated[Student, Depends(get_current_student)]
