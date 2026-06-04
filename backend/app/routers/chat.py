"""Chat router — RAG-grounded AI assistant with streaming."""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
from app.deps import get_supabase, get_qdrant, get_current_user
from app.services.assistant import AssistantService

router = APIRouter()


class CreateSessionRequest(BaseModel):
    title: Optional[str] = "New Chat"


class SendMessageRequest(BaseModel):
    content: str
    job_context: Optional[str] = None  # optional job description for context


@router.get("/sessions")
async def list_sessions(user: dict = Depends(get_current_user)):
    sb = get_supabase()
    result = sb.table("chat_sessions").select("*").eq(
        "user_id", user["id"]
    ).order("updated_at", desc=True).execute()
    return {"sessions": result.data}


@router.post("/sessions")
async def create_session(
    req: CreateSessionRequest,
    user: dict = Depends(get_current_user),
):
    sb = get_supabase()
    result = sb.table("chat_sessions").insert({
        "user_id": user["id"],
        "title": req.title,
    }).execute()
    return {"session": result.data[0]}


@router.get("/sessions/{session_id}/messages")
async def get_messages(session_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    # Verify session belongs to user
    session = sb.table("chat_sessions").select("id").eq(
        "id", session_id
    ).eq("user_id", user["id"]).single().execute()
    if not session.data:
        raise HTTPException(status_code=404, detail="Session not found")

    result = sb.table("chat_messages").select("*").eq(
        "session_id", session_id
    ).order("created_at").execute()
    return {"messages": result.data}


@router.post("/sessions/{session_id}/messages")
async def send_message(
    session_id: str,
    req: SendMessageRequest,
    user: dict = Depends(get_current_user),
):
    """Send a message and get a RAG-grounded streaming response."""
    sb = get_supabase()

    # Verify session belongs to user
    session = sb.table("chat_sessions").select("id").eq(
        "id", session_id
    ).eq("user_id", user["id"]).single().execute()
    if not session.data:
        raise HTTPException(status_code=404, detail="Session not found")

    # Save user message
    sb.table("chat_messages").insert({
        "session_id": session_id,
        "role": "user",
        "content": req.content,
    }).execute()

    # Get chat history
    history_result = sb.table("chat_messages").select("role, content").eq(
        "session_id", session_id
    ).order("created_at").limit(20).execute()
    history = history_result.data

    # Stream response
    service = AssistantService(sb, get_qdrant())

    async def event_stream():
        full_response = ""
        async for chunk in service.chat_stream(
            user_id=user["id"],
            message=req.content,
            history=history,
            job_context=req.job_context,
        ):
            full_response += chunk
            yield f"data: {chunk}\n\n"

        # Save assistant message
        sb.table("chat_messages").insert({
            "session_id": session_id,
            "role": "assistant",
            "content": full_response,
        }).execute()

        # Update session timestamp
        sb.table("chat_sessions").update({
            "updated_at": "now()",
        }).eq("id", session_id).execute()

        # Log activity
        sb.table("activity_log").insert({
            "user_id": user["id"],
            "action": "chat_query",
            "metadata": {"session_id": session_id},
        }).execute()

        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    sb.table("chat_messages").delete().eq("session_id", session_id).execute()
    sb.table("chat_sessions").delete().eq("id", session_id).eq("user_id", user["id"]).execute()
    return {"status": "deleted"}
