from fastapi import HTTPException, status


class LessonNotFound(HTTPException):
    def __init__(self, slug: str) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, f"lesson '{slug}' not found")


class StepNotFound(HTTPException):
    def __init__(self, slug: str, step_id: str) -> None:
        super().__init__(
            status.HTTP_404_NOT_FOUND, f"step '{step_id}' not found in lesson '{slug}'"
        )
