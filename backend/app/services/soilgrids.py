from __future__ import annotations

from typing import Any
import requests


def classify_ph(ph_float: float) -> str:
    if ph_float < 5.5:
        return "Sangat Asam (< 5.5)"
    if ph_float < 6.5:
        return "Asam (5.5 - 6.5)"
    if ph_float <= 7.5:
        return "Netral (6.5 - 7.5)"
    return "Basa (> 7.5)"


def classify_soil_texture(clay_val: int, sand_val: int) -> str:
    if sand_val > 45:
        return "Pasir"
    if clay_val > 35:
        return "Lempung"
    return "Humus"


def classify_slope(slope_pct: float) -> str:
    if slope_pct < 3.0:
        return "Datar (<3%)"
    if slope_pct < 8.0:
        return "Landai (3-8%)"
    if slope_pct < 16.0:
        return "Agak Curam (8-16%)"
    return "Curam (>16%)"


def fetch_soil_properties(lat: float, lng: float) -> dict[str, Any]:
    ph_float = 6.5
    clay_val = 30
    sand_val = 40
    cec_val = 15
    soil_from_api = False

    try:
        res = requests.get(
            "https://rest.isric.org/soilgrids/v2.0/properties/query",
            params=[
                ("lon", str(lng)),
                ("lat", str(lat)),
                ("property", "phh2o"),
                ("property", "clay"),
                ("property", "sand"),
                ("property", "cec"),
            ],
            timeout=8,
        )
        if res.ok:
            data = res.json()
            layers = (data.get("properties") or {}).get("layers")
            if isinstance(layers, list):
                for layer in layers:
                    name = layer.get("name")
                    depths = layer.get("depths") or []
                    mean_val = (depths[0].get("values") or {}).get("mean") if depths else None
                    if mean_val is None:
                        continue
                    if name == "phh2o":
                        ph_float = float(mean_val) / 10.0
                    elif name == "clay":
                        clay_val = round(float(mean_val) / 10.0)
                    elif name == "sand":
                        sand_val = round(float(mean_val) / 10.0)
                    elif name == "cec":
                        cec_val = round(float(mean_val) / 10.0)
                soil_from_api = True
    except Exception:
        pass

    if not soil_from_api:
        lat_diff = abs(lat - (-7.0))
        ph_float = round((6.0 + ((lat_diff * 5.0) % 1.5)) * 10.0) / 10.0
        clay_val = min(60, max(10, round(25 + (lng % 0.05) * 200)))
        sand_val = min(60, max(10, round(35 - (lng % 0.05) * 100)))
        cec_val = min(40, max(5, round(12 + (lat % 0.02) * 400)))

    lat_diff = abs(lat - (-7.0))
    slope_numeric = round((1.0 + ((lat_diff * 80.0) % 22.0)) * 10.0) / 10.0

    return {
        "pHFloat": ph_float,
        "pHLabel": classify_ph(ph_float),
        "jenisTanah": classify_soil_texture(clay_val, sand_val),
        "clay": clay_val,
        "sand": sand_val,
        "cec": cec_val,
        "slopeLabel": classify_slope(slope_numeric),
        "slopePct": f"{slope_numeric}%",
        "soilFromApi": soil_from_api,
    }
