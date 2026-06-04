from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routers import auth, cv, jobs, chat, tracker

settings = get_settings()

app = FastAPI(
    title="CareerPilot API",
    description="Agentic AI Career Co-pilot Backend",
    version="1.0.0",
)

# CORS
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(cv.router, prefix="/api/v1/cv", tags=["CV"])
app.include_router(jobs.router, prefix="/api/v1/jobs", tags=["Jobs"])
app.include_router(chat.router, prefix="/api/v1/chat", tags=["Chat"])
app.include_router(tracker.router, prefix="/api/v1/tracker", tags=["Tracker"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "CareerPilot API"}
