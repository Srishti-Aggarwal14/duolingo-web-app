"""Backend API integration tests for Duolingo Clone."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_duolingo.db"
    engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health_and_course_path(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    path_res = client.get("/api/course/path")
    assert path_res.status_code == 200
    data = path_res.json()
    assert data["title"] == "Spanish"
    assert len(data["units"]) == 3
    # First skill is completed, second skill is available, rest locked
    unit1_skills = data["units"][0]["skills"]
    assert unit1_skills[0]["status"] == "completed"
    assert unit1_skills[1]["status"] == "available"
    assert unit1_skills[2]["status"] == "locked"


def test_lesson_loop_all_exercise_types_and_hearts(client: TestClient):
    path_data = client.get("/api/course/path").json()
    greetings_skill = path_data["units"][0]["skills"][1]
    lesson_id = greetings_skill["next_lesson_id"]

    lesson_res = client.get(f"/api/lessons/{lesson_id}")
    assert lesson_res.status_code == 200
    exercises = lesson_res.json()["exercises"]
    assert len(exercises) == 5

    # 1. Multiple choice wrong answer deducts 1 heart
    mc_ex = exercises[0]
    wrong_res = client.post(
        "/api/lessons/check-answer",
        json={"exercise_id": mc_ex["id"], "answer": "a", "is_practice": False},
    )
    assert wrong_res.status_code == 200
    assert wrong_res.json()["is_correct"] is False
    assert wrong_res.json()["hearts_remaining"] == 4

    # 2. Word bank correct answer
    wb_ex = exercises[1]
    ok_wb = client.post(
        "/api/lessons/check-answer",
        json={"exercise_id": wb_ex["id"], "answer": ["Hello", "how", "are", "you"], "is_practice": False},
    )
    assert ok_wb.json()["is_correct"] is True

    # 3. Fill blank correct answer
    fb_ex = exercises[2]
    ok_fb = client.post(
        "/api/lessons/check-answer",
        json={"exercise_id": fb_ex["id"], "answer": "gracias", "is_practice": False},
    )
    assert ok_fb.json()["is_correct"] is True

    # 4. Match pairs correct answer
    mp_ex = exercises[3]
    ok_mp = client.post(
        "/api/lessons/check-answer",
        json={
            "exercise_id": mp_ex["id"],
            "answer": {
                "Hola": "Hello",
                "Adiós": "Goodbye",
                "Por favor": "Please",
                "Gracias": "Thank you",
            },
            "is_practice": False,
        },
    )
    assert ok_mp.json()["is_correct"] is True

    # 5. Type answer forgiving accent check
    ta_ex = exercises[4]
    ok_ta = client.post(
        "/api/lessons/check-answer",
        json={"exercise_id": ta_ex["id"], "answer": "Buenas noches, adios!", "is_practice": False},
    )
    assert ok_ta.json()["is_correct"] is True

    # Complete lesson -> awards XP, extends streak (since last_active_date was yesterday)
    comp_res = client.post(
        "/api/lessons/complete",
        json={"lesson_id": lesson_id, "correct_count": 4, "total_count": 5, "duration_seconds": 40},
    )
    assert comp_res.status_code == 200
    comp = comp_res.json()
    assert comp["xp_earned"] == 15
    assert comp["bonus_xp"] == 2
    assert comp["streak_count"] == 6
    assert comp["streak_extended"] is True


def test_refill_hearts_and_simulate_next_day(client: TestClient):
    # Lose a heart first
    lesson = client.get("/api/lessons/1").json()
    ex_id = lesson["exercises"][0]["id"]
    client.post("/api/lessons/check-answer", json={"exercise_id": ex_id, "answer": "wrong"})
    user_before = client.get("/api/user").json()
    assert user_before["hearts"] == 4

    # Refill with gems
    refill = client.post("/api/user/hearts/refill", json={"method": "gems"})
    assert refill.status_code == 200
    assert refill.json()["hearts"] == 5
    assert refill.json()["gems"] == 520 - 350

    # Simulate next day
    sim = client.post("/api/user/simulate-next-day")
    assert sim.status_code == 200
    assert sim.json()["simulated_date"] == "2026-12-13"
    assert sim.json()["daily_xp"] == 0


def test_leaderboard_and_practice(client: TestClient):
    lb = client.get("/api/leaderboard")
    assert lb.status_code == 200
    entries = lb.json()
    assert len(entries) == 12
    assert any(e["is_current_user"] for e in entries)

    practice = client.get("/api/lessons/practice")
    assert practice.status_code == 200
    assert practice.json()["is_practice"] is True
    assert len(practice.json()["exercises"]) == 5
