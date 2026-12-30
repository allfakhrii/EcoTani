'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CloudLightning } from 'lucide-react';
import { checkWeatherAnomaly } from '@/lib/agro/anomalyDetection';
import { fetchEwsForecast3Days } from '@/services/geospatialService';
import { Lahan } from '@/types';

export default function EarlyWarning({ lahans }: { lahans: Lahan[] }) {
  const [warning, setWarning] = useState<{ message: string; date: string } | null>(null);

  const targetLahan = lahans[0];
  const lat = targetLahan?.centroid?.[0];
  const lng = targetLahan?.centroid?.[1];
  const targetLahanName = targetLahan?.nama;

  useEffect(() => {
    if (lat === undefined || lng === undefined || !targetLahanName) return;

    const controller = new AbortController();
    fetchEwsForecast3Days(lat, lng, controller.signal)
      .then((daily) => {
        if (!daily) return;
        for (let i = 0; i < daily.time.length; i++) {
          const date = daily.time[i];
          const rain = daily.precipitation_sum[i];
          const temp = daily.temperature_2m_max[i];
          const wind = daily.windspeed_10m_max[i];

          const check = checkWeatherAnomaly(rain, temp, wind, targetLahanName);
          if (check.isAnomaly) {
            setWarning({ message: check.message, date });
            return;
          }
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          console.warn(
            'Gagal memuat data cuaca untuk peringatan dini:',
            error instanceof Error ? error.message : error
          );
        }
      });

    return () => controller.abort();
  }, [lat, lng, targetLahanName]);

  if (!warning) return null;

  return (
    <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-4 mb-6 flex items-start gap-4 animate-pulse">
      <div className="bg-red-500/20 p-3 rounded-full shrink-0 mt-1">
        <AlertTriangle className="w-6 h-6 text-red-500" />
      </div>
      <div>
        <h3 className="text-red-400 font-bold text-lg uppercase tracking-wider flex items-center gap-2">
          <CloudLightning className="w-5 h-5" />
          Peringatan Dini Cuaca Ekstrem
        </h3>
        <p className="text-white mt-1 font-medium leading-relaxed">{warning.message}</p>
        <span className="inline-block mt-2 text-xs font-bold px-3 py-1 bg-red-500/20 text-red-300 rounded-full">
          Prediksi Tanggal: {warning.date}
        </span>
      </div>
    </div>
  );
}
