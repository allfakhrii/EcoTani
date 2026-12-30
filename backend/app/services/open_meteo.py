from __future__ import annotations

import math
from typing import Any, Optional
import requests


def map_weather_code_to_desc(code: int) -> str:
    if code == 0:
        return "Cerah"
    if 1 <= code <= 3:
        return "Berawan"
    if 45 <= code <= 48:
        return "Berkabut"
    if 51 <= code <= 67:
        return "Hujan Ringan"
    if 71 <= code <= 77:
        return "Salju"
    if 80 <= code <= 82:
        return "Hujan Lebat"
    if code >= 95:
        return "Badai Petir"
    return "Cerah"


def fetch_elevation_and_base_climate(lat: float, lng: float) -> tuple[int, float, int, bool]:
    real_elevation = 150
    elevation_success = False
    try:
        res = requests.get(
            "https://api.open-meteo.com/v1/elevation",
            params={"latitude": lat, "longitude": lng},
            timeout=5,
        )
        if res.ok:
            data = res.json()
            elev_arr = data.get("elevation")
            if isinstance(elev_arr, list) and elev_arr and elev_arr[0] is not None:
                real_elevation = round(float(elev_arr[0]))
                elevation_success = True
    except Exception:
        pass

    if elevation_success:
        suhu = max(-30.0, min(50.0, round((31.2 - (real_elevation / 100.0) * 0.65) * 10) / 10))
        curah_hujan = max(
            20,
            min(
                800,
                round(140 + min(350.0, max(0, real_elevation) / 10.0) + math.sin(lng * 5.0) * 40.0),
            ),
        )
    else:
        suhu = 28.0
        curah_hujan = 200

    return real_elevation, suhu, curah_hujan, elevation_success


def fetch_weather_forecast(lat: float, lng: float, mode: str) -> dict[str, Any]:
    base_url = "https://api.open-meteo.com/v1/forecast"

    if mode == "current":
        res = requests.get(
            base_url,
            params={
                "latitude": lat,
                "longitude": lng,
                "current": "temperature_2m,weather_code",
                "timezone": "Asia/Jakarta",
            },
            timeout=5,
        )
        res.raise_for_status()
        data = res.json()
        current = data.get("current")
        return {
            "current": {
                "temp": current["temperature_2m"],
                "desc": map_weather_code_to_desc(int(current["weather_code"])),
            }
            if current
            else None
        }

    if mode == "ews":
        res = requests.get(
            base_url,
            params={
                "latitude": lat,
                "longitude": lng,
                "daily": "precipitation_sum,temperature_2m_max,windspeed_10m_max",
                "timezone": "Asia/Jakarta",
                "forecast_days": 3,
            },
            timeout=5,
        )
        res.raise_for_status()
        data = res.json()
        return {"daily": data.get("daily")}

    if mode == "forecast14":
        res = requests.get(
            base_url,
            params={
                "latitude": lat,
                "longitude": lng,
                "daily": "temperature_2m_mean,precipitation_sum",
                "timezone": "Asia/Jakarta",
                "forecast_days": 14,
            },
            timeout=5,
        )
        res.raise_for_status()
        data = res.json()
        daily = data.get("daily") or {}
        times = daily.get("time") or []
        temps = daily.get("temperature_2m_mean") or []
        rains = daily.get("precipitation_sum") or []
        days = [
            {
                "date": t,
                "temperature_2m_mean": temps[i],
                "precipitation_sum": rains[i],
            }
            for i, t in enumerate(times)
        ]
        return {"days": days}

    # mode == 'suitability'
    res = requests.get(
        base_url,
        params={
            "latitude": lat,
            "longitude": lng,
            "daily": "temperature_2m_mean,precipitation_sum",
            "current": "temperature_2m,weather_code",
            "timezone": "Asia/Jakarta",
            "forecast_days": 14,
        },
        timeout=5,
    )
    res.raise_for_status()
    data = res.json()
    daily = data.get("daily")
    if not daily:
        return {"summary": None}

    temps = daily.get("temperature_2m_mean") or []
    rains = daily.get("precipitation_sum") or []
    avg_temp = sum(temps) / len(temps) if temps else 26.0
    total_rain = sum(rains)

    current = data.get("current") or {}
    code = current.get("weather_code")
    w_desc = "Berawan"
    if code is not None:
        code_int = int(code)
        if code_int == 0:
            w_desc = "Cerah"
        elif code_int <= 3:
            w_desc = "Berawan"
        elif 51 <= code_int <= 67:
            w_desc = "Hujan"
        elif code_int >= 71:
            w_desc = "Badai"

    return {
        "summary": {
            "suhu": round(avg_temp * 10) / 10,
            "curahHujan": round(total_rain * (30.0 / 14.0)),
            "currentTemp": current.get("temperature_2m", round(avg_temp)),
            "weatherDesc": w_desc,
        }
    }


def fetch_climate_daily(lat: float, lng: float) -> Optional[dict[str, Any]]:
    res = requests.get(
        "https://climate-api.open-meteo.com/v1/climate",
        params={
            "latitude": lat,
            "longitude": lng,
            "start_date": "1996-01-01",
            "end_date": "2025-12-31",
            "models": "MRI_AGCM3_2_S",
            "daily": "temperature_2m_mean,temperature_2m_max,precipitation_sum",
            "timezone": "Asia/Jakarta",
        },
        timeout=15,
    )
    if not res.ok:
        return None
    data = res.json()
    if data.get("error") or not data.get("daily") or not data["daily"].get("time"):
        return None
    return data["daily"]
