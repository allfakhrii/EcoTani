'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, CloudRain, Sparkles, ThermometerSun } from 'lucide-react';
import { applyScenarioDelta } from '@/lib/agro/climateStressTest';
import {
  ClimateScenario,
  HasilEvaluasi,
  Lahan,
  LiveWeatherSummary,
  TanamanWithKriteria,
} from '@/types';

interface ClimateStressTestPanelProps {
  climateScenarios: ClimateScenario[];
  selectedScenario: ClimateScenario | null;
  setSelectedScenario: (scenario: ClimateScenario | null) => void;
  isStressTestModalOpen: boolean;
  setIsStressTestModalOpen: (open: boolean) => void;
  stressTestResult: HasilEvaluasi | null;
  isSimulating: boolean;
  selectedLahan: Lahan;
  liveWeather: LiveWeatherSummary | null;
  activeCrop: TanamanWithKriteria | null;
  normalScore: number;
  onExecuteStressTest: (activeCrop: TanamanWithKriteria, normalScore: number) => void;
  onStressTestDecision: (keputusan: 'tetap_tanam' | 'pilih_alternatif') => void;
  onResetStressTest: () => void;
}

export default function ClimateStressTestPanel({
  climateScenarios,
  selectedScenario,
  setSelectedScenario,
  isStressTestModalOpen,
  setIsStressTestModalOpen,
  stressTestResult,
  isSimulating,
  selectedLahan,
  liveWeather,
  activeCrop,
  normalScore,
  onExecuteStressTest,
  onStressTestDecision,
  onResetStressTest,
}: ClimateStressTestPanelProps) {
  return (
    <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-4 mt-6 shadow-xl">
      <div className="flex flex-col mb-2">
        <h4 className="font-bold text-sm text-white">Simulasi Musim Sulit</h4>
        <span className="text-xs text-gray-400">Bagaimana jika iklim berubah ekstrem?</span>
      </div>

      {climateScenarios.length > 0 && !stressTestResult && (
        <div className="flex flex-col sm:flex-row gap-3">
          {climateScenarios.map((scenario) => {
            const isHot =
              scenario.nama_skenario.toLowerCase().includes('panas') ||
              scenario.nama_skenario.toLowerCase().includes('nino');
            const isSelected = selectedScenario?.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => {
                  setSelectedScenario(scenario);
                  setIsStressTestModalOpen(true);
                }}
                className={`flex-1 py-3.5 px-4 rounded-2xl border font-bold text-xs transition-all text-center flex items-center justify-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-primary/20 border-primary text-white'
                    : 'bg-black/30 border-white/5 hover:border-primary/40 text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-1.5 justify-center">
                  {isHot ? (
                    <ThermometerSun className="w-4 h-4 text-orange-400 shrink-0" />
                  ) : (
                    <CloudRain className="w-4 h-4 text-blue-400 shrink-0" />
                  )}
                  <span>{scenario.nama_skenario.split('(')[0].trim()}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {isStressTestModalOpen && selectedScenario && !stressTestResult && activeCrop && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-4 overflow-hidden"
          >
            <div className="space-y-1">
              <h5 className="font-bold text-[10px] uppercase tracking-widest text-gray-400">
                Konfirmasi Simulasi
              </h5>
              <p className="text-xs text-white leading-relaxed">{selectedScenario.deskripsi}</p>
            </div>
            <div className="bg-black/30 border border-white/5 rounded-2xl p-4 flex justify-between items-center text-xs">
              <div>
                <span className="text-[10px] text-gray-400 block uppercase tracking-wider font-semibold">
                  Modifikasi Suhu
                </span>
                <strong className="text-orange-400 font-bold">
                  {selectedScenario.delta_suhu > 0
                    ? `+${selectedScenario.delta_suhu}`
                    : selectedScenario.delta_suhu}{' '}
                  °C
                </strong>
              </div>
              <div className="w-[1px] h-8 bg-white/10" />
              <div>
                <span className="text-[10px] text-gray-400 block uppercase tracking-wider font-semibold">
                  Modifikasi Curah Hujan
                </span>
                <strong className="text-blue-400 font-bold">
                  {selectedScenario.delta_curah_hujan_persen > 0
                    ? `+${selectedScenario.delta_curah_hujan_persen}`
                    : selectedScenario.delta_curah_hujan_persen}{' '}
                  %
                </strong>
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsStressTestModalOpen(false);
                  setSelectedScenario(null);
                }}
                className="px-4 py-2 rounded-full border border-white/10 hover:bg-white/5 text-gray-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onExecuteStressTest(activeCrop, normalScore)}
                disabled={isSimulating}
                className="px-4 py-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-orange-600/20"
              >
                {isSimulating ? 'Menjalankan...' : 'Jalankan Simulasi'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stressTestResult && selectedScenario && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 space-y-2">
                <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest block">
                  Kondisi Normal
                </span>
                <div className="flex justify-between items-baseline">
                  <strong className="text-2xl font-extrabold text-emerald-400">
                    {normalScore}%
                  </strong>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      normalScore >= 75
                        ? 'bg-primary/20 text-primary border border-primary/20'
                        : normalScore >= 50
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}
                  >
                    {normalScore >= 75 ? 'S1' : normalScore >= 50 ? 'S2' : 'N'}
                  </span>
                </div>
                <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-white/5">
                  <div className="flex justify-between">
                    <span>Suhu:</span>
                    <span className="text-white">
                      {liveWeather ? liveWeather.suhu : selectedLahan.suhu} °C
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Curah Hujan:</span>
                    <span className="text-white">
                      {liveWeather ? liveWeather.curahHujan : selectedLahan.curahHujan} mm/bln
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-orange-600/10 border border-orange-500/20 rounded-2xl p-4 space-y-2">
                <span className="text-[10px] text-orange-400 font-extrabold uppercase tracking-widest block">
                  Skenario {selectedScenario.nama_skenario.split('(')[0].trim()}
                </span>
                <div className="flex justify-between items-baseline">
                  <strong className="text-2xl font-extrabold text-orange-400">
                    {stressTestResult.skor}%
                  </strong>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      stressTestResult.skor >= 75
                        ? 'bg-primary/20 text-primary border border-primary/20'
                        : stressTestResult.skor >= 50
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}
                  >
                    {stressTestResult.skor >= 75
                      ? 'S1'
                      : stressTestResult.skor >= 50
                        ? 'S2'
                        : 'N'}
                  </span>
                </div>
                <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-white/5">
                  {(() => {
                    const modified = applyScenarioDelta(
                      liveWeather
                        ? {
                            ...selectedLahan,
                            suhu: liveWeather.suhu,
                            curahHujan: liveWeather.curahHujan,
                          }
                        : selectedLahan,
                      selectedScenario
                    );
                    return (
                      <>
                        <div className="flex justify-between">
                          <span>Suhu:</span>
                          <span className="text-white">{modified.suhu} °C</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Curah Hujan:</span>
                          <span className="text-white">{modified.curahHujan} mm/bln</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {(() => {
              const diff = normalScore - stressTestResult.skor;
              const scenarioName = selectedScenario.nama_skenario.split('(')[0].trim();
              if (diff > 0) {
                return (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-2xl p-4 flex items-center gap-2 shadow-lg">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-red-500" />
                    <span>
                      Penurunan skor {diff} poin — lahan ini rentan terhadap {scenarioName}
                    </span>
                  </div>
                );
              }
              if (diff < 0) {
                return (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-2xl p-4 flex items-center gap-2 shadow-lg">
                    <Sparkles className="w-5 h-5 shrink-0 text-emerald-400" />
                    <span>
                      Peningkatan skor {Math.abs(diff)} poin — kondisi ini justru menguntungkan komoditas ini!
                    </span>
                  </div>
                );
              }
              return (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold rounded-2xl p-4 flex items-center gap-2 shadow-lg">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
                  <span>
                    Skor kelayakan stabil pada {normalScore}%, namun kondisi ekstrem {scenarioName} tetap berisiko menimbulkan tekanan iklim (climate stress) pada tanaman dalam jangka panjang. Sangat disarankan menerapkan adaptasi di bawah.
                  </span>
                </div>
              );
            })()}

            <div className="bg-black/20 border border-white/5 rounded-2xl p-5 space-y-3">
              <span className="text-xs font-extrabold text-white block uppercase tracking-wider">
                Rekomendasi Adaptasi
              </span>
              <div className="text-xs text-gray-300 space-y-2 leading-relaxed">
                {(() => {
                  const temp = selectedScenario.delta_suhu;
                  const rainPercent = selectedScenario.delta_curah_hujan_persen;
                  const recomms: string[] = [];

                  if (temp > 0) {
                    recomms.push(
                      'Naungan & Mulsa: Gunakan jaring naungan (paranet 50-70%) atau mulsa tebal untuk menekan laju penguapan (evapotranspirasi) akibat peningkatan suhu ekstrem.'
                    );
                  }
                  if (rainPercent < 0) {
                    recomms.push(
                      'Manajemen Air: Terapkan sistem irigasi tetes (drip irrigation) yang efisien, lakukan penyiraman hanya pada pagi/sore hari, dan kumpulkan cadangan air di embung.'
                    );
                  }
                  if (rainPercent > 0) {
                    recomms.push(
                      'Sistem Drainase: Tinggikan bedengan hingga minimal 30 cm, bersihkan saluran air utama dari sedimentasi untuk melancarkan pembuangan air berlebih guna mencegah pembusukan akar.'
                    );
                  }

                  if (stressTestResult.kendala && stressTestResult.kendala.length > 0) {
                    const hasIssue = (param: string) =>
                      stressTestResult.kendala.some((k) => k.toLowerCase().includes(param));
                    if (hasIssue('suhu') && temp <= 0) {
                      recomms.push(
                        'Mitigasi Suhu Dingin: Gunakan mulsa penutup tanah untuk menjaga temperatur perakaran tetap hangat.'
                      );
                    }
                    if (hasIssue('curah hujan') && rainPercent === 0) {
                      recomms.push(
                        'Mitigasi Hujan Rendah: Gunakan irigasi air permukaan cadangan untuk menjaga kelembapan perakaran.'
                      );
                    }
                  }

                  return (
                    <div className="space-y-2">
                      {recomms.map((rec, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="text-primary font-extrabold">•</span>
                          <span>{rec}</span>
                        </div>
                      ))}
                      {recomms.length === 0 && (
                        <p className="text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>Tidak diperlukan penyesuaian khusus untuk skenario iklim ini.</span>
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStressTestDecision('tetap_tanam')}
                className="flex-1 py-3 px-4 rounded-full bg-primary hover:bg-primary-dark text-black text-xs font-bold transition-all text-center cursor-pointer shadow-lg shadow-primary/20"
              >
                Tetap Tanam Komoditas Ini
              </button>
              <button
                type="button"
                onClick={() => onStressTestDecision('pilih_alternatif')}
                className="flex-1 py-3 px-4 rounded-full bg-teal-950/40 hover:bg-teal-900/60 border border-teal-500/30 text-teal-300 text-xs font-bold transition-all text-center cursor-pointer shadow-lg shadow-teal-950/20"
              >
                Pilih Alternatif
              </button>
              <button
                type="button"
                onClick={onResetStressTest}
                className="py-3 px-5 rounded-full border border-white/10 hover:bg-white/5 text-gray-400 hover:text-white text-xs font-bold transition-all text-center cursor-pointer"
              >
                Uji Skenario Lain
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
