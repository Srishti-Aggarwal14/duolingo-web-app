"""FastAPI entry point for the Duolingo Web App backend."""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.routers import course, lessons, user
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Create SQLite tables and seed initial Spanish course data on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Duolingo Clone API",
    description="FastAPI + SQLite backend powering the Duolingo-inspired Spanish learning app.",
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins_env = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(course.router)
app.include_router(lessons.router)
app.include_router(user.router)


@app.get("/api/health")
def health_check():
    """Health probe endpoint for deployment platforms."""
    return {"status": "ok", "service": "duolingo-clone-api"}
