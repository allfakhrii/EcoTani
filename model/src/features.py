from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel

from model.baseline.suitability import parse_ph, parse_slope


class LandFeatures(BaseModel):
    latitude: float
    longitude: float
    luas_m2: float
    ketinggian_mdpl: float
    suhu_c: float
    curah_hujan_mm: float
    ph: float
    slope_pct: float
    clay_pct: Optional[float] = None
    sand_pct: Optional[float] = None
    cec: Optional[float] = None
    jenis_tanah: str = "Lempung"
    tipe_drainase: str = "Baik"
    riwayat_hama: str = "Tidak"


def extract_land_feature_vector(lahan: dict[str, Any]) -> LandFeatures:
    centroid = lahan.get("centroid") or [0.0, 0.0]
    lat = float(centroid[0]) if len(centroid) > 0 else 0.0
    lng = float(centroid[1]) if len(centroid) > 1 else 0.0

    return LandFeatures(
        latitude=lat,
        longitude=lng,
        luas_m2=float(lahan.get("luas", 0.0)),
        ketinggian_mdpl=float(lahan.get("ketinggian", 0.0)),
        suhu_c=float(lahan.get("suhu", 26.0)),
        curah_hujan_mm=float(
            lahan.get("curahHujan") if "curahHujan" in lahan else lahan.get("curah_hujan", 150.0)
        ),
        ph=parse_ph(lahan.get("pH", lahan.get("ph"))),
        slope_pct=parse_slope(lahan.get("slope")),
        clay_pct=float(lahan["clay"]) if lahan.get("clay") is not None else None,
        sand_pct=float(lahan["sand"]) if lahan.get("sand") is not None else None,
        cec=float(lahan["cec"]) if lahan.get("cec") is not None else None,
        jenis_tanah=str(lahan.get("jenisTanah") or lahan.get("jenis_tanah") or "Lempung"),
        tipe_drainase=str(lahan.get("tipeDrainase") or lahan.get("tipe_drainase") or "Baik"),
        riwayat_hama=str(lahan.get("riwayatHama") or lahan.get("riwayat_hama") or "Tidak"),
    )
