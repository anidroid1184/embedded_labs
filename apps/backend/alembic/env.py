import asyncio

from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel import SQLModel

from alembic import context
from src.arcade import models as _arcade  # noqa: F401
from src.config import get_settings

# Importing the models registers their tables in SQLModel.metadata
from src.lessons import models as _lessons  # noqa: F401
from src.progress import models as _progress  # noqa: F401
from src.students import models as _students  # noqa: F401


def run_migrations(connection=None) -> None:
    options = {"connection": connection} if connection else {"url": get_settings().sqlalchemy_url}
    context.configure(
        target_metadata=SQLModel.metadata, literal_binds=context.is_offline_mode(), **options
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_online() -> None:
    engine = create_async_engine(get_settings().sqlalchemy_url)
    async with engine.begin() as connection:
        await connection.run_sync(run_migrations)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations()
else:
    asyncio.run(run_online())
