"""Jobs router — search, save, score."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.deps import get_supabase, get_qdrant, get_current_user
from app.services.job_hunter import JobHunterService
from app.services.fit_scorer import FitScorerService

router = APIRouter()


class JobSearchRequest(BaseModel):
    query: str
    location: Optional[str] = None
    count: Optional[int] = 10


class SaveJobRequest(BaseModel):
    title: str
    company: str
    location: Optional[str] = None
    salary_range: Optional[str] = None
    deadline: Optional[str] = None
    description: Optional[str] = None
    url: Optional[str] = None
    source: Optional[str] = "manual"
    fit_score: Optional[float] = None
    fit_breakdown: Optional[dict] = None
    fit_reasoning: Optional[str] = None


class UpdateJobRequest(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None


class FitScoreRequest(BaseModel):
    description: str


@router.post("/search")
async def search_jobs(req: JobSearchRequest, user: dict = Depends(get_current_user)):
    """Search jobs via agent with live web search + CV-based fit scoring."""
    service = JobHunterService(get_supabase(), get_qdrant())
    results = await service.search(user["id"], req.query, req.location, req.count)
    return {"jobs": results}


@router.get("/saved")
async def get_saved_jobs(
    status: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    """Get user's saved jobs, optionally filtered by status."""
    sb = get_supabase()
    query = sb.table("jobs").select("*").eq("user_id", user["id"]).order("created_at", desc=True)
    if status:
        query = query.eq("status", status)
    result = query.execute()
    return {"jobs": result.data}


@router.post("/save")
async def save_job(req: SaveJobRequest, user: dict = Depends(get_current_user)):
    """Save a job to tracker."""
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    data["user_id"] = user["id"]
    result = sb.table("jobs").insert(data).execute()
    # Log activity
    sb.table("activity_log").insert({
        "user_id": user["id"],
        "action": "job_saved",
        "metadata": {"job_title": req.title, "company": req.company},
    }).execute()
    return {"job": result.data[0]}


@router.put("/{job_id}")
async def update_job(job_id: str, req: UpdateJobRequest, user: dict = Depends(get_current_user)):
    """Update a saved job (status, notes)."""
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    result = sb.table("jobs").update(data).eq("id", job_id).eq("user_id", user["id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Job not found")
    # Log status change
    if req.status:
        sb.table("activity_log").insert({
            "user_id": user["id"],
            "action": f"job_{req.status}",
            "metadata": {"job_id": job_id},
        }).execute()
    return {"job": result.data[0]}


@router.delete("/{job_id}")
async def delete_job(job_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    sb.table("jobs").delete().eq("id", job_id).eq("user_id", user["id"]).execute()
    return {"status": "deleted"}


@router.post("/{job_id}/fit-score")
async def compute_fit_score(
    job_id: str,
    req: FitScoreRequest,
    user: dict = Depends(get_current_user),
):
    """Compute fit score for a job against user's CV."""
    scorer = FitScorerService(get_supabase(), get_qdrant())
    score = await scorer.compute(user["id"], req.description)
    # Update saved job with score
    sb = get_supabase()
    sb.table("jobs").update({
        "fit_score": score["overall_score"],
        "fit_breakdown": score,
        "fit_reasoning": score["reasoning"],
    }).eq("id", job_id).eq("user_id", user["id"]).execute()
    return score
