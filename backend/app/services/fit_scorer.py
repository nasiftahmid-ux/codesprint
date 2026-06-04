"""Fit Scorer Service — programmatic fit score computation."""
import json
from anthropic import AsyncAnthropic
from qdrant_client import QdrantClient
from app.config import get_settings
from app.agents.tools import retrieve_cv_context
from app.agents.prompts import FIT_SCORE_PROMPT

settings = get_settings()


class FitScorerService:
    def __init__(self, supabase, qdrant: QdrantClient):
        self.sb = supabase
        self.qdrant = qdrant
        self.llm = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    async def compute(self, user_id: str, job_description: str) -> dict:
        """Compute programmatic fit score for a job against user's CV."""
        # 1. Retrieve CV context
        cv_chunks = await retrieve_cv_context(
            self.qdrant, user_id, job_description, top_k=5
        )
        cv_context = "\n---\n".join(cv_chunks) if cv_chunks else "No CV data available."

        # 2. LLM-assisted scoring
        prompt = FIT_SCORE_PROMPT.format(
            job_description=job_description[:3000],
            cv_context=cv_context,
        )

        response = await self.llm.messages.create(
            model=settings.LLM_MODEL,
            max_tokens=1000,
            messages=[{"role": "user", "content": prompt}],
        )

        text = response.content[0].text.strip()
        # Clean markdown wrapping
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

        try:
            score_data = json.loads(text)
        except json.JSONDecodeError:
            # Fallback score
            score_data = {
                "skills_match": 0.5,
                "experience_match": 0.5,
                "education_match": 0.5,
                "project_match": 0.5,
                "matched_skills": [],
                "missing_skills": [],
                "reasoning": "Unable to parse detailed score. Estimated moderate match.",
            }

        # 3. Enforce weighted formula: 0.4*skills + 0.3*exp + 0.2*edu + 0.1*proj
        score_data["overall_score"] = round(
            0.40 * float(score_data.get("skills_match", 0.5))
            + 0.30 * float(score_data.get("experience_match", 0.5))
            + 0.20 * float(score_data.get("education_match", 0.5))
            + 0.10 * float(score_data.get("project_match", 0.5)),
            2,
        )

        return score_data
