"""Tracker router — todos, goals, calendar events, progress stats."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.deps import get_supabase, get_current_user

router = APIRouter()


# ---- Models ----
class TodoCreate(BaseModel):
    text: str
    due_date: Optional[str] = None
    priority: Optional[str] = "medium"
    linked_job_id: Optional[str] = None


class TodoUpdate(BaseModel):
    text: Optional[str] = None
    completed: Optional[bool] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None


class GoalCreate(BaseModel):
    title: str
    target_value: Optional[int] = 1
    deadline: Optional[str] = None
    category: Optional[str] = "other"


class GoalUpdate(BaseModel):
    current_value: Optional[int] = None
    title: Optional[str] = None


class EventCreate(BaseModel):
    title: str
    event_date: str
    event_type: Optional[str] = "other"
    description: Optional[str] = None
    linked_job_id: Optional[str] = None
    color: Optional[str] = None


class EventUpdate(BaseModel):
    title: Optional[str] = None
    event_date: Optional[str] = None
    event_type: Optional[str] = None
    description: Optional[str] = None


# ---- Todos ----
@router.get("/todos")
async def list_todos(
    completed: Optional[bool] = None,
    user: dict = Depends(get_current_user),
):
    sb = get_supabase()
    query = sb.table("todos").select("*").eq("user_id", user["id"]).order("created_at", desc=True)
    if completed is not None:
        query = query.eq("completed", completed)
    return {"todos": query.execute().data}


@router.post("/todos")
async def create_todo(req: TodoCreate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    data["user_id"] = user["id"]
    result = sb.table("todos").insert(data).execute()
    return {"todo": result.data[0]}


@router.put("/todos/{todo_id}")
async def update_todo(todo_id: str, req: TodoUpdate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    result = sb.table("todos").update(data).eq("id", todo_id).eq("user_id", user["id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Todo not found")
    # Log completion
    if req.completed:
        sb.table("activity_log").insert({
            "user_id": user["id"],
            "action": "todo_completed",
            "metadata": {"todo_id": todo_id},
        }).execute()
    return {"todo": result.data[0]}


@router.delete("/todos/{todo_id}")
async def delete_todo(todo_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    sb.table("todos").delete().eq("id", todo_id).eq("user_id", user["id"]).execute()
    return {"status": "deleted"}


# ---- Goals ----
@router.get("/goals")
async def list_goals(user: dict = Depends(get_current_user)):
    sb = get_supabase()
    return {"goals": sb.table("goals").select("*").eq("user_id", user["id"]).execute().data}


@router.post("/goals")
async def create_goal(req: GoalCreate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    data["user_id"] = user["id"]
    result = sb.table("goals").insert(data).execute()
    return {"goal": result.data[0]}


@router.put("/goals/{goal_id}")
async def update_goal(goal_id: str, req: GoalUpdate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    result = sb.table("goals").update(data).eq("id", goal_id).eq("user_id", user["id"]).execute()
    return {"goal": result.data[0]}


@router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    sb.table("goals").delete().eq("id", goal_id).eq("user_id", user["id"]).execute()
    return {"status": "deleted"}


# ---- Calendar Events ----
@router.get("/events")
async def list_events(
    start: Optional[str] = None,
    end: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    sb = get_supabase()
    query = sb.table("calendar_events").select("*").eq("user_id", user["id"])
    if start:
        query = query.gte("event_date", start)
    if end:
        query = query.lte("event_date", end)
    return {"events": query.order("event_date").execute().data}


@router.post("/events")
async def create_event(req: EventCreate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    data["user_id"] = user["id"]
    result = sb.table("calendar_events").insert(data).execute()
    return {"event": result.data[0]}


@router.put("/events/{event_id}")
async def update_event(event_id: str, req: EventUpdate, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    data = req.model_dump(exclude_none=True)
    result = sb.table("calendar_events").update(data).eq("id", event_id).eq("user_id", user["id"]).execute()
    return {"event": result.data[0]}


@router.delete("/events/{event_id}")
async def delete_event(event_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    sb.table("calendar_events").delete().eq("id", event_id).eq("user_id", user["id"]).execute()
    return {"status": "deleted"}


# ---- Progress Stats ----
@router.get("/progress")
async def get_progress(user: dict = Depends(get_current_user)):
    """Aggregate stats for progress dashboard."""
    sb = get_supabase()
    user_id = user["id"]

    # Jobs breakdown
    jobs = sb.table("jobs").select("status, fit_score").eq("user_id", user_id).execute().data
    status_breakdown = {}
    total_fit = 0
    fit_count = 0
    for j in jobs:
        s = j.get("status", "wishlist")
        status_breakdown[s] = status_breakdown.get(s, 0) + 1
        if j.get("fit_score"):
            total_fit += j["fit_score"]
            fit_count += 1

    # Todos stats
    todos = sb.table("todos").select("completed").eq("user_id", user_id).execute().data
    todos_completed = sum(1 for t in todos if t.get("completed"))
    todos_total = len(todos)

    # Goals progress
    goals = sb.table("goals").select("target_value, current_value").eq("user_id", user_id).execute().data
    goals_progress = 0
    if goals:
        goals_progress = sum(
            min(g.get("current_value", 0) / max(g.get("target_value", 1), 1), 1.0)
            for g in goals
        ) / len(goals)

    # Activity count this week
    activity = sb.table("activity_log").select("action, created_at").eq(
        "user_id", user_id
    ).order("created_at", desc=True).limit(100).execute().data

    return {
        "total_applications": sum(
            v for k, v in status_breakdown.items() if k != "wishlist"
        ),
        "status_breakdown": status_breakdown,
        "avg_fit_score": round(total_fit / max(fit_count, 1), 2),
        "todos_completed": todos_completed,
        "todos_total": todos_total,
        "goals_progress": round(goals_progress, 2),
        "recent_activity": activity[:20],
        "total_jobs_saved": len(jobs),
    }
