from fastapi import APIRouter, status

from src.database import Database
from src.students import service
from src.students.dependencies import CurrentStudent
from src.students.models import Student
from src.students.schemas import StudentOut, StudentProfile

router = APIRouter(prefix="/students", tags=["students"])


@router.post("", status_code=status.HTTP_201_CREATED, response_model=StudentOut)
async def create_student(profile: StudentProfile, db: Database) -> Student:
    """Creates a student. Keep the returned id: it identifies every later request."""
    return await service.save_profile(db, Student(), profile)


@router.get("/me", response_model=StudentOut)
async def get_me(student: CurrentStudent) -> Student:
    return student


@router.put("/me", response_model=StudentOut)
async def update_me(profile: StudentProfile, student: CurrentStudent, db: Database) -> Student:
    return await service.save_profile(db, student, profile)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(student: CurrentStudent, db: Database) -> None:
    """Deletes the profile and all the progress. It cannot be undone."""
    await service.delete_student(db, student)
