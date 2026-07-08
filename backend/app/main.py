"""FastAPI application entry point.

On startup: run idempotent ingestion (file -> stats -> SQLite).
Serves the API and, in production, the built React frontend as static files.
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.loader.ingest import run_ingestion
from app.routers import genes, insights


@asynccontextmanager
async def lifespan(app: FastAPI):
    run_ingestion()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

# Dev convenience: allow the Vite dev server. In the single-container
# production build the frontend is same-origin so this is harmless.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(genes.router)
app.include_router(insights.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": settings.app_name}


# Serve the built frontend if present (production single-container mode).
if settings.static_dir.exists():
    app.mount(
        "/assets",
        StaticFiles(directory=settings.static_dir / "assets"),
        name="assets",
    )

    @app.get("/{full_path:path}")
    def spa(full_path: str):
        # Any non-API path returns index.html so the SPA router handles it.
        index = settings.static_dir / "index.html"
        return FileResponse(index)
