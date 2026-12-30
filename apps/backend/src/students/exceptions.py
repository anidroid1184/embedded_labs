from fastapi import HTTPException, status

from src.students.constants import STUDENT_HEADER


class UnknownStudent(HTTPException):
    def __init__(self) -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED, f"send the id of an existing student in {STUDENT_HEADER}"
        )
