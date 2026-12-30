import { DetailedLandWarning, Lahan, LiveWeatherSummary } from '@/types';

export interface AnomalyResult {
  isAnomaly: boolean;
  type: 'Hujan Ekstrem' | 'Suhu Panas Ekstrem' | 'Angin Kencang' | null;
  value: number;
  message: string;
}

/**
 * Deteksi anomali cuaca harian berbasis ambang batas (sinkron dengan Edge Function EWS).
 */
export function checkWeatherAnomaly(
  rain: number,
  temp: number,
  wind: number,
  lahanNama: string
): AnomalyResult {
  if (rain > 50) {
    return {
      isAnomaly: true,
      type: 'Hujan Ekstrem',
      value: rain,
      message: `Peringatan Curah Hujan Ekstrem (${rain} mm) terdeteksi pada lahan ${lahanNama}. Risiko banjir/genangan tinggi! Segera siapkan sistem drainase darurat.`,
    };
  }
  if (temp > 36) {
    return {
      isAnomaly: true,
      type: 'Suhu Panas Ekstrem',
      value: temp,
      message: `Peringatan Suhu Panas Ekstrem (${temp}°C) terdeteksi pada lahan ${lahanNama}. Risiko kekeringan! Siapkan suplai air tambahan.`,
    };
  }
  if (wind > 30) {
    return {
      isAnomaly: true,
      type: 'Angin Kencang',
      value: wind,
      message: `Peringatan Angin Kencang (${wind} km/h) terdeteksi pada lahan ${lahanNama}. Waspada kerusakan tanaman tinggi.`,
    };
  }
  return {
    isAnomaly: false,
    type: null,
    value: 0,
    message: '',
  };
}

/**
 * Mengevaluasi daftar peringatan cuaca detail & rekomendasi taktis per lahan.
 */
export function evaluateDetailedLandWarnings(
  lahan: Lahan | null | undefined,
  weatherData?: LiveWeatherSummary | null
): DetailedLandWarning[] {
  const warnings: DetailedLandWarning[] = [];
  if (!lahan) return warnings;

  const temp = weatherData?.currentTemp ?? weatherData?.suhu ?? lahan.suhu;
  const rain = weatherData?.curahHujan ?? lahan.curahHujan;

  if (rain > 250) {
    warnings.push({
      id: `hujan_${lahan.id}`,
      type: 'hujan',
      title: 'Peringatan Hujan Deras & Curah Hujan Ekstrem',
      badge: 'Hujan Deras',
      iconName: 'CloudRain',
      description: `Curah hujan terpantau sangat tinggi (${rain} mm/bln) pada lahan ini.`,
      impact:
        'Risiko tinggi genangan air di parit bedengan, pencucian nutrisi pupuk tanah, dan kebusukan sistem perakaran.',
      recommendations: [
        'Buka katup drainase sawah',
        'Pemangkasan daun terbawah',
        'Semprotkan fungisida organik',
        'Monitor tanggul bedengan',
      ],
    });
  }

  if (temp > 35) {
    warnings.push({
      id: `suhu_${lahan.id}`,
      type: 'suhu',
      title: 'Peringatan Suhu Panas Ekstrem',
      badge: 'Suhu Panas',
      iconName: 'ThermometerSun',
      description: `Suhu udara mencapai ${temp}°C, melampaui rentang ambang ideal pertumbuhan.`,
      impact:
        'Memicu stres penguapan (transpirasi berlebih), kelayuan daun dini, serta kegagalan pembentukan bunga dan buah.',
      recommendations: [
        'Irigasi Tambahan Pagi & Sore',
        'Pemasangan Mulsa Penutup Tanah',
        'Aplikasi Pupuk Daun Antistres',
      ],
    });
  }

  if (lahan.ketinggian > 800 && rain > 250) {
    warnings.push({
      id: `angin_${lahan.id}`,
      type: 'angin',
      title: 'Peringatan Angin Kencang & Dataran Tinggi',
      badge: 'Angin Kencang',
      iconName: 'Wind',
      description: `Ketinggian lahan (${lahan.ketinggian} mdpl) disertai curah hujan ekstrem (${rain} mm/bln) membuat area ini sangat rentan terpaan angin kencang dan cuaca ekstrem.`,
      impact:
        'Risiko tanaman roboh/patah pada masa pembentukan buah, mulsa plastik terkelupas, serta cepatnya penyebaran jamur.',
      recommendations: [
        'Pasang tiang penyangga (lanjaran/anjir)',
        'Kencangkan paku mulsa plastik bedengan',
        'Periksa pH tanah dari erosi lelehan air',
      ],
    });
  }

  return warnings;
}
