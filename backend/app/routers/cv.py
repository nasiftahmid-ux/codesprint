"""CV router — upload, process, retrieve profile."""
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from app.deps import get_supabase, get_qdrant, get_current_user
from app.services.cv_service import CVService

router = APIRouter()


@router.post("/upload")
async def upload_cv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    """Upload and process a CV (PDF/DOCX). Processing happens in background."""
    if file.content_type not in [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    content = await file.read()
    service = CVService(get_supabase(), get_qdrant())

    # Start processing in background
    background_tasks.add_task(
        service.process_cv, user["id"], file.filename, content, file.content_type
    )

    return {"status": "processing", "message": "CV upload started. Processing in background."}


@router.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    """Get parsed CV profile with all sections."""
    service = CVService(get_supabase(), get_qdrant())
    profile = await service.get_profile(user["id"])
    return profile


@router.get("/status")
async def get_status(user: dict = Depends(get_current_user)):
    """Check CV processing status."""
    sb = get_supabase()
    result = sb.table("profiles").select("cv_filename, cv_uploaded_at, cv_parsed_json").eq("id", user["id"]).single().execute()
    data = result.data
    if not data or not data.get("cv_filename"):
        return {"status": "no_cv"}
    if not data.get("cv_parsed_json"):
        return {"status": "processing"}
    return {"status": "ready", "filename": data["cv_filename"], "uploaded_at": data["cv_uploaded_at"]}


@router.put("/sections/{section_id}")
async def update_section(
    section_id: str,
    body: dict,
    user: dict = Depends(get_current_user),
):
    """Update a CV section."""
    sb = get_supabase()
    result = sb.table("cv_sections").update({
        "content": body.get("content"),
        "metadata": body.get("metadata"),
    }).eq("id", section_id).eq("user_id", user["id"]).execute()
    return {"section": result.data[0] if result.data else None}
