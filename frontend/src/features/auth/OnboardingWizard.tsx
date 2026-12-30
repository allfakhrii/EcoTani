'use client';

import { useState } from 'react';
import { Activity, ChevronLeft, ChevronRight, Map, Sprout, TrendingUp } from 'lucide-react';

interface OnboardingWizardProps {
  onComplete: () => void;
}

export default function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [onboardingStep, setOnboardingStep] = useState<number>(1);

  return (
    <div className="min-h-screen bg-bg-dark flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden bg-[radial-gradient(circle_at_center,rgba(0,168,89,0.06),transparent_50%)]">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#00a85908_1px,transparent_1px),linear-gradient(to_bottom,#00a85908_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_0%,#000_40%,transparent_100%)]"></div>
      </div>

      <div className="w-full max-w-lg bg-bg-card border border-border-medium rounded-3xl p-6 md:p-8 shadow-2xl relative z-10 text-center flex flex-col justify-between min-h-[460px] animate-fade-in">
        <div className="flex justify-between items-center mb-4">
          <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full tracking-wider">
            Panduan Mulai Cepat
          </span>
          <span className="text-xs text-text-muted font-semibold">{onboardingStep} dari 3</span>
        </div>

        {onboardingStep === 1 && (
          <div className="space-y-4 my-auto">
            <div className="flex justify-center">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-primary shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                <Map className="w-12 h-12" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-text-main flex items-center justify-center gap-1.5">
              <span>1. Tambah & Petakan Lahan Sawah</span>
              <Map className="w-4.5 h-4.5 text-primary-light" />
            </h3>
            <p className="text-xs text-text-muted leading-relaxed max-w-sm mx-auto">
              Gambarkan batas wilayah sawah Anda secara interaktif di peta. Sistem geospatial kami akan mendeteksi koordinat lintang/bujur dan mengimpor data <strong>ketinggian (mdpl)</strong>, <strong>suhu</strong>, serta <strong>curah hujan</strong> secara otomatis tanpa pengisian manual.
            </p>
          </div>
        )}

        {onboardingStep === 2 && (
          <div className="space-y-4 my-auto">
            <div className="flex justify-center">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-primary shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                <Sprout className="w-12 h-12" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-text-main flex items-center justify-center gap-1.5">
              <span>2. Analisis Kelayakan & Mitigasi</span>
              <Sprout className="w-4.5 h-4.5 text-primary-light" />
            </h3>
            <p className="text-xs text-text-muted leading-relaxed max-w-sm mx-auto">
              Gunakan fitur <strong>Cek Kelayakan</strong> dengan alur 5-Step Stepper interaktif. Sistem mencocokkan kondisi fisik tanah (pH, lereng, tipe drainase) dan kondisi iklim mikro dengan syarat tumbuh tanaman untuk meminimalkan risiko gagal tanam.
            </p>
          </div>
        )}

        {onboardingStep === 3 && (
          <div className="space-y-4 my-auto">
            <div className="flex justify-center">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-primary shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                <Activity className="w-12 h-12" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-text-main flex items-center justify-center gap-1.5">
              <span>3. Pantau Lahan & Catat Hasil Panen</span>
              <TrendingUp className="w-4.5 h-4.5 text-primary-light" />
            </h3>
            <p className="text-xs text-text-muted leading-relaxed max-w-sm mx-auto">
              Setelah ditanam, Anda dapat memantau iklim lokal secara real-time, mengikuti checklist tindakan pemeliharaan harian, serta merekam performa keuntungan hasil ke dalam database <strong>Riwayat Panen</strong> Anda.
            </p>
          </div>
        )}

        <div className="flex justify-center gap-1.5 mt-6 mb-4">
          {[1, 2, 3].map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => setOnboardingStep(step)}
              className={`w-2 h-2 rounded-full transition-all ${
                onboardingStep === step ? 'bg-primary w-4' : 'bg-border-medium'
              }`}
            />
          ))}
        </div>

        <div className="flex gap-3 border-t border-border-light pt-4 mt-auto">
          {onboardingStep > 1 && (
            <button
              type="button"
              onClick={() => setOnboardingStep((prev) => prev - 1)}
              className="py-3 px-4 rounded-xl border border-border-medium hover:bg-border-light text-text-muted font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          )}
          {onboardingStep < 3 ? (
            <button
              type="button"
              onClick={() => setOnboardingStep((prev) => prev + 1)}
              className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-dark text-text-inverse font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Lanjutkan</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-dark text-text-inverse font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer font-extrabold shadow-lg shadow-primary/20"
            >
              <span>Mulai Gunakan EcoTani</span>
              <Sprout className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
