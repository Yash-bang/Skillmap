from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from . import database
from .matching import score_job
from .schemas import Dashboard, JobInput, JobResult, ProfileInput


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.initialize()
    yield


app = FastAPI(title="SkillMap API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_methods=["*"], allow_headers=["*"])


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/dashboard", response_model=Dashboard)
def dashboard() -> dict:
    profile = database.read_profile()
    jobs = [score_job(profile or {"skills": [], "experience": ""}, job) for job in database.read_jobs()]
    return {"profile": profile, "jobs": jobs}


@app.put("/api/profile", response_model=ProfileInput)
def put_profile(profile: ProfileInput) -> dict:
    return database.save_profile(profile.model_dump())


@app.post("/api/jobs", response_model=JobResult, status_code=201)
def post_job(job: JobInput) -> dict:
    profile = database.read_profile()
    created = database.save_job(job.model_dump())
    return score_job(profile or {"skills": [], "experience": ""}, created)


@app.delete("/api/jobs/{job_id}", status_code=204)
def remove_job(job_id: int) -> None:
    if not database.delete_job(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
