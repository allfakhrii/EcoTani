from __future__ import annotations

from typing import Any


def check_weather_anomaly(rain: float, temp: float, wind: float, lahan_nama: str) -> dict[str, Any]:
    if rain > 50:
        return {
            "isAnomaly": True,
            "type": "Hujan Ekstrem",
            "value": rain,
            "message": f"Peringatan Curah Hujan Ekstrem ({rain} mm) terdeteksi pada lahan {lahan_nama}. Risiko banjir/genangan tinggi! Segera siapkan sistem drainase darurat.",
        }
    if temp > 36:
        return {
            "isAnomaly": True,
            "type": "Suhu Panas Ekstrem",
            "value": temp,
            "message": f"Peringatan Suhu Panas Ekstrem ({temp}°C) terdeteksi pada lahan {lahan_nama}. Risiko kekeringan! Siapkan suplai air tambahan.",
        }
    if wind > 30:
        return {
            "isAnomaly": True,
            "type": "Angin Kencang",
            "value": wind,
            "message": f"Peringatan Angin Kencang ({wind} km/h) terdeteksi pada lahan {lahan_nama}. Waspada kerusakan tanaman tinggi.",
        }
    return {
        "isAnomaly": False,
        "type": None,
        "value": 0,
        "message": "",
    }
