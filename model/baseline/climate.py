from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .suitability import evaluate_suitability_weighted


def apply_scenario_delta(lahan: dict[str, Any], delta_suhu: float, delta_curah_hujan_persen: float) -> dict[str, Any]:
    base_temp = float(lahan.get("suhu", 26.0))
    base_rain = float(lahan.get("curahHujan") if "curahHujan" in lahan else lahan.get("curah_hujan", 150.0))
    return {
        **lahan,
        "suhu": round((base_temp + float(delta_suhu)) * 10) / 10,
        "curahHujan": round(base_rain * (1 + float(delta_curah_hujan_persen) / 100.0)),
    }


def run_stress_test(
    lahan: dict[str, Any],
    crop_db: dict[str, Any],
    delta_suhu: float,
    delta_curah_hujan_persen: float,
) -> dict[str, Any]:
    modified_lahan = apply_scenario_delta(lahan, delta_suhu, delta_curah_hujan_persen)
    return evaluate_suitability_weighted(modified_lahan, crop_db)


def aggregate_climate_insight(
    lahan_id: str, daily: dict[str, Any], extreme_temp_threshold: float = 33.0
) -> dict[str, Any]:
    times: list[str] = daily.get("time") or []
    temp_max_list: list[Any] = daily.get("temperature_2m_max") or []
    precip_list: list[Any] = daily.get("precipitation_sum") or []

    annual_data: dict[int, dict[str, float]] = {}

    for i, date_str in enumerate(times):
        year = int(date_str.split("-")[0])
        if 1996 <= year <= 2025:
            bucket = annual_data.setdefault(year, {"precipitation": 0.0, "extremeHeatDays": 0.0})
            rain = float(precip_list[i] or 0.0) if i < len(precip_list) else 0.0
            max_t = float(temp_max_list[i] or 0.0) if i < len(temp_max_list) else 0.0
            bucket["precipitation"] += rain
            if max_t > extreme_temp_threshold:
                bucket["extremeHeatDays"] += 1.0

    early_years = [annual_data[y] for y in range(1996, 2011) if y in annual_data]
    recent_years = [annual_data[y] for y in range(2011, 2026) if y in annual_data]

    avg_precip_early = sum(y["precipitation"] for y in early_years) / len(early_years) if early_years else 0.0
    avg_precip_recent = sum(y["precipitation"] for y in recent_years) / len(recent_years) if recent_years else 0.0
    precip_change = (
        ((avg_precip_recent - avg_precip_early) / avg_precip_early) * 100.0 if avg_precip_early > 0 else 0.0
    )

    avg_heat_early = sum(y["extremeHeatDays"] for y in early_years) / len(early_years) if early_years else 0.0
    avg_heat_recent = sum(y["extremeHeatDays"] for y in recent_years) / len(recent_years) if recent_years else 0.0
    if avg_heat_early > 0:
        heat_change = ((avg_heat_recent - avg_heat_early) / avg_heat_early) * 100.0
    else:
        heat_change = 100.0 if avg_heat_recent > 0 else 0.0

    return {
        "lahan_id": lahan_id,
        "avg_precipitation_early_period": avg_precip_early,
        "avg_precipitation_recent_period": avg_precip_recent,
        "precipitation_change_percent": precip_change,
        "extreme_heat_days_early_period": round(avg_heat_early),
        "extreme_heat_days_recent_period": round(avg_heat_recent),
        "extreme_heat_change_percent": heat_change,
        "calculated_at": datetime.now(timezone.utc).isoformat(),
    }
