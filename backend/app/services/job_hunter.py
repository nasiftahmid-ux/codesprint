"""Job Hunter Service — search + score agent."""
import json
from anthropic import AsyncAnthropic
from qdrant_client import QdrantClient
from app.config import get_settings
from app.agents.tools import search_jobs_web, retrieve_cv_context
from app.agents.prompts import JOB_SEARCH_PARSE_PROMPT
from app.services.fit_scorer import FitScorerService

settings = get_settings()


class JobHunterService:
    def __init__(self, supabase, qdrant: QdrantClient):
        self.sb = supabase
        self.qdrant = qdrant
        self.llm = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.scorer = FitScorerService(supabase, qdrant)

    async def search(self, user_id: str, query: str, location: str | None, count: int) -> list[dict]:
        """Full agent flow: parse query → web search → score each job → rank."""

        # 1. Parse natural language query into structured params
        search_params = await self._parse_query(query, location)

        # 2. Search jobs via SerpAPI
        search_query = search_params.get("search_terms", query)
        search_location = search_params.get("location") or location
        raw_jobs = await search_jobs_web(search_query, search_location, count)

        if not raw_jobs:
            return []

        # 3. Score each job against user's CV
        scored_jobs = []
        for job in raw_jobs:
            try:
                score = await self.scorer.compute(user_id, job.get("description", ""))
                job["fit_score"] = score["overall_score"]
                job["fit_breakdown"] = {
                    "skills_match": score.get("skills_match", 0),
                    "experience_match": score.get("experience_match", 0),
                    "education_match": score.get("education_match", 0),
                    "project_match": score.get("project_match", 0),
                }
                job["fit_reasoning"] = score.get("reasoning", "")
                job["matched_skills"] = score.get("matched_skills", [])
                job["missing_skills"] = score.get("missing_skills", [])
            except Exception as e:
                print(f"Scoring failed for {job.get('title')}: {e}")
                job["fit_score"] = 0.5
                job["fit_breakdown"] = {}
                job["fit_reasoning"] = "Score unavailable"
                job["matched_skills"] = []
                job["missing_skills"] = []

            scored_jobs.append(job)

        # 4. Sort by fit score descending
        scored_jobs.sort(key=lambda x: x.get("fit_score", 0), reverse=True)

        return scored_jobs

    async def _parse_query(self, query: str, location: str | None) -> dict:
        """Parse natural language job search query into structured params."""
        try:
            prompt = JOB_SEARCH_PARSE_PROMPT.format(query=query)
            response = await self.llm.messages.create(
                model=settings.LLM_MODEL,
                max_tokens=200,
                messages=[{"role": "user", "content": prompt}],
            )
            text = response.content[0].text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1]
                if text.endswith("```"):
                    text = text[:-3]
                text = text.strip()
            params = json.loads(text)
            if location and not params.get("location"):
                params["location"] = location
            return params
        except Exception:
            return {"search_terms": query, "location": location}
