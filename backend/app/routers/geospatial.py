from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.services.open_meteo import fetch_elevation_and_base_climate, fetch_weather_forecast
from app.services.soilgrids import fetch_soil_properties

router = APIRouter(prefix="/api/geospatial", tags=["geospatial"])


@router.get("/soil-elevation")
def get_soil_and_elevation(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
):
    elevation, suhu, curah_hujan, elev_ok = fetch_elevation_and_base_climate(lat, lng)
    soil = fetch_soil_properties(lat, lng)

    return {
        "ketinggian": elevation,
        "suhu": suhu,
        "curahHujan": curah_hujan,
        "pHFloat": soil["pHFloat"],
        "pHLabel": soil["pHLabel"],
        "jenisTanah": soil["jenisTanah"],
        "clay": soil["clay"],
        "sand": soil["sand"],
        "cec": soil["cec"],
        "slopeLabel": soil["slopeLabel"],
        "slopePct": soil["slopePct"],
        "autoDetected": {
            "elevation": elev_ok,
            "soil": True,
            "ph": True,
            "slope": True,
        },
    }


@router.get("/weather")
def get_weather(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
    mode: str = Query("current"),
):
    if mode not in {"current", "ews", "forecast14", "suitability"}:
        raise HTTPException(status_code=400, detail="Mode cuaca tidak valid.")
    try:
        return fetch_weather_forecast(lat, lng, mode)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Weather service unavailable: {exc}") from exc
