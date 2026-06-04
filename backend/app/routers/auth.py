"""Auth router — delegates to Supabase Auth."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from app.deps import get_supabase, get_current_user

router = APIRouter()


class SignUpRequest(BaseModel):
    email: str
    password: str
    full_name: str


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/signup")
async def signup(req: SignUpRequest):
    sb = get_supabase()
    try:
        res = sb.auth.sign_up({
            "email": req.email,
            "password": req.password,
            "options": {"data": {"full_name": req.full_name}},
        })
        # Create profile row
        sb.table("profiles").upsert({
            "id": res.user.id,
            "email": req.email,
            "full_name": req.full_name,
        }).execute()
        return {"user": {"id": res.user.id, "email": req.email}, "session": res.session}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login")
async def login(req: LoginRequest):
    sb = get_supabase()
    try:
        res = sb.auth.sign_in_with_password({
            "email": req.email,
            "password": req.password,
        })
        return {"user": {"id": res.user.id, "email": res.user.email}, "session": res.session}
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    sb = get_supabase()
    profile = sb.table("profiles").select("*").eq("id", user["id"]).single().execute()
    return {"user": user, "profile": profile.data}
