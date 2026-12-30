'use client';

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CloudRain,
  Droplets,
  RefreshCw,
  ThermometerSun,
  TrendingUp,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import KalenderTanam from '@/components/KalenderTanam';
import { evaluateDetailedLandWarnings } from '@/lib/agro/anomalyDetection';
import { generateClimateNarration } from '@/lib/agro/climateInsight';
import {
  ClimateInsight,
  Lahan,
  LiveWeatherSummary,
  TanamanWithKriteria,
} from '@/types';

interface MonitoringViewProps {
  selectedLahan: Lahan;
  cropsList: TanamanWithKriteria[];
  liveWeather: LiveWeatherSummary | null;
  innerTab: 'overview' | 'weather' | 'checklist';
  setInnerTab: (tab: 'overview' | 'weather' | 'checklist') => void;
  climateInsight: ClimateInsight | null;
  climateLoading: boolean;
  climateError: string;
  onRefreshClimateInsight: (lahanId: string) => void;
  checkedActivities: Record<string, boolean>;
  onToggleActivity: (activityName: string, isChecked: boolean) => void;
  onBackToDashboard: () => void;
  onStartHarvest: () => void;
}

const MOCK_TREND_DATA = [
  { name: 'Sen', kelembapan: 75, suhu: 24.2 },
  { name: 'Sel', kelembapan: 78, suhu: 24.8 },
  { name: 'Rab', kelembapan: 76, suhu: 25.1 },
  { name: 'Kam', kelembapan: 82, suhu: 23.5 },
  { name: 'Jum', kelembapan: 79, suhu: 24.0 },
  { name: 'Sab', kelembapan: 77, suhu: 24.5 },
  { name: 'Min', kelembapan: 78, suhu: 25.0 },
];

export default function MonitoringView({
  selectedLahan,
  cropsList,
  liveWeather,
  innerTab,
  setInnerTab,
  climateInsight,
  climateLoading,
  climateError,
  onRefreshClimateInsight,
  checkedActivities,
  onToggleActivity,
  onBackToDashboard,
  onStartHarvest,
}: MonitoringViewProps) {
  const detailedWarnings = evaluateDetailedLandWarnings(selectedLahan, liveWeather);
  const isExtremeWeather = detailedWarnings.length > 0;

  const requiredItems = isExtremeWeather
    ? [
        'Buka katup drainase sawah',
        'Pemangkasan daun terbawah',
        'Semprotkan fungisida organik',
        'Monitor tanggul bedengan',
      ]
    : ['Irigasi Harian Terjadwal', 'Pembersihan Parit', 'Pengecekan Mulsa Lahan'];

  const completedCount = requiredItems.filter((item) => checkedActivities[item]).length;
  const progressPercent =
    requiredItems.length > 0 ? Math.round((completedCount / requiredItems.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#050505] py-12 px-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-4xl mx-auto bg-gradient-to-br from-white/10 to-white/[0.02] backdrop-blur-2xl border border-white/10 rounded-[32px] p-6 md:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative z-10">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 px-4 py-2 rounded-full transition-all mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Dashboard</span>
        </button>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Sedang Ditanam
              </span>
              {isExtremeWeather && (
                <button
                  onClick={() => setInnerTab('checklist')}
                  className="bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 rounded-full px-3.5 py-1.5 flex items-center gap-1.5 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span>
                    Peringatan:{' '}
                    {detailedWarnings.length === 1
                      ? detailedWarnings[0].badge
                      : detailedWarnings.length === 2
                        ? `${detailedWarnings[0].badge} & ${detailedWarnings[1].badge}`
                        : `${detailedWarnings.length} Anomali Cuaca`}{' '}
                    (Lihat Checklist)
                  </span>
                </button>
              )}
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              {selectedLahan.nama}
            </h2>
            <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1.5 flex-wrap">
              <span>Varietas:</span>{' '}
              <strong className="text-white font-semibold">{selectedLahan.varietasDitanam}</strong>
              <span className="text-white/20">•</span>
              <span>Tanggal Tanam:</span>{' '}
              <strong className="text-white font-semibold">
                {selectedLahan.tanggalTanam || 'Tidak tersedia'}
              </strong>
            </p>
          </div>
        </div>

        {/* Inner Tabs */}
        <div className="inline-flex bg-white/5 backdrop-blur-md border border-white/10 rounded-full p-1.5 mb-8 overflow-x-auto no-scrollbar max-w-full">
          <button
            onClick={() => setInnerTab('overview')}
            className={`py-2 px-5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              innerTab === 'overview'
                ? 'bg-white text-black shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Overview Lahan
          </button>
          <button
            onClick={() => setInnerTab('weather')}
            className={`py-2 px-5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              innerTab === 'weather'
                ? 'bg-white text-black shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Pemantauan Iklim & Cuaca
          </button>
          <button
            onClick={() => setInnerTab('checklist')}
            className={`py-2 px-5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              innerTab === 'checklist'
                ? 'bg-white text-black shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Checklist Pemeliharaan
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {innerTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white/5 backdrop-blur-md border border-white/5 p-5 rounded-2xl flex flex-col justify-between group hover:bg-white/10 transition-colors shadow-lg">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                    Sensor Kelembapan
                  </span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <strong className="text-3xl font-extrabold text-white tracking-tight">78%</strong>
                    <span className="text-[9px] text-emerald-400 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Optimal
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-gray-400 mt-4 leading-relaxed">
                  Kondisi media tanam optimal untuk perakaran.
                </p>
              </div>

              <div className="bg-white/5 backdrop-blur-md border border-white/5 p-5 rounded-2xl flex flex-col justify-between group hover:bg-white/10 transition-colors shadow-lg">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                    Suhu & Cuaca
                  </span>
                  <div className="flex items-center gap-2 mt-2">
                    <CloudRain className="w-5 h-5 text-blue-400 shrink-0" />
                    <strong className="text-2xl font-extrabold text-white tracking-tight">
                      {liveWeather ? `${liveWeather.currentTemp}°C` : '24°C'}
                    </strong>
                    <span className="text-[10px] text-gray-400 font-medium">
                      ({liveWeather ? liveWeather.weatherDesc : 'Hujan Ringan'})
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-gray-400 mt-4 leading-relaxed">
                  Suhu rata-rata harian terpantau stabil.
                </p>
              </div>

              <div className="bg-white/5 backdrop-blur-md border border-white/5 p-5 rounded-2xl flex flex-col justify-between group hover:bg-white/10 transition-colors shadow-lg">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                    Proyeksi Panen
                  </span>
                  <div className="mt-2">
                    <strong className="text-lg font-bold text-amber-400 tracking-tight block truncate">
                      {selectedLahan.estimasiPanenDate}
                    </strong>
                  </div>
                </div>
                <div className="mt-4 pt-2 border-t border-white/5 flex justify-between items-center text-[10px] text-gray-400">
                  <span>Mulai Tanam:</span>
                  <span className="font-semibold text-white">
                    {selectedLahan.tanggalTanam || 'Tidak tersedia'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-[24px] p-5 md:p-6 shadow-xl">
              <h3 className="font-bold text-white text-sm mb-5 flex items-center gap-2 border-b border-white/5 pb-3">
                <Activity className="w-4.5 h-4.5 text-primary" />
                <span>Tren Sensor Lahan (7 Hari Terakhir)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-gray-400 block">
                    Status Kelembapan Lahan (%)
                  </span>
                  <div className="bg-black/30 border border-white/5 rounded-2xl p-3">
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart
                        data={MOCK_TREND_DATA}
                        margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.03)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          domain={[60, 100]}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#09090b',
                            borderColor: 'rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                          }}
                          labelStyle={{ color: '#a1a1aa', fontWeight: 'bold', fontSize: '11px' }}
                          itemStyle={{ color: '#10b981', fontSize: '12px' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="kelembapan"
                          name="Kelembapan"
                          stroke="#10b981"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorMoisture)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-semibold text-gray-400 block">Suhu Udara (°C)</span>
                  <div className="bg-black/30 border border-white/5 rounded-2xl p-3">
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart
                        data={MOCK_TREND_DATA}
                        margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f5a623" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#f5a623" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.03)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          domain={[15, 35]}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#09090b',
                            borderColor: 'rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                          }}
                          labelStyle={{ color: '#a1a1aa', fontWeight: 'bold', fontSize: '11px' }}
                          itemStyle={{ color: '#f5a623', fontSize: '12px' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="suhu"
                          name="Suhu"
                          stroke="#f5a623"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorTemp)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {detailedWarnings.length > 0 && (
              <div className="bg-gradient-to-br from-red-500/15 via-red-500/5 to-black/40 border border-red-500/30 rounded-[28px] p-6 md:p-7 text-xs shadow-2xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-red-500/20 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 bg-red-500/20 rounded-2xl text-red-400 border border-red-500/30 shrink-0 animate-pulse">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-400 block mb-0.5">
                        Peringatan Cuaca Ekstrem
                      </span>
                      <h4 className="font-extrabold text-white text-base md:text-lg tracking-tight">
                        {detailedWarnings.length === 1
                          ? detailedWarnings[0].title
                          : `Terdapat ${detailedWarnings.length} Peringatan Cuaca Terdeteksi`}
                      </h4>
                    </div>
                  </div>
                  <button
                    onClick={() => setInnerTab('checklist')}
                    className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer shadow-lg hover:shadow-red-500/20 self-start sm:self-auto"
                  >
                    Lihat Checklist
                  </button>
                </div>

                <div className="space-y-3.5 pt-1">
                  {detailedWarnings.map((warn) => {
                    const IconComp =
                      warn.iconName === 'CloudRain'
                        ? CloudRain
                        : warn.iconName === 'ThermometerSun'
                          ? ThermometerSun
                          : warn.iconName === 'Wind'
                            ? Wind
                            : warn.iconName === 'Droplets'
                              ? Droplets
                              : AlertTriangle;

                    return (
                      <div
                        key={warn.id}
                        className="flex items-start gap-4 bg-black/40 border border-white/10 p-4 md:p-5 rounded-2xl transition-all hover:border-red-500/30"
                      >
                        <div className="p-2.5 bg-red-500/15 rounded-xl text-red-400 border border-red-500/25 shrink-0 mt-0.5 flex items-center justify-center">
                          <IconComp className="w-4.5 h-4.5" />
                        </div>
                        <div className="space-y-1">
                          <h5 className="font-bold text-white text-sm tracking-tight">
                            {warn.title}
                          </h5>
                          <p className="text-gray-300 text-xs leading-relaxed">
                            {warn.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedLahan.catatanMitigasi && (
              <div className="bg-white/5 border border-white/5 rounded-[24px] p-5 md:p-6 shadow-xl">
                <h4 className="font-bold text-white mb-3 text-xs uppercase tracking-widest text-gray-400 border-b border-white/5 pb-2">
                  Panduan Umum Perawatan
                </h4>
                <p className="text-xs text-gray-300 whitespace-pre-line leading-relaxed">
                  {selectedLahan.catatanMitigasi}
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WEATHER & CLIMATE */}
        {innerTab === 'weather' && (
          <div className="space-y-6">
            <KalenderTanam savedLahans={[selectedLahan]} cropsDbList={cropsList} />

            <div className="bg-white/5 border border-white/10 rounded-[24px] p-5 md:p-6 shadow-xl space-y-5">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <TrendingUp className="w-4.5 h-4.5 text-primary" />
                  <span>Insight Iklim Wilayah (30 Tahun Baseline)</span>
                </h3>

                <div className="relative group">
                  <button
                    onClick={() => onRefreshClimateInsight(selectedLahan.id)}
                    disabled={climateLoading}
                    className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-colors flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${climateLoading ? 'animate-spin' : ''}`} />
                    <span>Perbarui</span>
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-64 p-3 bg-bg-dark border border-border-medium text-[10px] text-text-muted rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 leading-relaxed font-normal">
                    Data diperbarui otomatis secara berkala. Klik untuk memuat ulang secara manual jika diperlukan.
                  </div>
                </div>
              </div>

              {climateLoading ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-20 bg-white/5 rounded-2xl"></div>
                  <div className="h-10 bg-white/5 rounded-xl w-3/4"></div>
                </div>
              ) : climateError ? (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  {climateError}
                </div>
              ) : climateInsight ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-black/20 border border-white/5 p-4 rounded-2xl flex flex-col justify-between">
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                        Rata-rata Curah Hujan
                      </span>
                      <div className="flex items-baseline gap-2 mt-2">
                        <strong className="text-xl font-extrabold text-white tracking-tight">
                          {Math.round(Number(climateInsight.avg_precipitation_recent_period))} mm/thn
                        </strong>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                            Number(climateInsight.precipitation_change_percent) > 0
                              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                              : Number(climateInsight.precipitation_change_percent) < 0
                                ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                                : 'text-gray-400 bg-gray-500/10 border-gray-500/20'
                          }`}
                        >
                          {Number(climateInsight.precipitation_change_percent) > 0 ? '▲' : '▼'}{' '}
                          {Math.abs(Math.round(Number(climateInsight.precipitation_change_percent)))}%
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                        Periode <span className="text-white font-semibold">2011-2025 (terkini)</span>{' '}
                        vs <span className="text-white font-semibold">1996-2010 (baseline)</span>:{' '}
                        {Math.round(Number(climateInsight.avg_precipitation_early_period))} mm/thn.
                      </p>
                    </div>

                    <div className="bg-black/20 border border-white/5 p-4 rounded-2xl flex flex-col justify-between">
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">
                        Hari Suhu Ekstrem (&gt;33°C)
                      </span>
                      <div className="flex items-baseline gap-2 mt-2">
                        <strong className="text-xl font-extrabold text-white tracking-tight">
                          {climateInsight.extreme_heat_days_recent_period} hari/thn
                        </strong>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                            Number(climateInsight.extreme_heat_change_percent) > 0
                              ? 'text-red-400 bg-red-500/10 border-red-500/20'
                              : Number(climateInsight.extreme_heat_change_percent) < 0
                                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                                : 'text-gray-400 bg-gray-500/10 border-gray-500/20'
                          }`}
                        >
                          {Number(climateInsight.extreme_heat_change_percent) > 0 ? '▲' : '▼'}{' '}
                          {Math.abs(Math.round(Number(climateInsight.extreme_heat_change_percent)))}%
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                        Periode <span className="text-white font-semibold">2011-2025 (terkini)</span>{' '}
                        vs <span className="text-white font-semibold">1996-2010 (baseline)</span>:{' '}
                        {climateInsight.extreme_heat_days_early_period} hari/thn.
                      </p>
                    </div>
                  </div>

                  <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-xs text-primary-light">
                    <p className="leading-relaxed">{generateClimateNarration(climateInsight)}</p>
                  </div>

                  <p className="text-[9px] text-gray-500 italic">
                    * Data diolah dari model reanalysis iklim global (Open-Meteo Climate API), disajikan sebagai indikasi tren jangka panjang. Terakhir dianalisis:{' '}
                    {new Date(climateInsight.calculated_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    .
                  </p>
                </div>
              ) : (
                <div className="text-xs text-gray-400 bg-white/5 rounded-xl p-4 text-center">
                  Data insight iklim belum tersedia untuk lokasi ini.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CHECKLIST PEMELIHARAAN */}
        {innerTab === 'checklist' && (
          <div className="space-y-6">
            <div className="bg-white/5 border border-white/5 rounded-[24px] p-5 md:p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-white/5">
                <h3 className="font-bold text-white text-sm flex items-center gap-2 flex-wrap">
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${isExtremeWeather ? 'text-red-500' : 'text-primary'}`}
                  />
                  {isExtremeWeather && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 font-bold uppercase tracking-wider animate-pulse shrink-0 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-red-400 shrink-0" />
                      Prioritas Mendesak
                    </span>
                  )}
                  <span>
                    {isExtremeWeather
                      ? 'Checklist Tindakan Penyelamatan Lahan'
                      : 'Checklist Tindakan Pemeliharaan Rutin'}
                  </span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">Progres:</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      progressPercent === 100
                        ? 'bg-primary/10 text-primary border border-primary/20'
                        : 'bg-white/5 text-gray-400 border border-white/10'
                    }`}
                  >
                    {progressPercent}%
                  </span>
                </div>
              </div>

              <div className="w-full bg-black/40 h-2.5 rounded-full overflow-hidden mb-6 border border-white/5 p-[1px] relative">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-primary"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <p className="text-xs text-gray-300 mb-6 leading-relaxed">
                {isExtremeWeather
                  ? `Anomali cuaca terdeteksi (${detailedWarnings.map((w) => w.badge).join(', ')}). Jalankan rekomendasi taktis penyelamatan berikut segera:`
                  : `Kondisi curah hujan (${selectedLahan.curahHujan} mm/bln) dan suhu udara (${selectedLahan.suhu}°C) stabil di batas optimal. Jalankan perawatan harian berikut untuk memaksimalkan pertumbuhan varietas ${selectedLahan.varietasDitanam}:`}
              </p>

              <div className="space-y-3">
                {isExtremeWeather ? (
                  <>
                    {[
                      {
                        name: 'Buka katup drainase sawah',
                        desc: 'Keluarkan limpahan air berlebih untuk mencegah busuk akar.',
                      },
                      {
                        name: 'Pemangkasan daun terbawah',
                        desc: `Kurangi kelembapan rumpun tanaman varietas ${selectedLahan.varietasDitanam}.`,
                      },
                      {
                        name: 'Semprotkan fungisida organik',
                        desc: 'Lakukan pencegahan awal terhadap serangan jamur patogen.',
                      },
                      {
                        name: 'Monitor tanggul bedengan',
                        desc: 'Pastikan tidak terjadi sumbatan aliran air di saluran irigasi utama.',
                      },
                    ].map((item) => (
                      <div
                        key={item.name}
                        className="flex items-start gap-3 p-4 bg-black/20 border border-white/5 rounded-2xl text-xs hover:border-amber-500/20 transition-all"
                      >
                        <input
                          type="checkbox"
                          checked={checkedActivities[item.name] || false}
                          onChange={(e) => onToggleActivity(item.name, e.target.checked)}
                          className="mt-0.5 rounded border-white/10 text-amber-500 focus:ring-0 focus:ring-offset-0 bg-transparent cursor-pointer"
                        />
                        <div className="text-white">
                          <strong
                            className={
                              checkedActivities[item.name]
                                ? 'line-through text-gray-500 font-semibold'
                                : 'font-semibold'
                            }
                          >
                            {item.name}
                          </strong>
                          <p className="text-[10px] text-gray-400 mt-1">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    {[
                      {
                        name: 'Irigasi Harian Terjadwal',
                        desc: `Salurkan air irigasi sebanyak ${(selectedLahan.kebutuhanAirDaily || 5) * selectedLahan.luas} Liter di pagi hari.`,
                      },
                      {
                        name: 'Pembersihan Parit',
                        desc: 'Bersihkan parit irigasi dari sisa gulma atau lumpur penyumbat.',
                      },
                      {
                        name: 'Pengecekan Mulsa Lahan',
                        desc: 'Pastikan mulsa organik/jerami penutup tanah tidak tergeser.',
                      },
                    ].map((item) => (
                      <div
                        key={item.name}
                        className="flex items-start gap-3 p-4 bg-black/20 border border-white/5 rounded-2xl text-xs hover:border-primary/20 transition-all"
                      >
                        <input
                          type="checkbox"
                          checked={checkedActivities[item.name] || false}
                          onChange={(e) => onToggleActivity(item.name, e.target.checked)}
                          className="mt-0.5 rounded border-white/10 text-primary focus:ring-0 focus:ring-offset-0 bg-transparent cursor-pointer"
                        />
                        <div className="text-white">
                          <strong
                            className={
                              checkedActivities[item.name]
                                ? 'line-through text-gray-500 font-semibold'
                                : 'font-semibold'
                            }
                          >
                            {item.name}
                          </strong>
                          <p className="text-[10px] text-gray-400 mt-1">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 border-t border-white/10 pt-6 mt-8">
          <button
            onClick={onBackToDashboard}
            className="flex-1 py-3.5 px-6 rounded-full border border-white/10 hover:bg-white/5 text-gray-300 hover:text-white font-bold text-xs tracking-wider uppercase transition-all text-center cursor-pointer"
          >
            Kembali ke Dashboard
          </button>

          <button
            onClick={onStartHarvest}
            className="flex-1 py-3.5 px-6 rounded-full bg-primary hover:bg-primary-dark text-black font-bold text-xs tracking-wider uppercase transition-all text-center shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer"
          >
            Panen Lahan Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
