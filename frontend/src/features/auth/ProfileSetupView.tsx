'use client';

import { CheckCircle2 } from 'lucide-react';

interface ProfileSetupViewProps {
  petaniName: string;
  onChangeName: (name: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function ProfileSetupView({
  petaniName,
  onChangeName,
  onSubmit,
}: ProfileSetupViewProps) {
  return (
    <div className="min-h-screen bg-bg-dark flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden bg-[radial-gradient(circle_at_center,rgba(0,168,89,0.06),transparent_50%)]">
      <div className="w-full max-w-md bg-bg-card border border-border-medium rounded-3xl p-6 md:p-8 shadow-2xl relative z-10 max-h-[90vh] overflow-y-auto no-scrollbar">
        <h2 className="text-xl font-bold text-center text-text-main mb-2">
          Lengkapi Profil Petani
        </h2>
        <p className="text-sm text-text-muted text-center mb-6">
          Silakan lengkapi profil pertanian Anda untuk menginisialisasi dashboard geospatial.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Nama Lengkap Petani
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Pak Tani Sugeng"
              value={petaniName}
              onChange={(e) => onChangeName(e.target.value)}
              className="w-full bg-bg-dark border border-border-medium rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition-all text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-primary hover:bg-primary-dark text-text-main font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary/20 mt-4 flex items-center justify-center gap-2"
          >
            <span>Simpan & Buka Dashboard</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
