import pytest

URL = "/api/v1/progress"
STEP = {"lessonSlug": "bitwise-basics", "stepId": "step-and"}


async def test_repeating_keeps_the_date_and_the_best_attempts(client, student):
    first = (await client.put(URL, headers=student, json={**STEP, "attempts": 3})).json()["items"]
    better = (await client.put(URL, headers=student, json=STEP)).json()["items"]
    worse = (await client.put(URL, headers=student, json={**STEP, "attempts": 5})).json()["items"]
    assert first[0]["attempts"] == 3
    assert better == worse == [{**first[0], "attempts": 1}]


async def test_students_do_not_see_each_other(client, student):
    await client.put(URL, headers=student, json=STEP)
    other = (await client.post("/api/v1/students", json={})).json()["id"]
    assert (await client.get(URL, headers={"X-Guest-Id": other})).json() == {"items": []}


@pytest.mark.parametrize("change", [{"stepId": "nope"}, {"lessonSlug": "nope"}])
async def test_unknown_steps(client, student, change):
    assert (await client.put(URL, headers=student, json={**STEP, **change})).status_code == 404


async def test_import_merges_skips_unknown_and_never_dates_the_future(client, student):
    await client.put(URL, headers=student, json={**STEP, "attempts": 2})
    old = "2026-01-05T10:00:00Z"
    items = [
        {**STEP, "completedAt": old},
        {**STEP, "stepId": "step-or", "completedAt": old},
        {**STEP, "stepId": "step-or", "completedAt": old},
        {**STEP, "stepId": "step-xor", "completedAt": "2999-01-01T00:00:00Z"},
        {**STEP, "stepId": "gone", "completedAt": old},
    ]
    response = await client.post(f"{URL}/import", headers=student, json={"items": items})
    saved = {item["stepId"]: item for item in response.json()["items"]}
    assert saved.keys() == {"step-and", "step-or", "step-xor"}
    assert saved["step-and"]["attempts"] == 2
    assert saved["step-or"]["completedAt"] == old
    assert saved["step-xor"]["completedAt"] < "2999"
