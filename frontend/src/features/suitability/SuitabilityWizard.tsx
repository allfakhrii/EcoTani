'use client';

import { Fragment, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Droplet,
  Lightbulb,
  Map as MapIcon,
  Search,
  Sprout,
  ThermometerSun,
  TrendingUp,
} from 'lucide-react';
import { cariAlternatifDinamis, evaluasiLahanDinamis } from '@/lib/agro/suitability';
import {
  ModelPredictionResult,
  predictSuitabilityFromBackend,
} from '@/services/modelService';
import {
  ClimateScenario,
  HasilEvaluasi,
  Lahan,
  LiveWeatherSummary,
  TanamanWithKriteria,
} from '@/types';
import ClimateStressTestPanel from './ClimateStressTestPanel';

interface SuitabilityWizardProps {
  selectedLahan: Lahan;
  cropsList: TanamanWithKriteria[];
  liveWeather: LiveWeatherSummary | null;
  climateScenarios: ClimateScenario[];
  selectedCropId: string;
  setSelectedCropId: (id: string) => void;
  activeStep: number;
  setActiveStep: (step: number) => void;
  selectedScenario: ClimateScenario | null;
  setSelectedScenario: (scenario: ClimateScenario | null) => void;
  isStressTestModalOpen: boolean;
  setIsStressTestModalOpen: (open: boolean) => void;
  stressTestResult: HasilEvaluasi | null;
  isSimulating: boolean;
  onExecuteStressTest: (activeCrop: TanamanWithKriteria, normalScore: number) => void;
  onStressTestDecision: (keputusan: 'tetap_tanam' | 'pilih_alternatif') => void;
  onResetStressTest: () => void;
  onConfirmTanam: (cropId: string, customMitigasi?: string) => void;
  onBackToDashboard: () => void;
}

const PARAMETER_EXPLANATIONS: Record<string, string> = {
  temperatur:
    'Suhu mempengaruhi respirasi, laju transpirasi, dan fotosintesis tanaman. Suhu di luar batas ideal menghambat pengisian bulir/buah.',
  curah_hujan:
    'Curah hujan menentukan ketersediaan air alami. Curah hujan terlalu tinggi memicu banjir dan kelembapan tinggi (penyakit), sedangkan kekeringan menghentikan pertumbuhan.',
  ph_tanah:
    'pH tanah mempengaruhi ketersediaan unsur hara makro dan mikro bagi perakaran. Pada pH ekstrem, unsur hara penting terikat kuat dan tidak dapat diserap tanaman.',
  ketinggian:
    'Ketinggian menentukan tekanan udara dan suhu lingkungan secara makro. Menanam di ketinggian tidak cocok memicu kegagalan adaptasi vegetatif.',
  lereng:
    'Lereng mempengaruhi limpasan air hujan dan risiko erosi topsoil. Lereng curam memerlukan terasering/sengkedan.',
  drainase:
    'Drainase mengatur sirkulasi oksigen di zona perakaran. Drainase yang buruk memicu genangan air berkepanjangan (anoksia akar) dan busuk akar.',
  tekstur_tanah:
    'Tekstur tanah menentukan daya ikat air dan sirkulasi udara (aerasi). Tanah berpasir terlalu kering (nutrisi hanyut), sedangkan tanah liat berat cenderung padat.',
};

const STEPS = [
  { number: 1, label: 'Komoditas' },
  { number: 2, label: 'Kelayakan' },
  { number: 3, label: 'Parameter' },
  { number: 4, label: 'Mitigasi' },
  { number: 5, label: 'Konfirmasi' },
];

export default function SuitabilityWizard({
  selectedLahan,
  cropsList,
  liveWeather,
  climateScenarios,
  selectedCropId,
  setSelectedCropId,
  activeStep,
  setActiveStep,
  selectedScenario,
  setSelectedScenario,
  isStressTestModalOpen,
  setIsStressTestModalOpen,
  stressTestResult,
  isSimulating,
  onExecuteStressTest,
  onStressTestDecision,
  onResetStressTest,
  onConfirmTanam,
  onBackToDashboard,
}: SuitabilityWizardProps) {
  const [selectedKategori, setSelectedKategori] = useState<string>('');
  const [isKategoriDropdownOpen, setIsKategoriDropdownOpen] = useState(false);
  const [isCropDropdownOpen, setIsCropDropdownOpen] = useState(false);
  const [cropSearchQuery, setCropSearchQuery] = useState('');
  const [openAltGroup, setOpenAltGroup] = useState<string>('90-100');
  const [animateProgress, setAnimateProgress] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('Suhu');
  const [mlPredictionState, setMlPredictionState] = useState<{
    key: string;
    result: ModelPredictionResult;
  } | null>(null);

  useEffect(() => {
    if (activeStep !== 2) return;
    const resetTimer = setTimeout(() => setAnimateProgress(false), 0);
    const animTimer = setTimeout(() => setAnimateProgress(true), 50);
    return () => {
      clearTimeout(resetTimer);
      clearTimeout(animTimer);
    };
  }, [activeStep]);

  const lahanToEvaluate: Lahan = liveWeather
    ? { ...selectedLahan, suhu: liveWeather.suhu, curahHujan: liveWeather.curahHujan }
    : selectedLahan;

  const activeCrop = cropsList.find((c) => c.id === selectedCropId) || null;
  const predictionKey = activeCrop
    ? `${lahanToEvaluate.id}:${activeCrop.id}:${lahanToEvaluate.suhu}:${lahanToEvaluate.curahHujan}`
    : '';

  useEffect(() => {
    if (activeStep < 2 || !activeCrop || !predictionKey) return;
    let active = true;
    predictSuitabilityFromBackend(lahanToEvaluate, activeCrop).then((res) => {
      if (active) {
        setMlPredictionState({ key: predictionKey, result: res });
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep, predictionKey]);

  const localEvalResult: HasilEvaluasi = activeCrop
    ? evaluasiLahanDinamis(lahanToEvaluate, activeCrop)
    : {
        layak: false,
        skor: 0,
        skorPotensial: 0,
        kendala: [],
        siklusPemupukan: [],
        kebutuhanAirDaily: 5,
        saranMitigasi: '',
        details: [],
      };

  const evalResult: HasilEvaluasi =
    activeCrop && mlPredictionState?.key === predictionKey
      ? mlPredictionState.result
      : localEvalResult;

  const alternatifList =
    cropsList.length > 0 ? cariAlternatifDinamis(lahanToEvaluate, cropsList) : [];

  const filteredCrops = cropsList.filter((crop) => {
    const matchSearch =
      crop.nama.toLowerCase().includes(cropSearchQuery.toLowerCase()) ||
      (crop.nama_latin && crop.nama_latin.toLowerCase().includes(cropSearchQuery.toLowerCase()));
    const matchKategori = selectedKategori
      ? (crop.kategori || 'Lainnya') === selectedKategori
      : true;
    return matchSearch && matchKategori;
  });

  const uniqueKategori = Array.from(new Set(cropsList.map((c) => c.kategori || 'Lainnya'))).sort(
    (a, b) => {
      if (a === 'Lainnya') return 1;
      if (b === 'Lainnya') return -1;
      return a.localeCompare(b);
    }
  );

  // Mitigasi taktis
  const mitigasiTaktis: { label: string; parameter: string; rating: string; text: string }[] = [];
  if (evalResult.details) {
    evalResult.details.forEach((detail) => {
      if (detail.rating === 'S1') return;

      let text = '';
      if (detail.parameter === 'tekstur_tanah') {
        text =
          'Penambahan bahan organik secara masif (kompos/pupuk kandang matang sebanyak 2-3 kg/m²) untuk meningkatkan struktur agregat tanah, menunjang retensi air, dan memulihkan sirkulasi udara pada daerah perakaran.';
      } else if (detail.parameter === 'drainase') {
        text =
          detail.rating === 'S2'
            ? 'Kondisi drainase sedikit terhambat/cepat. Disarankan untuk memantau intensitas pemberian air harian dan membuat parit drainase sekunder dengan kedalaman sedang (15-20 cm) agar tanah tidak jenuh air.'
            : 'Sistem drainase sangat buruk/ekstrem. Buat parit bedengan yang tinggi (minimal 30 cm) dan saluran pembuangan air utama di keliling lahan untuk mencegah genangan air lama yang memicu busuk perakaran.';
      } else if (detail.parameter === 'ph_tanah') {
        const phVal = parseFloat(detail.actual) || 6.5;
        if (phVal < 5.5) {
          text =
            'Tanah terlalu asam (pH rendah). Aplikasikan kapur pertanian (dolomit) sebanyak 150-200 gram/m² sekitar 2-3 minggu sebelum tanam untuk menetralkan pH dan menambah kalsium (Ca) serta magnesium (Mg).';
        } else if (phVal > 7.5) {
          text =
            'Tanah terlalu basa (pH tinggi). Berikan belerang hiasan (sulfur) atau aplikasikan pupuk amonium sulfat (ZA) serta pupuk organik untuk membantu menurunkan pH ke arah netral secara bertahap.';
        } else {
          text =
            'Derajat keasaman tanah (pH) berada di luar batas ideal. Lakukan pemupukan bahan organik matang atau berikan dolomit/sulfur sesuai dengan uji indikator laboratorium.';
        }
      } else if (detail.parameter === 'lereng') {
        text =
          'Kemiringan lereng tidak ideal. Terapkan metode terasering (sengkedan) serta buat sabuk gunung / penanaman rumput vetiver di bibir lereng untuk memitigasi risiko erosi lapisan tanah atas (topsoil) yang subur.';
      } else if (detail.parameter === 'temperatur') {
        text =
          'Suhu udara ekstrem. Gunakan jaring naungan (paranet dengan kerapatan 50-70%) atau aplikasikan mulsa plastik/organik (jerami) pada permukaan tanah untuk menstabilkan suhu mikro tanah dan mereduksi evaporasi.';
      } else if (detail.parameter === 'curah_hujan') {
        text =
          'Volume curah hujan tidak sesuai. Jika terlalu rendah, buat penampung air (embung) dan pasang instalasi irigasi tetes (drip irrigation). Jika terlalu tinggi, optimalkan kapasitas saluran pembuangan utama.';
      } else if (detail.parameter === 'ketinggian') {
        text =
          'Ketinggian wilayah kurang ideal untuk komoditas ini. Pertahankan suhu tanah tetap sejuk dengan mengoptimalkan ketebalan mulsa penutup tanah dan memilih varietas benih yang tahan suhu panas/dingin.';
      }

      if (text) {
        mitigasiTaktis.push({
          label: detail.label,
          parameter: detail.parameter,
          rating: detail.rating,
          text,
        });
      }
    });
  }

  const suhuIklimItems = mitigasiTaktis.filter(
    (m) => m.parameter === 'temperatur' || m.parameter === 'curah_hujan' || m.parameter === 'ketinggian'
  );
  const drainaseItems = mitigasiTaktis.filter((m) => m.parameter === 'drainase');
  const tanahItems = mitigasiTaktis.filter(
    (m) => m.parameter === 'ph_tanah' || m.parameter === 'tekstur_tanah'
  );
  const lerengItems = mitigasiTaktis.filter((m) => m.parameter === 'lereng');

  const mainConstraint = evalResult.kendala[0] || '';
  const isClimateAnomaly =
    mainConstraint.toLowerCase().includes('suhu') ||
    mainConstraint.toLowerCase().includes('temperatur') ||
    mainConstraint.toLowerCase().includes('curah') ||
    mainConstraint.toLowerCase().includes('hujan');

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const score = evalResult.skor;
  const potentialScore = evalResult.skorPotensial || score;
  const currentScore = animateProgress ? score : 0;
  const currentPotentialScore = animateProgress ? potentialScore : 0;
  const strokeDashoffset = circumference - (currentScore / 100) * circumference;
  const potentialDashoffset = circumference - (currentPotentialScore / 100) * circumference;
  const strokeColor = score >= 75 ? '#2e7d32' : score >= 50 ? '#d97706' : '#dc2626';

  return (
    <div className="min-h-screen bg-[#050505] py-12 px-4 relative overflow-x-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto bg-gradient-to-br from-white/10 to-white/[0.02] backdrop-blur-2xl border border-white/10 rounded-[32px] p-6 md:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative z-10">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 px-4 py-2 rounded-full transition-all mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Dashboard</span>
        </button>

        <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
          Cek Kelayakan Lahan Tanam
        </h2>
        <p className="text-xs text-gray-400 mb-8 leading-relaxed">
          Menilai kesesuaian lahan <strong className="text-white font-semibold">{selectedLahan.nama}</strong>{' '}
          berdasarkan parameter geospasial tanah dan iklim.
          {liveWeather && (
            <span className="block mt-2 text-primary flex items-center gap-1.5 font-medium">
              <CloudRain className="w-3.5 h-3.5" /> Terhubung dengan data cuaca live ({liveWeather.suhu}°C,{' '}
              {liveWeather.curahHujan} mm/bln)
            </span>
          )}
        </p>

        {/* STEPPER INDICATOR */}
        <div className="mb-10">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-white/5 -translate-y-1/2 z-0" />
            <div
              className="absolute top-1/2 left-0 h-[2px] bg-primary -translate-y-1/2 z-0 transition-all duration-300"
              style={{ width: `${((activeStep - 1) / (STEPS.length - 1)) * 100}%` }}
            />

            {STEPS.map((s) => {
              const isCompleted = activeStep > s.number;
              const isActive = activeStep === s.number;
              return (
                <div key={s.number} className="relative z-10 flex flex-col items-center">
                  <button
                    type="button"
                    disabled={s.number > activeStep && !selectedCropId}
                    onClick={() => {
                      if (s.number <= activeStep || selectedCropId) {
                        setActiveStep(s.number);
                      }
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 border cursor-pointer ${
                      isCompleted
                        ? 'bg-primary border-primary text-black shadow-md shadow-primary/20'
                        : isActive
                          ? 'bg-[#050505] border-primary text-primary ring-4 ring-primary/10 scale-110 font-black'
                          : 'bg-[#0c0c0c] border-white/10 text-gray-500 hover:border-white/20'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5 text-black stroke-[3]" /> : s.number}
                  </button>
                  <span
                    className={`text-[10px] font-extrabold mt-2.5 hidden sm:inline uppercase tracking-wider ${
                      isActive ? 'text-primary' : isCompleted ? 'text-white' : 'text-gray-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP CONTENT */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {activeStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="bg-white/5 border border-white/5 rounded-3xl p-6 shadow-xl">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Pilih Kategori
                  </label>
                  <div className="relative mb-6">
                    <button
                      type="button"
                      onClick={() => setIsKategoriDropdownOpen(!isKategoriDropdownOpen)}
                      className={`w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-left focus:outline-none focus:border-primary transition-all text-sm flex justify-between items-center cursor-pointer ${
                        selectedKategori ? 'text-white font-bold' : 'text-gray-400 font-normal'
                      }`}
                    >
                      <span>{selectedKategori || 'Pilih Kategori...'}</span>
                      <ChevronDown
                        className={`w-4 h-4 transform transition-transform duration-200 ${
                          isKategoriDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isKategoriDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setIsKategoriDropdownOpen(false)}
                        />
                        <div className="absolute z-50 mt-2 w-full bg-zinc-950/95 border border-white/10 rounded-2xl shadow-2xl p-2 space-y-1 backdrop-blur-xl max-h-60 overflow-y-auto custom-scrollbar overscroll-contain">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKategori('');
                              setIsKategoriDropdownOpen(false);
                              setSelectedCropId('');
                            }}
                            className={`w-full text-left px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                              selectedKategori === ''
                                ? 'bg-primary/20 border border-primary/30 text-white font-bold'
                                : 'hover:bg-white/5 text-gray-400 hover:text-white'
                            }`}
                          >
                            Semua Kategori
                          </button>
                          {uniqueKategori.map((kat) => (
                            <button
                              key={kat}
                              type="button"
                              onClick={() => {
                                setSelectedKategori(kat);
                                setIsKategoriDropdownOpen(false);
                                setSelectedCropId('');
                              }}
                              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                                kat === selectedKategori
                                  ? 'bg-primary/20 border border-primary/30 text-white font-bold'
                                  : 'hover:bg-white/5 text-gray-400 hover:text-white'
                              }`}
                            >
                              {kat}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Pilih Komoditas Tanaman
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsCropDropdownOpen(!isCropDropdownOpen)}
                      className={`w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-left focus:outline-none focus:border-primary transition-all text-sm flex justify-between items-center cursor-pointer ${
                        activeCrop ? 'text-white font-bold' : 'text-gray-400 font-normal'
                      }`}
                    >
                      <span>
                        {activeCrop
                          ? `${activeCrop.nama} ${activeCrop.nama_latin ? `(${activeCrop.nama_latin})` : ''}`
                          : 'Pilih Komoditas Tanaman...'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transform transition-transform duration-200 ${
                          isCropDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isCropDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => {
                            setIsCropDropdownOpen(false);
                            setCropSearchQuery('');
                          }}
                        />
                        <div className="absolute z-50 mt-2 w-full bg-zinc-950/95 border border-white/10 rounded-2xl shadow-2xl p-4 space-y-3 backdrop-blur-xl">
                          <div className="relative">
                            <input
                              type="text"
                              placeholder="Cari komoditas..."
                              value={cropSearchQuery}
                              onChange={(e) => setCropSearchQuery(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white focus:outline-none focus:border-primary transition-all text-xs"
                            />
                            <Search className="absolute left-3 top-3 w-3.5 h-3.5 text-gray-400" />
                          </div>
                          <div className="max-h-48 md:max-h-60 overflow-y-auto space-y-1 custom-scrollbar overscroll-contain pb-2">
                            {filteredCrops.length > 0 ? (
                              filteredCrops.map((crop) => (
                                <button
                                  key={crop.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCropId(crop.id);
                                    setIsCropDropdownOpen(false);
                                    setCropSearchQuery('');
                                    onResetStressTest();
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex flex-col cursor-pointer ${
                                    crop.id === selectedCropId
                                      ? 'bg-primary/20 border border-primary/30 text-white font-bold'
                                      : 'hover:bg-white/5 text-gray-400 hover:text-white'
                                  }`}
                                >
                                  <span className="font-bold">{crop.nama}</span>
                                  {crop.nama_latin && (
                                    <span className="text-[10px] italic opacity-60">
                                      {crop.nama_latin}
                                    </span>
                                  )}
                                </button>
                              ))
                            ) : (
                              <div className="text-center py-4 text-xs text-gray-400">
                                Komoditas tidak ditemukan
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    disabled={!selectedCropId && !activeCrop}
                    onClick={() => {
                      if (selectedCropId || activeCrop) {
                        if (!selectedCropId && activeCrop) {
                          setSelectedCropId(activeCrop.id);
                        }
                        setActiveStep(2);
                      }
                    }}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-primary hover:bg-primary-dark text-black font-bold text-xs tracking-wider uppercase transition-all text-center flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none cursor-pointer"
                  >
                    <span>Analisis Kelayakan Lahan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {activeStep === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/5 rounded-3xl shadow-xl">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Skor Kecocokan
                  </span>

                  <div className="relative w-40 h-40">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className="stroke-white/5"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      {potentialScore > score && (
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          className="transition-all duration-1000 ease-out"
                          stroke={strokeColor}
                          strokeWidth="8"
                          strokeDasharray={circumference}
                          strokeDashoffset={potentialDashoffset}
                          strokeLinecap="round"
                          opacity="0.3"
                          fill="transparent"
                        />
                      )}
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className="transition-all duration-1000 ease-out"
                        stroke={strokeColor}
                        strokeWidth="8"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-4xl font-extrabold text-white tracking-tight">
                        {score}%
                      </span>
                      {potentialScore > score && (
                        <span className="text-[9px] text-primary-light font-extrabold mt-1 tracking-wider uppercase">
                          Potensi: {potentialScore}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 text-center">
                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-bold border uppercase tracking-wider ${
                        score >= 75
                          ? 'bg-primary/10 text-primary border-primary/20'
                          : score >= 50
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                            : 'bg-red-500/10 text-red-500 border-red-500/20'
                      }`}
                    >
                      {score >= 75
                        ? 'Lahan Sangat Layak'
                        : score >= 50
                          ? 'Cukup Layak (Butuh Mitigasi)'
                          : 'Tidak Layak / Berisiko'}
                    </span>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
                  <h4 className="font-bold text-[10px] uppercase tracking-widest text-gray-400">
                    Ringkasan Kendala Utama
                  </h4>
                  {mainConstraint ? (
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-white leading-relaxed">
                        {mainConstraint}
                      </p>
                      {isClimateAnomaly && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-red-500/10 text-red-400 border border-red-500/20 uppercase tracking-wider">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          <span>Dipengaruhi Anomali Iklim</span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 leading-relaxed">
                      Selamat! Parameter lingkungan terdeteksi sangat cocok dengan kebutuhan varietas tanaman ini.
                    </p>
                  )}
                </div>

                <ClimateStressTestPanel
                  climateScenarios={climateScenarios}
                  selectedScenario={selectedScenario}
                  setSelectedScenario={setSelectedScenario}
                  isStressTestModalOpen={isStressTestModalOpen}
                  setIsStressTestModalOpen={setIsStressTestModalOpen}
                  stressTestResult={stressTestResult}
                  isSimulating={isSimulating}
                  selectedLahan={selectedLahan}
                  liveWeather={liveWeather}
                  activeCrop={activeCrop}
                  normalScore={score}
                  onExecuteStressTest={onExecuteStressTest}
                  onStressTestDecision={onStressTestDecision}
                  onResetStressTest={onResetStressTest}
                />
              </motion.div>
            )}

            {activeStep === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {evalResult.details && evalResult.details.length > 0 ? (
                  <div className="bg-white/5 border border-white/5 rounded-3xl p-6 shadow-xl">
                    <h4 className="font-bold text-white text-sm mb-4 flex items-center gap-2">
                      <Activity className="w-4.5 h-4.5 text-primary" />
                      <span>Detail Perbandingan Parameter</span>
                    </h4>
                    <p className="text-[10px] text-gray-400 mb-5 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Klik pada baris parameter untuk melihat penjelasan detail.</span>
                    </p>

                    <div className="overflow-x-auto rounded-2xl border border-white/5">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-white/5 border-b border-white/10 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            <th className="p-3.5">Parameter</th>
                            <th className="p-3.5">Aktual</th>
                            <th className="p-3.5">Batas Ideal</th>
                            <th className="p-3.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {evalResult.details.map((detail, index) => {
                            const isExpanded = expandedRow === detail.parameter;
                            const ratingBadgeColor =
                              detail.rating === 'N'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                : detail.rating === 'S3'
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                  : detail.rating === 'S2'
                                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                    : 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20';

                            return (
                              <Fragment key={`param-fragment-${index}`}>
                                <tr
                                  onClick={() =>
                                    setExpandedRow(isExpanded ? null : detail.parameter)
                                  }
                                  className="hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                  <td className="p-3.5 font-bold text-white flex items-center gap-2">
                                    <span>{detail.label}</span>
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 ${
                                        isExpanded ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </td>
                                  <td className="p-3.5 text-gray-300 font-medium">
                                    {detail.actual}
                                  </td>
                                  <td className="p-3.5 text-gray-300 font-medium">
                                    {detail.ideal}
                                  </td>
                                  <td className="p-3.5 text-right">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${ratingBadgeColor}`}
                                    >
                                      {detail.rating}
                                    </span>
                                  </td>
                                </tr>

                                {isExpanded && (
                                  <tr className="bg-white/[0.01]">
                                    <td colSpan={4} className="p-4 border-t border-white/5">
                                      <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
                                        {PARAMETER_EXPLANATIONS[detail.parameter] ||
                                          'Parameter penting untuk menentukan pertumbuhan tanaman.'}
                                      </p>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-xs text-gray-400">
                    Detail parameter tidak tersedia.
                  </div>
                )}
              </motion.div>
            )}

            {activeStep === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
                    <span>Rencana Perawatan & Mitigasi Taktis</span>
                  </h4>

                  <div className="space-y-3">
                    <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden shadow-md">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCategory(activeCategory === 'Suhu' ? '' : 'Suhu')
                        }
                        className="w-full flex items-center justify-between p-4 font-bold text-xs text-white hover:bg-white/5 transition-colors text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <ThermometerSun className="w-4 h-4 text-orange-400" />
                          <span>1. Suhu, Iklim & Kebutuhan Air</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                            activeCategory === 'Suhu' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {activeCategory === 'Suhu' && (
                        <div className="p-5 border-t border-white/5 bg-black/10 space-y-4 text-xs text-gray-300">
                          <div className="bg-black/30 p-4 rounded-xl border border-white/5 flex justify-between items-center">
                            <div>
                              <span className="text-[10px] text-gray-400 block mb-0.5 uppercase tracking-wider font-semibold">
                                Estimasi Air Harian
                              </span>
                              <strong className="text-white text-sm">
                                {(evalResult.kebutuhanAirDaily * selectedLahan.luas).toLocaleString(
                                  'id-ID'
                                )}{' '}
                                Liter/Hari
                              </strong>
                            </div>
                            <span className="text-[10px] text-gray-500 font-medium">
                              ({evalResult.kebutuhanAirDaily} L/m²)
                            </span>
                          </div>
                          {suhuIklimItems.length > 0 ? (
                            <div className="space-y-4">
                              {suhuIklimItems.map((item, idx) => (
                                <div key={idx} className="space-y-1">
                                  <span className="font-bold text-white block">{item.label}</span>
                                  <p className="leading-relaxed text-gray-400">{item.text}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-emerald-400 flex items-start gap-1.5 leading-relaxed">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span>
                                Parameter suhu dan curah hujan sangat ideal untuk komoditas ini. Tidak perlu langkah mitigasi iklim khusus.
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden shadow-md">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCategory(activeCategory === 'Drainase' ? '' : 'Drainase')
                        }
                        className="w-full flex items-center justify-between p-4 font-bold text-xs text-white hover:bg-white/5 transition-colors text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Droplet className="w-4 h-4 text-blue-400" />
                          <span>2. Sistem Drainase Lahan</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                            activeCategory === 'Drainase' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {activeCategory === 'Drainase' && (
                        <div className="p-5 border-t border-white/5 bg-black/10 space-y-3 text-xs text-gray-300">
                          {drainaseItems.length > 0 ? (
                            <div className="space-y-4">
                              {drainaseItems.map((item, idx) => (
                                <div key={idx} className="space-y-1">
                                  <span className="font-bold text-white block">{item.label}</span>
                                  <p className="leading-relaxed text-gray-400">{item.text}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-emerald-400 flex items-start gap-1.5 leading-relaxed">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span>Kondisi drainase lahan Anda dinilai sangat baik (S1).</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden shadow-md">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCategory(activeCategory === 'Tanah' ? '' : 'Tanah')
                        }
                        className="w-full flex items-center justify-between p-4 font-bold text-xs text-white hover:bg-white/5 transition-colors text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Sprout className="w-4 h-4 text-emerald-400" />
                          <span>3. Tanah, pH & Siklus Pemupukan</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                            activeCategory === 'Tanah' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {activeCategory === 'Tanah' && (
                        <div className="p-5 border-t border-white/5 bg-black/10 space-y-4 text-xs text-gray-300">
                          <div className="space-y-2">
                            <span className="text-[10px] text-white block uppercase tracking-wider font-extrabold flex items-center gap-2 mb-3">
                              <Calendar className="w-4 h-4 text-primary" /> Rencana Jadwal Pemupukan
                            </span>
                            <div className="space-y-2 pl-2 border-l-2 border-primary/30">
                              {evalResult.siklusPemupukan.map((step, i) => (
                                <div key={i} className="flex gap-2 text-gray-400">
                                  <span className="text-primary font-bold">•</span>
                                  <span>{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          {tanahItems.length > 0 && (
                            <div className="space-y-4 pt-4 border-t border-white/5">
                              {tanahItems.map((item, idx) => (
                                <div key={idx} className="space-y-1">
                                  <span className="font-bold text-white block">{item.label}</span>
                                  <p className="leading-relaxed text-gray-400">{item.text}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden shadow-md">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCategory(activeCategory === 'Lereng' ? '' : 'Lereng')
                        }
                        className="w-full flex items-center justify-between p-4 font-bold text-xs text-white hover:bg-white/5 transition-colors text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <MapIcon className="w-4 h-4 text-lime-400" />
                          <span>4. Kemiringan Lereng & Erosi</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                            activeCategory === 'Lereng' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {activeCategory === 'Lereng' && (
                        <div className="p-5 border-t border-white/5 bg-black/10 space-y-3 text-xs text-gray-300">
                          {lerengItems.length > 0 ? (
                            <div className="space-y-4">
                              {lerengItems.map((item, idx) => (
                                <div key={idx} className="space-y-1">
                                  <span className="font-bold text-white block">{item.label}</span>
                                  <p className="leading-relaxed text-gray-400">{item.text}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-emerald-400 flex items-start gap-1.5 leading-relaxed">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span>
                                Kemiringan lereng lahan aman (datar, &lt;3%). Risiko erosi minimal.
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeStep === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {evalResult.skor < 90 &&
                  alternatifList.filter((a) => a.tanaman.id !== selectedCropId).length > 0 && (
                    <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
                      <h4 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/5 pb-3">
                        <TrendingUp className="w-4.5 h-4.5 text-primary" />
                        <span>Analisis Alternatif Komoditas Lainnya</span>
                      </h4>
                      <div className="space-y-3">
                        {(() => {
                          const altFiltered = alternatifList.filter(
                            (a) => a.tanaman.id !== selectedCropId
                          );
                          const ijoItems = altFiltered.filter((a) => a.evaluasi.skor >= 80);
                          const kuningItems = altFiltered.filter(
                            (a) => a.evaluasi.skor >= 50 && a.evaluasi.skor < 80
                          );
                          const merahItems = altFiltered.filter((a) => a.evaluasi.skor < 50);

                          const altGroups = [
                            {
                              id: 'ijo',
                              label: 'Sesuai (Skor 80-100)',
                              items: ijoItems,
                              badgeColor: 'text-green-400 bg-green-500/10',
                              borderColor: 'hover:border-green-500/40',
                              scoreColor: 'text-green-400 bg-green-500/10 border-green-500/20',
                              buttonColor:
                                'bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/20',
                            },
                            {
                              id: 'kuning',
                              label: 'Cukup Sesuai / Marginal (Skor 50-79)',
                              items: kuningItems,
                              badgeColor: 'text-yellow-400 bg-yellow-500/10',
                              borderColor: 'hover:border-yellow-500/40',
                              scoreColor: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
                              buttonColor:
                                'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/20',
                            },
                            {
                              id: 'merah',
                              label: 'Tidak Direkomendasikan (Skor < 50)',
                              items: merahItems,
                              badgeColor: 'text-red-400 bg-red-500/10',
                              borderColor: 'hover:border-red-500/40',
                              scoreColor: 'text-red-400 bg-red-500/10 border-red-500/20',
                              buttonColor:
                                'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20',
                            },
                          ].filter((g) => g.items.length > 0);

                          return altGroups.map((group) => (
                            <div
                              key={group.id}
                              className="border border-white/5 rounded-2xl overflow-hidden shadow-sm bg-black/10"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenAltGroup(openAltGroup === group.id ? '' : group.id)
                                }
                                className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 transition-colors text-left cursor-pointer"
                              >
                                <span className="font-semibold text-xs text-white">
                                  {group.label}
                                  <span
                                    className={`${group.badgeColor} px-2.5 py-0.5 rounded-full ml-2 text-[10px] font-extrabold border border-white/5`}
                                  >
                                    {group.items.length} opsi
                                  </span>
                                </span>
                                <ChevronDown
                                  className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
                                    openAltGroup === group.id ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <AnimatePresence>
                                {openAltGroup === group.id && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="bg-black/30 border-t border-white/5 overflow-hidden"
                                  >
                                    <div className="p-4 space-y-2.5 max-h-[400px] overflow-y-auto custom-scrollbar">
                                      {group.items.map((alt) => (
                                        <div
                                          key={alt.tanaman.id}
                                          className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 gap-4 bg-white/5 border border-white/5 rounded-2xl text-xs ${group.borderColor} hover:shadow-md transition-all`}
                                        >
                                          <div className="space-y-1">
                                            <strong className="text-white text-sm block">
                                              {alt.tanaman.nama}
                                            </strong>
                                            <span className="text-gray-400 block text-[10px]">
                                              Estimasi panen: {alt.tanaman.siklus_tanam_days || 120} hari
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                            <span
                                              className={`${group.scoreColor} font-semibold px-2.5 py-1 rounded-full border text-[10px] uppercase tracking-wider`}
                                            >
                                              Kecocokan: {alt.evaluasi.skor}%
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setSelectedCropId(alt.tanaman.id);
                                                setSelectedKategori(alt.tanaman.kategori || '');
                                                setActiveStep(1);
                                                onResetStressTest();
                                              }}
                                              className={`${group.buttonColor} shadow-sm border font-bold py-1.5 px-4 rounded-full transition-all text-xs cursor-pointer`}
                                            >
                                              Pilih
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}

                <div className="flex flex-col sm:flex-row gap-4 border-t border-white/10 pt-6 mt-8">
                  <button
                    onClick={onBackToDashboard}
                    className="flex-1 py-3.5 px-6 rounded-full border border-white/10 hover:bg-white/5 text-gray-300 hover:text-white font-bold text-xs tracking-wider uppercase transition-all text-center cursor-pointer"
                  >
                    Batalkan
                  </button>

                  <button
                    onClick={() => onConfirmTanam(selectedCropId, evalResult.saranMitigasi)}
                    className={`flex-1 py-3.5 px-6 rounded-full font-bold text-xs tracking-wider uppercase transition-all text-center cursor-pointer ${
                      evalResult.layak
                        ? 'bg-primary hover:bg-primary-dark text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                        : 'bg-orange-600 hover:bg-orange-700 text-white shadow-[0_0_20px_rgba(234,88,12,0.3)]'
                    }`}
                  >
                    {evalResult.layak ? 'Konfirmasi Tanam' : 'Paksa Tanam (Gunakan Mitigasi)'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {activeStep > 1 && activeStep < 5 && (
            <div className="flex flex-col sm:flex-row gap-4 border-t border-white/10 pt-6 mt-8">
              <button
                type="button"
                onClick={() => setActiveStep(activeStep - 1)}
                className="flex-1 py-3.5 px-6 rounded-full border border-white/10 hover:bg-white/5 text-gray-300 hover:text-white font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(activeStep + 1)}
                className="flex-1 py-3.5 px-6 rounded-full bg-primary hover:bg-primary-dark text-black font-bold text-xs tracking-wider uppercase transition-all text-center flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer"
              >
                <span>Lanjutkan</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
