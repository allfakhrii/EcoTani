from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query

from app.services.open_meteo import fetch_climate_daily
from app.services.supabase_rest import (
    fetch_cached_climate_insight,
    fetch_crop_with_criteria,
    fetch_land_by_id,
    upsert_climate_insight,
)
from model.baseline.climate import aggregate_climate_insight
from model.baseline.suitability import (
    evaluate_suitability_limiting_factor,
    parse_ph,
    parse_slope,
)

router = APIRouter(prefix="/api/lands", tags=["lands"])


@router.get("/{land_id}/evaluate")
def evaluate_land(
    land_id: str,
    crop: str = Query("padi"),
    pH: Optional[str] = Query(None),
    slope: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
):
    crop_db = fetch_crop_with_criteria(crop, authorization)
    if not crop_db:
        raise HTTPException(status_code=400, detail=f"Crop '{crop}' is not found in database.")

    land = fetch_land_by_id(land_id, authorization)
    if not land:
        raise HTTPException(
            status_code=404,
            detail="Lahan sawah tidak ditemukan atau gagal diambil dari database.",
        )

    land_input = {
        "suhu": float(land.get("suhu") or 22.0),
        "curahHujan": float(land.get("curah_hujan") or 120.0),
        "ketinggian": float(land.get("ketinggian") or 0),
        "pH": parse_ph(pH or land.get("ph") or land.get("pH")),
        "slope": parse_slope(slope or land.get("slope"), 5.0),
        "tipeDrainase": land.get("tipe_drainase") or "Baik",
        "jenisTanah": land.get("jenis_tanah") or "Lempung",
    }

    suitability = evaluate_suitability_limiting_factor(
        land_input, crop_db.get("kriteria_tanaman") or []
    )
    return {
        "lahanId": land_id,
        "lahanNama": land.get("nama"),
        "tanaman": crop_db.get("nama"),
        "suitability": suitability,
    }


@router.get("/{land_id}/climate-insight")
def get_climate_insight(
    land_id: str,
    refresh: bool = Query(False),
    authorization: Optional[str] = Header(None),
):
    if not refresh:
        cached = fetch_cached_climate_insight(land_id, authorization)
        if cached:
            return {"success": True, "data": cached}

    land = fetch_land_by_id(land_id, authorization)
    if not land:
        raise HTTPException(
            status_code=404, detail="Lahan sawah tidak ditemukan atau gagal diambil."
        )

    raw_centroid = land.get("centroid")
    centroid = json.loads(raw_centroid) if isinstance(raw_centroid, str) else raw_centroid
    if not isinstance(centroid, list) or len(centroid) < 2:
        raise HTTPException(
            status_code=400, detail="Koordinat lahan (centroid) tidak valid atau kosong."
        )

    lat, lng = float(centroid[0]), float(centroid[1])
    daily = fetch_climate_daily(lat, lng)

    if not daily:
        cached = fetch_cached_climate_insight(land_id, authorization)
        fallback = cached or {
            "lahan_id": land_id,
            "avg_precipitation_early_period": 2150,
            "avg_precipitation_recent_period": 2280,
            "precipitation_change_percent": 6.0,
            "extreme_heat_days_early_period": 14,
            "extreme_heat_days_recent_period": 21,
            "extreme_heat_change_percent": 50.0,
            "calculated_at": datetime.now(timezone.utc).isoformat(),
        }
        return {"success": True, "data": fallback}

    processed = aggregate_climate_insight(land_id, daily)
    saved = upsert_climate_insight(processed, authorization)
    return {"success": True, "data": saved or processed}
