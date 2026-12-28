from pydantic import BaseModel, Field, field_validator


class ProfileInput(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    skills: list[str] = Field(default_factory=list, max_length=80)
    experience: str = Field(default="", max_length=12000)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Name must not be blank")
        return cleaned

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, values: list[str]) -> list[str]:
        cleaned = list(dict.fromkeys(v.strip() for v in values if v.strip()))
        if any(len(value) > 80 for value in cleaned):
            raise ValueError("Each skill must be 80 characters or fewer")
        return cleaned


class JobInput(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    company: str = Field(default="", max_length=160)
    description: str = Field(min_length=40, max_length=30000)

    @field_validator("title")
    @classmethod
    def clean_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title must not be blank")
        return cleaned

    @field_validator("company")
    @classmethod
    def clean_company(cls, value: str) -> str:
        return value.strip()

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 40:
            raise ValueError("Description must contain at least 40 non-space characters")
        return cleaned


class RequirementMatch(BaseModel):
    skill: str
    score: int
    status: str
    evidence: list[str]


class JobResult(BaseModel):
    id: int
    title: str
    company: str
    description: str
    overall_score: int
    matches: list[RequirementMatch]
    gaps: list[str]


class Dashboard(BaseModel):
    profile: ProfileInput | None
    jobs: list[JobResult]
