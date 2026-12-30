from sqlmodel.ext.asyncio.session import AsyncSession

from src.students.models import Student
from src.students.schemas import StudentProfile


async def save_profile(db: AsyncSession, student: Student, profile: StudentProfile) -> Student:
    student.sqlmodel_update(profile.model_dump())
    db.add(student)
    await db.commit()
    await db.refresh(student)
    return student


async def delete_student(db: AsyncSession, student: Student) -> None:
    """Also deletes the student's progress, through the foreign key."""
    await db.delete(student)
    await db.commit()
