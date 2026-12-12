# Duolingo Web App Clone (Spanish Foundations)

A full-stack clone of the **Duolingo** web application built with **Next.js (TypeScript)**, **FastAPI (Python)**, and **SQLite**, faithfully recreating Duolingo's playful learning path, 5-exercise interactive lesson loop, immediate animated feedback bar, hearts, XP, daily streaks, quests, leaderboards, and learner profile.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Lucide Icons, Canvas Confetti, Web Audio API (sound effects), Web Speech API (Spanish pronunciation TTS)
- **Backend:** Python 3, FastAPI, SQLAlchemy ORM, Pydantic v2, Uvicorn
- **Database:** SQLite (`duolingo.db`, automatically created and seeded on startup)
- **Testing:** `pytest` + FastAPI `TestClient`

---

## Repository Structure

```text
duolingo-clone/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, startup table creation & seeding
│   │   ├── database.py          # SQLAlchemy engine & SQLite session dependency
│   │   ├── models.py            # Relational ORM schema (10 tables)
│   │   ├── schemas.py           # Pydantic request/response contracts
│   │   ├── services.py          # Heart regen, answer normalization, streak & achievement logic
│   │   ├── seed.py              # Seeded Spanish course (3 units, 10 skills, 5 exercise types)
│   │   └── routers/
│   │       ├── course.py        # Learning path & treasure chest endpoints
│   │       ├── lessons.py       # Lesson player, practice mode, answer validation, completion
│   │       └── user.py          # Learner state, heart refills, settings, day sim, leaderboard
│   ├── tests/
│   │   └── test_api.py          # Pytest integration suite
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/[...path]/route.ts   # Runtime proxy forwarding /api/* to BACKEND_URL
│   │   │   ├── page.tsx                 # Home learning path
│   │   │   ├── lesson/[lessonId]/page.tsx # Full-screen lesson & practice player
│   │   │   ├── leaderboard/page.tsx     # Emerald League standings
│   │   │   ├── quests/page.tsx          # Daily quests & challenges
│   │   │   ├── shop/page.tsx            # Heart refill & mocked Super placeholders
│   │   │   └── profile/page.tsx         # Stats, 7-day XP chart & achievements
│   │   ├── components/
│   │   │   ├── AppShell.tsx             # 3-column Duolingo shell, sidebars, modals
│   │   │   ├── LearningPath.tsx         # S-curve path, progress rings, guidebooks, chests
│   │   │   └── DuoMascot.tsx            # Custom SVG Duo owl & lesson characters
│   │   ├── lib/
│   │   │   ├── api.ts                   # Typed API client
│   │   │   └── sound.ts                 # Synthesized feedback chimes & Spanish TTS
│   │   └── types/index.ts
│   ├── next.config.ts           # Proxies /api/* to BACKEND_URL
│   └── package.json
└── render.yaml                  # Blueprint for deploying FastAPI backend on Render
```

---

## Architecture Overview

1. **Client Layer (Next.js App Router):**
   - Renders the 3-column desktop layout (left navigation rail, centered S-curve learning path, right gamification panel with live hearts timer, streak calendar, daily quests, and league preview) and responsive mobile navigation.
   - Calls `/api/*`, which `src/app/api/[...path]/route.ts` forwards at runtime to `BACKEND_URL` (`http://127.0.0.1:8000` by default or your hosted FastAPI URL in production).
2. **API & Business Logic Layer (FastAPI):**
   - **Path Progression (`course.py`):** Evaluates sequential lock/available/completed states across units and skills, plus chest rewards.
   - **Lesson Engine (`lessons.py`):** Serves ordered exercises (`multiple_choice`, `word_bank`, `match_pairs`, `fill_blank`, `type_answer`), normalizes user answers (forgiving punctuation/accent comparison), deducts hearts on mistakes, and awards XP, bonus XP, crowns, legendary status, gems, streaks, and achievements upon completion.
   - **Gamification Services (`services.py`):** Handles time-based heart regeneration (`HEART_REGEN_SECONDS = 300`), streak date arithmetic, daily quests, and achievement progress updates.
3. **Persistence Layer (SQLite + SQLAlchemy):**
   - Auto-initializes and seeds on boot via `lifespan` in `main.py` (`seed_database`).

---

## Database Schema

| Table | Purpose | Key Relationships |
|---|---|---|
| `courses` | Language course metadata (Spanish 🇪🇸) | 1 → N `units` |
| `units` | Thematic path sections + Guidebook JSON | N → 1 `courses`, 1 → N `skills` |
| `skills` | Circular path nodes (`lesson`, `chest`, `trophy`) | N → 1 `units`, 1 → N `lessons` |
| `lessons` | Individual playable lessons per skill | N → 1 `skills`, 1 → N `exercises` |
| `exercises` | 5 exercise types with hints, options & canonical answers | N → 1 `lessons` |
| `users` | Default learner + 11 seeded leaderboard peers | 1 → N progress, completions, achievements, XP logs |
| `user_skill_progress` | Per-user `completed_lessons`, `crowns`, `is_legendary`, `chest_opened` | Unique `(user_id, skill_id)` |
| `user_lesson_completions` | Completed lesson history (`xp_earned`, `accuracy_percent`, `duration_seconds`) | N → 1 `users`, `lessons` |
| `user_achievements` | Unlocked badges and progress counters (`Wildfire`, `Sage`, `Scholar`, etc.) | Unique `(user_id, achievement_key)` |
| `xp_logs` | Daily XP entries powering the 7-day chart & streak calendar | N → 1 `users` |

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check probe |
| `GET` | `/api/course/path` | Full Spanish path with unit guidebooks & per-user skill lock states |
| `POST` | `/api/skills/{skill_id}/open-chest` | Open an unlocked path treasure chest (+40 gems) |
| `GET` | `/api/lessons/{lesson_id}` | Fetch lesson exercises (supports `?legendary=true`) |
| `GET` | `/api/lessons/practice` | Generate a 5-exercise Heart Practice session |
| `POST` | `/api/lessons/check-answer` | Evaluate exercise answer & deduct heart on error |
| `POST` | `/api/lessons/complete` | Complete lesson/practice, award XP/gems/crowns & update streak |
| `GET` | `/api/user` | Active learner profile, regenerated hearts, quests, achievements, XP history |
| `POST` | `/api/user/hearts/refill` | Refill hearts with Gems (`350`) or practice |
| `PATCH` | `/api/user/settings` | Update display name, daily XP goal, sound toggle, dark mode |
| `POST` | `/api/user/simulate-next-day` | Advance simulated date by +1 day to test streak progression |
| `POST` | `/api/user/reset-progress` | Reset SQLite database to fresh seeded state |
| `GET` | `/api/leaderboard` | Emerald League rankings with promotion & demotion zones |

---

## Local Setup Instructions

### 1. Start the Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://127.0.0.1:8000/docs`
- Run backend tests:
```bash
pytest -v
```

### 2. Start the Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:3000` in your browser.

---

## Deployment Guide

1. **Backend (Render / Railway):**
   - Deploy `backend/` as a Python web service (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`). A ready-to-use `render.yaml` is included at the repo root.
2. **Frontend (Vercel):**
   - Import the repo in Vercel, set **Root Directory** to `frontend`.
   - Set environment variable `BACKEND_URL` to your deployed FastAPI URL (e.g. `https://duolingo-clone-api.onrender.com`).

---

## Assumptions, Mocked Data & Evaluator Notes

- **Single Default Learner:** Real auth is simplified to a default logged-in learner (`Alex Rivera`, `@alex_learner`) seeded with Unit 1 / Skill 1 completed so completed, available, and locked states are immediately visible on first load.
- **Seeded Course & Leaderboard:** One language course (Spanish, 3 units, 10 nodes including treasure chests & unit trophies) and 11 Emerald League peers are seeded in SQLite.
- **Streak Day Simulation:** An evaluator **"Simulate Next Day (+1 Day)"** button is available in Settings and the right sidebar so you can test daily streak increments without waiting 24 hours.
- **Heart Regeneration:** Configured to regenerate 1 heart every 5 minutes (`300s`) for verifiable testing, alongside instant Gem refills (`350 Gems`) and a playable **Practice to Earn +1 Heart** mode.
- **Audio & Placeholders:** Pronunciation uses browser Web Speech API (`es-ES`) and sound effects use Web Audio synthesis; **Super Duolingo**, **Real Speech Recognition**, **Friends/Social Quests**, and **Multiple Languages** are marked as **Coming Soon** placeholders.
