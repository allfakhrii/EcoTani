import { HasilEvaluasi, Lahan, TanamanWithKriteria } from '@/types';
import { cekKelayakan, evaluasiLahanDinamis } from './suitability';

/**
 * Mengembalikan objek data lahan baru dengan modifikasi suhu dan curah hujan sesuai skenario iklim.
 */
export function applyScenarioDelta(
  dataLahanAsli: Lahan,
  scenario: { delta_suhu: number; delta_curah_hujan_persen: number }
): Lahan {
  const deltaSuhu = Number(scenario.delta_suhu || 0);
  const deltaCurahHujanPersen = Number(scenario.delta_curah_hujan_persen || 0);

  return {
    ...dataLahanAsli,
    suhu: Math.round((dataLahanAsli.suhu + deltaSuhu) * 10) / 10,
    curahHujan: Math.round(dataLahanAsli.curahHujan * (1 + deltaCurahHujanPersen / 100)),
  };
}

/**
 * Memanggil ulang fungsi evaluasi kelayakan dengan data lahan hasil simulasi skenario iklim.
 */
export function runStressTest(
  dataLahan: Lahan,
  activeCrop: TanamanWithKriteria,
  scenario: { delta_suhu: number; delta_curah_hujan_persen: number }
): HasilEvaluasi {
  const modifiedLahan = applyScenarioDelta(dataLahan, scenario);

  if (activeCrop.kriteria_tanaman) {
    return evaluasiLahanDinamis(modifiedLahan, activeCrop);
  }
  return cekKelayakan(modifiedLahan, activeCrop.id);
}
