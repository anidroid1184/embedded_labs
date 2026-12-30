import sqlite3
from pathlib import Path
from uuid import uuid4

import pytest

from alembic import command
from alembic.config import Config
from src.config import get_settings

INI = str(Path(__file__).resolve().parents[1] / "alembic.ini")


@pytest.fixture
def database(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite+aiosqlite:///{path}")
    get_settings.cache_clear()
    yield path
    get_settings.cache_clear()


def test_migrations_match_the_models(database):
    command.upgrade(Config(INI), "head")
    command.check(Config(INI))


def test_v02_guests_become_students_and_keep_their_progress(database):
    command.upgrade(Config(INI), "0001")
    guest, idle, lesson = uuid4().hex, uuid4().hex, uuid4().hex
    with sqlite3.connect(database) as db:
        db.execute(
            "INSERT INTO lessons (id, slug, title, status, summary) VALUES (?, 'a', '{}', 'published', '{}')",
            [lesson],
        )
        db.executemany(
            "INSERT INTO progress (guest_id, lesson_id, step_id, completed) VALUES (?, ?, ?, ?)",
            [(guest, lesson, "one", 1), (guest, lesson, "two", 0), (idle, lesson, "one", 0)],
        )
    command.upgrade(Config(INI), "head")
    with sqlite3.connect(database) as db:
        assert {row[0] for row in db.execute("SELECT id FROM students")} == {guest, idle}
        assert db.execute("SELECT student_id, step_id, attempts FROM step_progress").fetchall() == [
            (guest, "one", 1)
        ]
