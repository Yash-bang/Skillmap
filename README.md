# SkillMap

SkillMap is a local-first career exploration tool. Add the skills and project evidence you already have, paste a role description, and get a transparent comparison that points to what is supported by your experience and what you could build next.

## What it does

- Keeps one editable student profile with skills, projects, and experience.
- Extracts requirements from a visible, maintained skill vocabulary.
- Compares role requirements to profile text with TF-IDF similarity and skill aliases.
- Shows a per-skill score and the profile sentence used as evidence.
- Saves profiles and roles in SQLite on your machine.
- Includes a sample workspace so you can explore the full flow without writing a profile first.

Scores are relative to the profile and description provided. Treat them as a learning guide, not a hiring prediction. The vocabulary is intentionally small; unknown requirements are not included. Add terms and aliases in `backend/app/matching.py` as you expand supported skills. Matching runs locally and does not send profile or role text to an external model.

## Run with Docker

Requirements: Docker Desktop or Docker Engine with the Compose plugin.

From the project directory:

```bash
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173). The API docs are at [http://localhost:8000/docs](http://localhost:8000/docs). Compose waits for the API health check before starting the web service. SQLite is stored in the named `skillmap-data` volume and survives container restarts.

To stop the app, press `Ctrl+C`, then run `docker compose down`. To remove the saved database as well, run `docker compose down -v`.

## Run without Docker

Requirements: Python 3.11–3.13 and Node.js 20 or newer.

Terminal 1:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). By default the API uses `backend/skillmap.db`; set `SKILLMAP_DATABASE_PATH` to choose another file.

## Project layout

```text
frontend/             React + TypeScript interface
backend/app/          FastAPI API, SQLite repository, matching pipeline
backend/tests/        API and matching tests
compose.yaml          Local two-service Docker setup
```

## API routes

- `GET /api/health` — service readiness
- `GET /api/dashboard` — profile and saved role comparisons
- `PUT /api/profile` — save the profile
- `POST /api/jobs` — add and compare a role
- `DELETE /api/jobs/{id}` — remove a saved role

The matching service extracts known skills, computes TF-IDF similarity, and returns the source sentences used as evidence. The UI displays those results and does not calculate or invent match scores.
