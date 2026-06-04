"""
Dependency injection for FastAPI routes.
Provides: Supabase client, Qdrant client, auth verification.
"""
from fastapi import Depends, HTTPException, Header
from supabase import create_client, Client as SupabaseClient
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from app.config import get_settings, Settings
import jwt

settings = get_settings()

# ---------- Supabase ----------
_supabase: SupabaseClient | None = None


def get_supabase() -> SupabaseClient:
    global _supabase
    if _supabase is None:
        _supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
    return _supabase


# ---------- Qdrant ----------
_qdrant: QdrantClient | None = None


def get_qdrant() -> QdrantClient:
    global _qdrant
    if _qdrant is None:
        _qdrant = QdrantClient(url=settings.QDRANT_URL)
        # Ensure collection exists
        collections = [c.name for c in _qdrant.get_collections().collections]
        if settings.QDRANT_COLLECTION not in collections:
            _qdrant.create_collection(
                collection_name=settings.QDRANT_COLLECTION,
                vectors_config=VectorParams(
                    size=settings.EMBEDDING_DIM,
                    distance=Distance.COSINE,
                ),
            )
    return _qdrant


# ---------- Auth ----------
async def get_current_user(authorization: str = Header(...)) -> dict:
    """Verify Supabase JWT and return user payload."""
    try:
        token = authorization.replace("Bearer ", "")
        # Verify with Supabase JWT secret
        if settings.SUPABASE_JWT_SECRET:
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
        else:
            # Dev mode: decode without verification
            payload = jwt.decode(token, options={"verify_signature": False})
        return {
            "id": payload.get("sub"),
            "email": payload.get("email"),
            "role": payload.get("role"),
        }
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
