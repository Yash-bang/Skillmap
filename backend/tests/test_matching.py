from app.matching import extract_skills, score_job


def test_extracts_known_skills_without_substring_false_positives():
    assert extract_skills("React and Python; experienced with typescript") == ["python", "typescript", "react"]
    assert "sql" not in extract_skills("a sequel to the story")


def test_scores_direct_evidence_and_reports_gaps():
    result = score_job(
        {"skills": ["Python", "SQL"], "experience": "Built an API with Python."},
        {"id": 2, "title": "Data intern", "company": "Acme", "description": "We need Python, SQL, and Docker experience. You will communicate findings to the team."},
    )
    scores = {item["skill"]: item for item in result["matches"]}
    assert scores["python"]["status"] == "matched"
    assert scores["python"]["evidence"]
    assert "docker" in result["gaps"]
    assert 0 <= result["overall_score"] <= 100
