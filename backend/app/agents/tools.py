"""Shared tool functions used by agents — SerpAPI search, Qdrant retrieval."""
from serpapi import GoogleSearch
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from app.config import get_settings
from app.utils.embeddings import get_embedding

settings = get_settings()


async def search_jobs_web(query: str, location: str | None = None, num: int = 10) -> list[dict]:
    """Search Google Jobs via SerpAPI. Returns structured job listings."""
    try:
        params = {
            "engine": "google_jobs",
            "q": query,
            "num": num,
            "api_key": settings.SERPAPI_KEY,
        }
        if location:
            params["location"] = location

        search = GoogleSearch(params)
        results = search.get_dict()

        jobs = []
        for job in results.get("jobs_results", [])[:num]:
            extensions = job.get("detected_extensions", {})
            jobs.append({
                "title": job.get("title", "Unknown Role"),
                "company": job.get("company_name", "Unknown Company"),
                "location": job.get("location", "Not specified"),
                "description": job.get("description", "")[:1000],
                "salary_range": extensions.get("salary", None),
                "posted": extensions.get("posted_at", ""),
                "schedule": extensions.get("schedule_type", ""),
                "url": job.get("apply_options", [{}])[0].get("link", "") if job.get("apply_options") else "",
                "source": "serpapi",
            })
        return jobs
    except Exception as e:
        print(f"SerpAPI search failed: {e}")
        return _get_fallback_jobs(query)


def _get_fallback_jobs(query: str) -> list[dict]:
    """Fallback mock data if SerpAPI fails (rate limits, etc.)."""
    return [
        {
            "title": "Machine Learning Engineer",
            "company": "TechCorp Bangladesh",
            "location": "Dhaka, Bangladesh",
            "description": "We are looking for an ML Engineer with experience in Python, TensorFlow, and deep learning. Responsibilities include building and deploying ML models, data pipeline development, and collaborating with cross-functional teams.",
            "salary_range": "BDT 80,000 - 120,000/month",
            "posted": "3 days ago",
            "schedule": "Full-time",
            "url": "https://example.com/job/ml-engineer",
            "source": "fallback",
        },
        {
            "title": "Data Science Intern",
            "company": "DataDriven Ltd",
            "location": "Dhaka, Bangladesh",
            "description": "Internship opportunity for data science enthusiasts. Requirements: Python, pandas, scikit-learn, SQL. You'll work on real projects analyzing customer data and building predictive models.",
            "salary_range": "BDT 15,000 - 25,000/month",
            "posted": "1 day ago",
            "schedule": "Internship",
            "url": "https://example.com/job/ds-intern",
            "source": "fallback",
        },
        {
            "title": "Software Engineer - Backend",
            "company": "Pathao",
            "location": "Dhaka, Bangladesh",
            "description": "Join our engineering team to build scalable backend systems. Required: Python/Go, PostgreSQL, Redis, Docker, Kubernetes. Experience with microservices architecture preferred.",
            "salary_range": "BDT 60,000 - 100,000/month",
            "posted": "5 days ago",
            "schedule": "Full-time",
            "url": "https://example.com/job/swe-backend",
            "source": "fallback",
        },
        {
            "title": "Frontend Developer (React)",
            "company": "bKash",
            "location": "Dhaka, Bangladesh",
            "description": "Looking for a React developer to build fintech UI components. Skills needed: React, TypeScript, Next.js, REST APIs, responsive design. Mobile-first development experience is a plus.",
            "salary_range": "BDT 50,000 - 80,000/month",
            "posted": "2 days ago",
            "schedule": "Full-time",
            "url": "https://example.com/job/frontend-react",
            "source": "fallback",
        },
        {
            "title": "AI Research Assistant",
            "company": "BUET AI Lab",
            "location": "Dhaka, Bangladesh",
            "description": "Research position focused on NLP and computer vision. Requires: PyTorch, research paper writing, strong mathematical foundations. Publishing experience is a bonus.",
            "salary_range": "BDT 30,000 - 50,000/month",
            "posted": "1 week ago",
            "schedule": "Part-time",
            "url": "https://example.com/job/ai-research",
            "source": "fallback",
        },
    ]


async def retrieve_cv_context(qdrant: QdrantClient, user_id: str, query: str, top_k: int = 5) -> list[str]:
    """Retrieve relevant CV chunks from Qdrant for a user."""
    query_embedding = await get_embedding(query)
    results = qdrant.search(
        collection_name=settings.QDRANT_COLLECTION,
        query_vector=query_embedding,
        query_filter=Filter(
            must=[FieldCondition(key="user_id", match=MatchValue(value=user_id))]
        ),
        limit=top_k,
        score_threshold=0.2,
    )
    return [hit.payload["content"] for hit in results if hit.payload]
