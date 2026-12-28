from fastapi.testclient import TestClient
from app import database
from app.main import app


def test_profile_jobs_and_validation(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DB_PATH", tmp_path / "test.db")
    with TestClient(app) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        invalid = client.put("/api/profile", json={"name": "", "skills": [], "experience": ""})
        assert invalid.status_code == 422
        blank_title = client.post("/api/jobs", json={"title": "   ", "company": "", "description": "This description is long enough to pass initial length checks."})
        assert blank_title.status_code == 422
        saved = client.put("/api/profile", json={"name": "Mira", "skills": ["Python", "SQL"], "experience": "Built class projects with Python and SQL."})
        assert saved.status_code == 200
        created = client.post("/api/jobs", json={"title": "Backend intern", "company": "Example", "description": "Python and SQL skills required. Build APIs and write tests for the engineering team."})
        assert created.status_code == 201
        assert created.json()["matches"]
        assert client.get("/api/dashboard").json()["profile"]["name"] == "Mira"
        assert client.delete(f"/api/jobs/{created.json()['id']}").status_code == 204
        assert client.delete("/api/jobs/987").status_code == 404
