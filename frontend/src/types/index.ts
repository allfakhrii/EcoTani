export type SuitabilityRating = 'S1' | 'S2' | 'S3' | 'N';

export interface KriteriaTanaman {
  id: string;
  tanaman_id: string;
  parameter: string; // e.g. 'Suhu', 'Curah Hujan', 'pH', 'Slope'
  s1_min: number | null;
  s1_max: number | null;
  s2_min: number | null;
  s2_max: number | null;
  s3_min: number | null;
  s3_max: number | null;
  s1_text: string[] | string | null;
  s2_text: string[] | string | null;
  s3_text: string[] | string | null;
  created_at?: string;
}

export interface Tanaman {
  id: string;
  nama: string;
  nama_latin: string | null;
  kategori: string | null;
  siklus_tanam_days: number | null;
  harga_pasar?: number | null;
  hargaPasar?: { min: number; max: number };
  created_at?: string;
}

export interface TanamanWithKriteria extends Tanaman {
  kriteria_tanaman?: KriteriaTanaman[];
  kebutuhanSuhu?: { min: number; max: number };
  kebutuhanCurahHujan?: { min: number; max: number };
  kebutuhanKetinggian?: { min: number; max: number };
  tanahCocok?: string[];
  drainaseCocok?: string;
  potensiHasil?: { min: number; max: number };
}

export type TipeDrainase =
  | 'Sangat Terhambat'
  | 'Terhambat'
  | 'Agak Terhambat'
  | 'Agak Baik'
  | 'Baik'
  | 'Agak Cepat'
  | 'Cepat';

export type JenisTanah = 'Humus' | 'Lempung' | 'Pasir' | 'Gambut';
export type StatusLahan = 'kosong' | 'sedang-ditanam' | 'siap-panen';

export interface Lahan {
  id: string;
  nama: string;
  luas: number; // m²
  koordinat: [number, number][]; // Polygon coordinates [[lat, lng], ...]
  centroid: [number, number]; // [lat, lng]
  ketinggian: number; // mdpl
  curahHujan: number; // mm/bulan
  suhu: number; // °C
  tipeDrainase: TipeDrainase;
  jenisTanah: JenisTanah;
  riwayatHama: 'Ada' | 'Tidak';
  pH?: number;
  slope?: number;
  clay?: number;
  sand?: number;
  cec?: number;
  status: StatusLahan;
  tanaman_id?: string;
  varietasDitanam?: string;
  tanggalTanam?: string;
  kebutuhanAirDaily?: number; // liter / m² / hari
  estimasiPanenDate?: string;
  catatanMitigasi?: string;
  created_at?: string;
}

export interface RiwayatPanen {
  id: string;
  lahanId: string;
  namaLahan: string;
  varietas: string;
  tanggalPanen: string;
  statusHasil: 'sukses' | 'gagal' | 'sebagian';
  beratPanen: number; // kg
  pendapatanEstimasi: number; // Rupiah
  created_at?: string;
}

export interface EvaluationDetail {
  parameter: string;
  label: string;
  actual: string;
  ideal: string;
  rating: SuitabilityRating;
}

export interface HasilEvaluasi {
  layak: boolean;
  skor: number; // 0 - 100
  skorPotensial?: number; // 0 - 100 after mitigation
  kendala: string[];
  siklusPemupukan: string[];
  kebutuhanAirDaily: number; // liter / m² / hari
  saranMitigasi: string;
  details?: EvaluationDetail[];
}

export interface PlantingDayForecast {
  date: string;
  temperature_2m_mean: number;
  precipitation_sum: number;
}

export interface PlantingDayEvaluation {
  date: string;
  score: number;
  weatherScore: number;
  landScore: number;
  status: 'optimal' | 'kurang-optimal' | 'hindari';
  temp: number;
  rain: number;
}

export interface ClimateScenario {
  id: number;
  nama_skenario: string;
  delta_suhu: number;
  delta_curah_hujan_persen: number;
  deskripsi: string;
}

export interface ClimateInsight {
  lahan_id: string;
  avg_precipitation_early_period: number | string;
  avg_precipitation_recent_period: number | string;
  precipitation_change_percent: number | string;
  extreme_heat_days_early_period: number;
  extreme_heat_days_recent_period: number;
  extreme_heat_change_percent: number | string;
  calculated_at: string;
}

export interface ActivityLog {
  id: string;
  land_id: string;
  activity_name: string;
  is_completed: boolean;
  created_at: string;
}

export interface StressTestResultRow {
  id: string;
  lahan_id: string;
  scenario_id: number;
  skor_normal: number;
  skor_skenario: number;
  status_kelayakan_skenario: string;
  user_aware_of_climate_risk: boolean;
  keputusan_user: 'tetap_tanam' | 'pilih_alternatif' | null;
  created_at: string;
}

export interface TimelineItem {
  id: string;
  type: 'lahan_baru' | 'anomali' | 'panen' | 'checklist' | 'analisis';
  lahan_id: string;
  lahan_name: string;
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'success';
}

export interface LiveWeatherSummary {
  suhu: number;
  curahHujan: number;
  currentTemp?: number;
  weatherDesc?: string;
}

export interface DetailedLandWarning {
  id: string;
  type: 'hujan' | 'suhu' | 'angin' | 'kekeringan';
  title: string;
  badge: string;
  iconName: 'CloudRain' | 'ThermometerSun' | 'Wind' | 'Droplets' | 'AlertTriangle';
  description: string;
  impact: string;
  recommendations: string[];
}

export interface SoilElevationResponse {
  ketinggian: number;
  suhu: number;
  curahHujan: number;
  pHFloat: number;
  pHLabel: string;
  jenisTanah: JenisTanah;
  clay: number;
  sand: number;
  cec: number;
  slopeLabel: string;
  slopePct: string;
  autoDetected: {
    elevation: boolean;
    soil: boolean;
    ph: boolean;
    slope: boolean;
  };
}
