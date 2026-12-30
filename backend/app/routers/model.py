from __future__ import annotations

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from model.baseline.climate import run_stress_test
from model.src.predictor import get_model_status, predict_suitability_with_fallback

router = APIRouter(prefix="/api/model", tags=["model"])


class PredictSuitabilityRequest(BaseModel):
    lahan: dict[str, Any]
    crop: dict[str, Any]


class StressTestRequest(BaseModel):
    lahan: dict[str, Any]
    crop: dict[str, Any]
    delta_suhu: float = 0.0
    delta_curah_hujan_persen: float = 0.0


@router.get("/status")
def model_status():
    return get_model_status()


@router.post("/predict-suitability")
def predict_suitability(payload: PredictSuitabilityRequest):
    return predict_suitability_with_fallback(payload.lahan, payload.crop)


@router.post("/stress-test")
def simulate_stress_test(payload: StressTestRequest):
    return run_stress_test(
        payload.lahan,
        payload.crop,
        payload.delta_suhu,
        payload.delta_curah_hujan_persen,
    )
