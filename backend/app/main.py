from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import geospatial, lands, model

app = FastAPI(
    title="EcoTani Geospatial & ML Backend",
    version="2.0.0",
    description="Backend API terpisah untuk pemrosesan data geospasial, iklim, Supabase, dan inferensi model ML.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(geospatial.router)
app.include_router(lands.router)
app.include_router(model.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ecotani-backend"}
