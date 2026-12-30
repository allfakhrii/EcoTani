"""
Template pipeline pelatihan model Machine Learning EcoTani.
Gunakan modul ini saat tahap eksperimen Sains Data untuk:
1. Memuat dataset latih/validasi dari `model/data/`
2. Melakukan preprocessing & feature engineering (`model/src/features.py`)
3. Melatih model kandidat (Random Forest / XGBoost / LightGBM / Neural Net)
4. Menyimpan artefak terbaik ke `model/artifacts/suitability_model.joblib`
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

MODEL_ROOT = Path(__file__).resolve().parents[1]
RAW_DATA_DIR = MODEL_ROOT / "data" / "raw"
PROCESSED_DATA_DIR = MODEL_ROOT / "data" / "processed"
ARTIFACTS_DIR = MODEL_ROOT / "artifacts"


def load_crop_criteria_reference() -> list[dict[str, Any]]:
    seed_path = RAW_DATA_DIR / "crops-seed.json"
    if not seed_path.exists():
        return []
    with seed_path.open("r", encoding="utf-8") as f:
        return json.load(f)


if __name__ == "__main__":
    crops = load_crop_criteria_reference()
    print(f"Referensi komoditas GAEZ FAO tersedia: {len(crops)} komoditas.")
    print("Siap untuk tahap pemilihan & pelatihan model ML.")
