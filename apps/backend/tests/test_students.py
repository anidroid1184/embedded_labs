from uuid import uuid4

import pytest

ME = "/api/v1/students/me"


async def test_create_read_and_update(client, student):
    assert (await client.get(ME, headers=student)).json()["displayName"] == "Ada"
    profile = {"displayName": "  Grace ", "avatar": "cyan", "locale": "es"}
    saved = (await client.put(ME, headers=student, json=profile)).json()
    assert (saved["displayName"], saved["avatar"], saved["locale"]) == ("Grace", "cyan", "es")
    assert (await client.get(ME, headers=student)).json() == saved


@pytest.mark.parametrize("headers", [{}, {"X-Guest-Id": "nope"}, {"X-Guest-Id": str(uuid4())}])
async def test_requests_without_a_known_student_are_refused(client, headers):
    assert (await client.get(ME, headers=headers)).status_code == 401
    assert (await client.get("/api/v1/progress", headers=headers)).status_code == 401


@pytest.mark.parametrize("profile", [{"displayName": "x" * 41}, {"avatar": "plaid"}, {"locale": "fr"}])
async def test_invalid_profiles(client, student, profile):
    assert (await client.put(ME, headers=student, json=profile)).status_code == 422


async def test_delete_removes_profile_and_progress(client, student, db):
    from sqlmodel import select

    from src.progress.models import StepProgress

    step = {"lessonSlug": "bitwise-basics", "stepId": "step-and"}
    await client.put("/api/v1/progress", headers=student, json=step)
    assert (await client.delete(ME, headers=student)).status_code == 204
    assert (await client.get(ME, headers=student)).status_code == 401
    assert (await db.exec(select(StepProgress))).all() == []
