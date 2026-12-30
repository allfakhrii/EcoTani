import {
  ActivityLog,
  ClimateInsight,
  Lahan,
  RiwayatPanen,
  StressTestResultRow,
  TimelineItem,
} from '@/types';

export interface ClimateDailyInput {
  time: string[];
  temperature_2m_max: (number | null | undefined)[];
  precipitation_sum: (number | null | undefined)[];
}

/**
 * Mengagregasi data iklim harian Open-Meteo (1996-2025) menjadi perbandingan
 * dua periode 15 tahun (baseline 1996-2010 vs terkini 2011-2025).
 */
export function aggregateClimateInsight(
  lahanId: string,
  daily: ClimateDailyInput,
  extremeTempThreshold: number = 33
): ClimateInsight {
  const { time, temperature_2m_max, precipitation_sum } = daily;
  const annualData: Record<number, { precipitation: number; extremeHeatDays: number }> = {};

  for (let i = 0; i < time.length; i++) {
    const year = parseInt(time[i].split('-')[0], 10);
    if (year >= 1996 && year <= 2025) {
      if (!annualData[year]) {
        annualData[year] = { precipitation: 0, extremeHeatDays: 0 };
      }

      const rain = precipitation_sum[i] || 0;
      const maxT = temperature_2m_max[i] || 0;

      annualData[year].precipitation += rain;
      if (maxT > extremeTempThreshold) {
        annualData[year].extremeHeatDays += 1;
      }
    }
  }

  let earlyPrecipSum = 0;
  let earlyHeatSum = 0;
  let earlyCount = 0;

  let recentPrecipSum = 0;
  let recentHeatSum = 0;
  let recentCount = 0;

  for (let year = 1996; year <= 2010; year++) {
    if (annualData[year]) {
      earlyPrecipSum += annualData[year].precipitation;
      earlyHeatSum += annualData[year].extremeHeatDays;
      earlyCount++;
    }
  }

  for (let year = 2011; year <= 2025; year++) {
    if (annualData[year]) {
      recentPrecipSum += annualData[year].precipitation;
      recentHeatSum += annualData[year].extremeHeatDays;
      recentCount++;
    }
  }

  const avgPrecipEarly = earlyCount > 0 ? earlyPrecipSum / earlyCount : 0;
  const avgPrecipRecent = recentCount > 0 ? recentPrecipSum / recentCount : 0;
  const precipChange = avgPrecipEarly > 0 ? ((avgPrecipRecent - avgPrecipEarly) / avgPrecipEarly) * 100 : 0;

  const avgHeatEarly = earlyCount > 0 ? earlyHeatSum / earlyCount : 0;
  const avgHeatRecent = recentCount > 0 ? recentHeatSum / recentCount : 0;
  const heatChange =
    avgHeatEarly > 0 ? ((avgHeatRecent - avgHeatEarly) / avgHeatEarly) * 100 : avgHeatRecent > 0 ? 100 : 0;

  return {
    lahan_id: lahanId,
    avg_precipitation_early_period: avgPrecipEarly,
    avg_precipitation_recent_period: avgPrecipRecent,
    precipitation_change_percent: precipChange,
    extreme_heat_days_early_period: Math.round(avgHeatEarly),
    extreme_heat_days_recent_period: Math.round(avgHeatRecent),
    extreme_heat_change_percent: heatChange,
    calculated_at: new Date().toISOString(),
  };
}

/**
 * Menghasilkan narasi ringkasan tren perubahan iklim wilayah (rule-based template).
 */
export function generateClimateNarration(
  insight: Pick<ClimateInsight, 'precipitation_change_percent' | 'extreme_heat_change_percent'>
): string {
  const pDiff = Number(insight.precipitation_change_percent);
  const hDiff = Number(insight.extreme_heat_change_percent);

  let rainTrendText = '';
  let rainImplication = '';
  if (pDiff > 5) {
    rainTrendText = `peningkatan curah hujan tahunan sebesar ${Math.abs(Math.round(pDiff))}%`;
    rainImplication =
      'tingkatkan kewaspadaan risiko banjir/genangan terutama di musim hujan, pastikan sistem drainase lahan berfungsi optimal';
  } else if (pDiff < -5) {
    rainTrendText = `penurunan curah hujan tahunan sebesar ${Math.abs(Math.round(pDiff))}%`;
    rainImplication =
      'tingkatkan kewaspadaan terhadap risiko kekeringan dan penurunan suplai air, pertimbangkan manajemen penyimpanan air';
  } else {
    rainTrendText = 'curah hujan tahunan yang cenderung stabil';
    rainImplication = 'pola curah hujan terpantau stabil seperti tahun-tahun sebelumnya';
  }

  let heatTrendText = '';
  let heatImplication = '';
  if (hDiff > 5) {
    heatTrendText = `bertambah ${Math.abs(Math.round(hDiff))}% dari baseline`;
    heatImplication = 'risiko heat stress pada tanaman relatif meningkat';
  } else if (hDiff < -5) {
    heatTrendText = `berkurang ${Math.abs(Math.round(hDiff))}% dari baseline`;
    heatImplication = 'risiko heat stress pada tanaman relatif menurun';
  } else {
    heatTrendText = 'cenderung stabil dari baseline';
    heatImplication = 'risiko heat stress pada tanaman relatif stabil';
  }

  return `Wilayah ini menunjukkan ${rainTrendText} dibanding rata-rata periode 1996-2010 — ${rainImplication}. Di sisi lain, hari dengan suhu ekstrem (>33°C) ${heatTrendText}, mengindikasikan ${heatImplication}.`;
}

/**
 * Menggabungkan riwayat lahan, anomali cuaca, panen, checklist, dan stress test
 * menjadi linimasa aktivitas yang terurut dari terbaru.
 */
export function generateTimelineItems(params: {
  lahans: Lahan[];
  panens: RiwayatPanen[];
  allActivityLogs: ActivityLog[];
  allStressTests: StressTestResultRow[];
}): TimelineItem[] {
  const { lahans, panens, allActivityLogs, allStressTests } = params;
  const items: TimelineItem[] = [];

  lahans.forEach((l) => {
    const timestamp =
      l.created_at || (l.tanggalTanam ? new Date(l.tanggalTanam).toISOString() : new Date().toISOString());
    items.push({
      id: `lahan_baru_${l.id}`,
      type: 'lahan_baru',
      lahan_id: l.id,
      lahan_name: l.nama,
      message: l.varietasDitanam
        ? `${l.nama} ditambahkan — ${l.varietasDitanam} mulai ditanam`
        : `${l.nama} ditambahkan — siap untuk ditanami`,
      timestamp,
      severity: 'info',
    });

    const isExtreme = l.status === 'sedang-ditanam' && l.ketinggian > 800 && l.curahHujan > 250;
    if (isExtreme) {
      items.push({
        id: `anomali_${l.id}`,
        type: 'anomali',
        lahan_id: l.id,
        lahan_name: l.nama,
        message: `Anomali cuaca terdeteksi di ${l.nama}`,
        timestamp: l.tanggalTanam ? new Date(l.tanggalTanam).toISOString() : timestamp,
        severity: 'warning',
      });
    }
  });

  panens.forEach((p) => {
    const timestamp =
      p.created_at || (p.tanggalPanen ? new Date(p.tanggalPanen).toISOString() : new Date().toISOString());
    let statusStr = 'Selesai';
    if (p.statusHasil === 'gagal') statusStr = 'Gagal';
    else if (p.statusHasil === 'sebagian') statusStr = 'Sebagian';

    items.push({
      id: `panen_${p.id}`,
      type: 'panen',
      lahan_id: p.lahanId,
      lahan_name: p.namaLahan,
      message: `Panen ${p.varietas} di ${p.namaLahan} selesai — ${p.beratPanen} kg, kualitas ${statusStr}`,
      timestamp,
      severity: 'success',
    });
  });

  const completedLogsByLandAndDate: Record<
    string,
    Record<string, { logs: ActivityLog[]; maxTime: string }>
  > = {};

  allActivityLogs.forEach((log) => {
    if (!log.is_completed) return;
    const landId = log.land_id;
    const dateStr = new Date(log.created_at).toISOString().split('T')[0];

    if (!completedLogsByLandAndDate[landId]) {
      completedLogsByLandAndDate[landId] = {};
    }
    if (!completedLogsByLandAndDate[landId][dateStr]) {
      completedLogsByLandAndDate[landId][dateStr] = { logs: [], maxTime: log.created_at };
    }

    completedLogsByLandAndDate[landId][dateStr].logs.push(log);
    if (new Date(log.created_at) > new Date(completedLogsByLandAndDate[landId][dateStr].maxTime)) {
      completedLogsByLandAndDate[landId][dateStr].maxTime = log.created_at;
    }
  });

  Object.entries(completedLogsByLandAndDate).forEach(([landId, dates]) => {
    const land = lahans.find((l) => l.id === landId);
    if (!land) return;

    const isExtremeWeather = land.ketinggian > 800 && land.curahHujan > 250;
    const requiredItems = isExtremeWeather
      ? [
          'Buka katup drainase sawah',
          'Pemangkasan daun terbawah',
          'Semprotkan fungisida organik',
          'Monitor tanggul bedengan',
        ]
      : ['Irigasi Harian Terjadwal', 'Pembersihan Parit', 'Pengecekan Mulsa Lahan'];

    Object.entries(dates).forEach(([dateStr, data]) => {
      const completedRequired = requiredItems.filter((item) =>
        data.logs.some((log) => log.activity_name === item)
      ).length;

      if (completedRequired === requiredItems.length) {
        items.push({
          id: `checklist_${landId}_${dateStr}`,
          type: 'checklist',
          lahan_id: landId,
          lahan_name: land.nama,
          message: `Checklist mitigasi ${land.nama} diselesaikan`,
          timestamp: data.maxTime,
          severity: 'success',
        });
      }
    });
  });

  allStressTests.forEach((test) => {
    const landName = lahans.find((l) => l.id === test.lahan_id)?.nama || 'Lahan';
    items.push({
      id: `analisis_${test.id}`,
      type: 'analisis',
      lahan_id: test.lahan_id,
      lahan_name: landName,
      message: `Analisis kelayakan ${landName} selesai — Skor: ${Math.round(test.skor_skenario)}%`,
      timestamp: test.created_at,
      severity: test.skor_skenario >= 75 ? 'success' : test.skor_skenario >= 50 ? 'info' : 'warning',
    });
  });

  return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
