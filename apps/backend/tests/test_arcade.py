import pytest

URL = "/api/v1/arcade/rounds"
ROUND = {"game": "bits", "score": 12, "playedAt": "2026-01-05T10:00:00Z"}


async def test_the_same_round_is_saved_once(client, student):
    other = {**ROUND, "score": 9, "playedAt": "2026-01-04T10:00:00-05:00"}
    await client.post(URL, headers=student, json={"items": [ROUND, ROUND]})
    saved = (await client.post(URL, headers=student, json={"items": [ROUND, other]})).json()
    assert saved["items"] == [{**other, "playedAt": "2026-01-04T15:00:00Z"}, ROUND]
    assert (await client.get(URL, headers=student)).json() == saved


@pytest.mark.parametrize("change", [{"game": "chess"}, {"score": -1}, {"score": 999}])
async def test_invalid_rounds(client, student, change):
    response = await client.post(URL, headers=student, json={"items": [{**ROUND, **change}]})
    assert response.status_code == 422


async def test_rounds_from_the_future_are_ignored(client, student):
    future = {**ROUND, "playedAt": "2999-01-01T00:00:00Z"}
    assert (await client.post(URL, headers=student, json={"items": [future]})).json()["items"] == []


async def test_needs_a_student(client):
    assert (await client.get(URL)).status_code == 401
