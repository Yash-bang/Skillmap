import json
import os
import sqlite3
from pathlib import Path


DB_PATH = Path(os.getenv("SKILLMAP_DATABASE_PATH", "./skillmap.db"))


def connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize() -> None:
    with connect() as db:
        db.execute("CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL, skills TEXT NOT NULL, experience TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, company TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)")


def read_profile() -> dict | None:
    with connect() as db:
        row = db.execute("SELECT name, skills, experience FROM profile WHERE id = 1").fetchone()
    return {"name": row["name"], "skills": json.loads(row["skills"]), "experience": row["experience"]} if row else None


def save_profile(profile: dict) -> dict:
    with connect() as db:
        db.execute("INSERT INTO profile (id, name, skills, experience) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, skills = excluded.skills, experience = excluded.experience", (profile["name"], json.dumps(profile["skills"]), profile["experience"]))
    return profile


def read_jobs() -> list[dict]:
    with connect() as db:
        rows = db.execute("SELECT id, title, company, description FROM jobs ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


def save_job(job: dict) -> dict:
    with connect() as db:
        cursor = db.execute("INSERT INTO jobs (title, company, description) VALUES (?, ?, ?)", (job["title"], job["company"], job["description"]))
        return {"id": cursor.lastrowid, **job}


def delete_job(job_id: int) -> bool:
    with connect() as db:
        cursor = db.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    return cursor.rowcount > 0
