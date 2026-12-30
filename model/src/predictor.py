from __future__ import annotations

from pathlib import Path
from typing import Any

from model.baseline.suitability import evaluate_suitability_weighted
from model.src.features import extract_land_feature_vector

ARTIFACTS_DIR = Path(__file__).resolve().parents[1] / "artifacts"
DEFAULT_MODEL_PATH = ARTIFACTS_DIR / "suitability_model.joblib"


def get_model_status() -> dict[str, Any]:
    available_artifacts = [
        p.name for p in ARTIFACTS_DIR.glob("*") if p.is_file() and p.name != ".gitkeep"
    ]
    return {
        "hasTrainedModel": DEFAULT_MODEL_PATH.exists(),
        "activeEngine": "ml-artifact" if DEFAULT_MODEL_PATH.exists() else "rule-based-fao",
        "artifacts": available_artifacts,
    }


def predict_suitability_with_fallback(
    lahan: dict[str, Any], crop_db: dict[str, Any]
) -> dict[str, Any]:
    """
    Menjalankan inferensi kesesuaian lahan.
    Jika model terlatih sudah tersedia di `model/artifacts/suitability_model.joblib`,
    prediksi skor/kelas diambil dari model ML tersebut; jika belum, fallback ke baseline FAO.
    """
    baseline_result = evaluate_suitability_weighted(lahan, crop_db)
    features = extract_land_feature_vector(lahan)

    if DEFAULT_MODEL_PATH.exists():
        try:
            import joblib  # type: ignore

            artifact = joblib.load(DEFAULT_MODEL_PATH)
            # Placeholder hook saat artefak model terlatih sudah dibuat pada tahap eksperimen ML
            if hasattr(artifact, "predict_suitability"):
                ml_output = artifact.predict_suitability(features.model_dump(), crop_db)
                return {
                    **baseline_result,
                    **ml_output,
                    "modelSource": "ml-artifact",
                    "featureVector": features.model_dump(),
                }
        except Exception as exc:
            print(f"[MODEL ADAPTER] Gagal memuat model ML ({exc}), fallback ke baseline FAO.")

    return {
        **baseline_result,
        "modelSource": "rule-based-fao",
        "featureVector": features.model_dump(),
    }
