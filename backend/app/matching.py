import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


SKILLS = {
    "python": ["python"],
    "typescript": ["typescript", "ts"],
    "javascript": ["javascript", "js"],
    "react": ["react", "react.js", "reactjs"],
    "next.js": ["next.js", "nextjs"],
    "fastapi": ["fastapi"],
    "django": ["django"],
    "node.js": ["node.js", "nodejs"],
    "sql": ["sql", "postgresql", "mysql", "sqlite"],
    "machine learning": ["machine learning", "ml", "scikit-learn", "sklearn"],
    "deep learning": ["deep learning", "pytorch", "tensorflow"],
    "natural language processing": ["natural language processing", "nlp"],
    "data analysis": ["data analysis", "pandas", "numpy", "data analytics"],
    "docker": ["docker", "containers"],
    "aws": ["aws", "amazon web services"],
    "git": ["git", "github", "version control"],
    "rest apis": ["rest api", "restful", "api development"],
    "testing": ["testing", "pytest", "unit tests", "jest"],
    "communication": ["communication", "presenting", "stakeholder"],
    "leadership": ["leadership", "mentoring", "team lead"],
}


def _contains(text: str, term: str) -> bool:
    return re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.IGNORECASE) is not None


def extract_skills(text: str) -> list[str]:
    return [skill for skill, aliases in SKILLS.items() if any(_contains(text, alias) for alias in aliases)]


def _sentences(text: str) -> list[str]:
    return [part.strip() for part in re.split(r"(?<=[.!?])\s+|\n+", text) if part.strip()]


def _similarity(left: str, right: str) -> float:
    if not left.strip() or not right.strip():
        return 0.0
    try:
        matrix = TfidfVectorizer(ngram_range=(1, 2), stop_words="english").fit_transform([left, right])
        return float(cosine_similarity(matrix[0:1], matrix[1:2])[0, 0])
    except ValueError:
        return 0.0


def score_job(profile: dict, job: dict) -> dict:
    profile_text = " ".join([*profile.get("skills", []), profile.get("experience", "")])
    requirements = extract_skills(job["description"])
    profile_skills = set(extract_skills(profile_text))
    matches = []
    for skill in requirements:
        related_sentences = [sentence for sentence in _sentences(profile_text) if _similarity(skill, sentence) > 0.03]
        direct = skill in profile_skills
        semantic_score = max((_similarity(skill, sentence) for sentence in _sentences(profile_text)), default=0.0)
        score = 100 if direct else min(75, round(semantic_score * 180))
        evidence = related_sentences[:2]
        matches.append({"skill": skill, "score": score, "status": "matched" if score >= 55 else "developing" if score else "gap", "evidence": evidence})
    score = round(sum(item["score"] for item in matches) / len(matches)) if matches else 0
    gaps = [item["skill"] for item in matches if item["status"] == "gap"]
    return {**job, "overall_score": score, "matches": matches, "gaps": gaps}
