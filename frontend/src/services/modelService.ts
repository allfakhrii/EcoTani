import { evaluasiLahanDinamis } from '@/lib/agro/suitability';
import { HasilEvaluasi, Lahan, TanamanWithKriteria } from '@/types';

export interface ModelPredictionResult extends HasilEvaluasi {
  modelSource?: 'rule-based-fao' | 'ml-artifact';
}

/**
 * Memanggil endpoint inferensi ML di backend FastAPI (`/api/model/predict-suitability`),
 * dengan fallback otomatis ke evaluasi lokal jika backend sedang offline.
 */
export async function predictSuitabilityFromBackend(
  lahan: Lahan,
  crop: TanamanWithKriteria
): Promise<ModelPredictionResult> {
  try {
    const res = await fetch('/api/model/predict-suitability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lahan, crop }),
    });
    if (!res.ok) throw new Error(`Model API responded ${res.status}`);
    return (await res.json()) as ModelPredictionResult;
  } catch {
    return {
      ...evaluasiLahanDinamis(lahan, crop),
      modelSource: 'rule-based-fao',
    };
  }
}
