import {
  Lahan,
  PlantingDayEvaluation,
  PlantingDayForecast,
  TanamanWithKriteria,
} from '@/types';
import {
  TANAMAN_DATABASE,
  cekKelayakan,
  evaluasiLahanDinamis,
  normalizeParameterName,
} from './suitability';

/**
 * Evaluasi jadwal tanam harian berbasis daftar statis TANAMAN_DATABASE.
 */
export function evaluasiTanggalTanam(
  tanamanId: string,
  forecast14Hari: PlantingDayForecast[]
): PlantingDayEvaluation[] {
  const tanaman = TANAMAN_DATABASE.find((t) => t.id === tanamanId) || TANAMAN_DATABASE[0];
  return evaluasiTanggalTanamDinamis(null, tanaman, forecast14Hari);
}

/**
 * Evaluasi tanggal tanam dinamis: menggabungkan kesesuaian fisik lahan (60%)
 * dan kelayakan kondisi cuaca harian 14 hari ke depan (40%).
 */
export function evaluasiTanggalTanamDinamis(
  lahan: Lahan | null | undefined,
  cropDb: TanamanWithKriteria | null | undefined,
  forecast14Hari: PlantingDayForecast[]
): PlantingDayEvaluation[] {
  if (!cropDb) {
    return forecast14Hari.map((day) => ({
      date: day.date,
      score: 100,
      weatherScore: 100,
      landScore: 100,
      status: 'optimal',
      temp: day.temperature_2m_mean,
      rain: day.precipitation_sum,
    }));
  }

  let landScore = 100;
  if (lahan) {
    landScore = cropDb.kriteria_tanaman
      ? evaluasiLahanDinamis(lahan, cropDb).skor
      : cekKelayakan(lahan, cropDb.id).skor;
  }

  const tempCriterion = cropDb.kriteria_tanaman?.find(
    (c) => normalizeParameterName(c.parameter) === 'temperatur'
  );
  const rainCriterion = cropDb.kriteria_tanaman?.find(
    (c) => normalizeParameterName(c.parameter) === 'curah_hujan'
  );

  const tempMin = tempCriterion
    ? (tempCriterion.s3_min ?? tempCriterion.s2_min ?? tempCriterion.s1_min ?? 20)
    : (cropDb.kebutuhanSuhu?.min ?? 20);
  const tempMax = tempCriterion
    ? (tempCriterion.s3_max ?? tempCriterion.s2_max ?? tempCriterion.s1_max ?? 32)
    : (cropDb.kebutuhanSuhu?.max ?? 32);
  const tempIdealMin = tempCriterion ? (tempCriterion.s1_min ?? 24) : (cropDb.kebutuhanSuhu?.min ?? 24);
  const tempIdealMax = tempCriterion ? (tempCriterion.s1_max ?? 29) : (cropDb.kebutuhanSuhu?.max ?? 29);

  const rainMin = rainCriterion
    ? (rainCriterion.s3_min ?? rainCriterion.s2_min ?? rainCriterion.s1_min ?? 100)
    : (cropDb.kebutuhanCurahHujan?.min ?? 100);
  const rainMax = rainCriterion
    ? (rainCriterion.s3_max ?? rainCriterion.s2_max ?? rainCriterion.s1_max ?? 300)
    : (cropDb.kebutuhanCurahHujan?.max ?? 300);

  const dailyOptimalMin = rainMin / 30;
  const dailyOptimalMax = rainMax / 30;

  return forecast14Hari.map((day) => {
    let weatherScore = 100;

    if (day.temperature_2m_mean < tempMin) {
      weatherScore -= 30;
    } else if (day.temperature_2m_mean > tempMax) {
      weatherScore -= 20;
    } else if (day.temperature_2m_mean < tempIdealMin || day.temperature_2m_mean > tempIdealMax) {
      weatherScore -= 10;
    }

    if (day.precipitation_sum === 0 && dailyOptimalMin > 2) {
      weatherScore -= 25;
    } else if (day.precipitation_sum > dailyOptimalMax * 3) {
      weatherScore -= 40;
    } else if (day.precipitation_sum > dailyOptimalMax * 1.5) {
      weatherScore -= 15;
    }

    weatherScore = Math.max(0, weatherScore);

    const combinedScore = Math.round(weatherScore * 0.4 + landScore * 0.6);

    let status: PlantingDayEvaluation['status'] = 'optimal';
    if (combinedScore < 60) status = 'hindari';
    else if (combinedScore < 85) status = 'kurang-optimal';

    return {
      date: day.date,
      score: combinedScore,
      weatherScore,
      landScore,
      status,
      temp: day.temperature_2m_mean,
      rain: day.precipitation_sum,
    };
  });
}
