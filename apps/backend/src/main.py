from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.arcade.router import router as arcade_router
from src.config import get_settings
from src.database import get_engine, session_factory
from src.health.router import router as health_router
from src.lessons.router import router as lessons_router
from src.lessons.seed import seed_course
from src.progress.router import router as progress_router
from src.students.router import router as students_router

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Tables come from Alembic: run `alembic upgrade head` before starting.
    engine = get_engine()
    async with session_factory(engine)() as session:
        await seed_course(session, get_settings().content_path)
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    app = FastAPI(title="Embedded Labs API", version="0.5.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[get_settings().cors_origin],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health_router)
    for router in (lessons_router, students_router, progress_router, arcade_router):
        app.include_router(router, prefix=API_PREFIX)
    return app


app = create_app()
