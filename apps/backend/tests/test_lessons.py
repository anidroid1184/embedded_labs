import shutil

import pytest

from src.lessons.seed import seed_course
from tests.conftest import CONTENT


async def test_health_and_ready(client):
    assert (await client.get("/health")).json() == {"status": "ok"}
    assert (await client.get("/ready")).json() == {"status": "ready"}


async def test_course_lists_units_and_lessons_in_order(client):
    units = (await client.get("/api/v1/course", params={"locale": "es"})).json()
    assert [unit["slug"] for unit in units][:3] == [
        "bits-and-numbers",
        "bitwise-operations",
        "changing-bits",
    ]
    assert units[0]["title"] == "Bits y números"
    assert units[1]["lessons"][0]["slug"] == "bitwise-basics"
    assert units[1]["lessons"][0]["stepIds"][0] == "step-and"
    assert "step-check" in units[1]["lessons"][0]["gradedIds"]
    assert "step-and" not in units[1]["lessons"][0]["gradedIds"]
    assert units[0]["boss"]
    assert units[0]["stage"] == "Bases digitales"
    assert units[0]["links"][0]["url"].startswith("https://")
    assert isinstance(units[0]["links"][0]["note"], str)


@pytest.mark.parametrize(
    ("locale", "title"), [("es", "Fundamentos bitwise"), ("en", "Bitwise Basics"), ("fr", "Bitwise Basics")]
)
async def test_lesson_language(client, locale, title):
    lesson = (await client.get("/api/v1/lessons/bitwise-basics", params={"locale": locale})).json()
    assert lesson["title"] == title


async def test_lesson_steps_carry_their_own_data_localized(client):
    lesson = (await client.get("/api/v1/lessons/bits-and-bytes", params={"locale": "es"})).json()
    steps = {step["id"]: step for step in lesson["steps"]}
    assert steps["write-five"]["challenge"]["target"] == 5
    assert steps["write-five"]["challenge"]["hint"].startswith("5 = 4 + 1")
    assert steps["bit-weights"]["table"]["rows"][0][0] == "Peso"
    assert "quiz" not in steps["write-five"]


async def test_unknown_lesson(client):
    assert (await client.get("/api/v1/lessons/nope")).status_code == 404


async def test_seeding_again_keeps_progress_of_removed_lessons(client, student, db, tmp_path):
    step = {"lessonSlug": "bits-and-bytes", "stepId": "write-five"}
    await client.put("/api/v1/progress", headers=student, json=step)

    copy = shutil.copytree(CONTENT, tmp_path / "content")
    (copy / "units/01-bits-and-numbers/01-bits-and-bytes.json").unlink()
    await seed_course(db, copy)

    units = (await client.get("/api/v1/course")).json()
    assert "bits-and-bytes" not in [lesson["slug"] for lesson in units[0]["lessons"]]
    assert len((await client.get("/api/v1/progress", headers=student)).json()["items"]) == 1


async def test_seeding_an_empty_folder_fails(db, tmp_path):
    with pytest.raises(FileNotFoundError):
        await seed_course(db, tmp_path)
