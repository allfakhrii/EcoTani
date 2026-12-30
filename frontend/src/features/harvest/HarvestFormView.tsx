'use client';

import { Lahan, RiwayatPanen, TanamanWithKriteria } from '@/types';

interface HarvestFormViewProps {
  selectedLahan: Lahan;
  cropsList: TanamanWithKriteria[];
  beratPanen: number | '';
  setBeratPanen: (value: number | '') => void;
  statusHasil: RiwayatPanen['statusHasil'];
  setStatusHasil: (status: RiwayatPanen['statusHasil']) => void;
  hargaJual: number | '';
  setHargaJual: (value: number | '') => void;
  onCancel: () => void;
  onSubmit: (
    berat: number | '',
    status: RiwayatPanen['statusHasil'],
    harga: number | ''
  ) => void;
}

export default function HarvestFormView({
  selectedLahan,
  cropsList,
  beratPanen,
  setBeratPanen,
  statusHasil,
  setStatusHasil,
  hargaJual,
  setHargaJual,
  onCancel,
  onSubmit,
}: HarvestFormViewProps) {
  const cropData = cropsList.find((t) => t.nama === selectedLahan.varietasDitanam);

  return (
    <div className="min-h-screen bg-bg-dark flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-bg-card border border-border-medium rounded-3xl p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar">
        <h2 className="text-xl font-bold text-text-main mb-2">Catat Hasil Panen</h2>
        <p className="text-sm text-text-muted mb-6">
          Masukkan total kuantitas panen dari lahan{' '}
          <strong className="text-text-main">{selectedLahan.nama}</strong> untuk komoditas{' '}
          <strong className="text-text-main">{selectedLahan.varietasDitanam}</strong>.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Berat Bersih Hasil Panen (Kg)
            </label>
            <input
              type="number"
              value={beratPanen}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') setBeratPanen('');
                else setBeratPanen(Math.max(0, parseInt(val, 10) || 0));
              }}
              className="w-full bg-bg-dark border border-border-medium rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition-all text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Kualitas Panen
            </label>
            <select
              value={statusHasil}
              onChange={(e) => {
                const newStatus = e.target.value as RiwayatPanen['statusHasil'];
                setStatusHasil(newStatus);

                const potensiAvg = 0.75;
                let multiplier = 1;
                if (newStatus === 'sebagian') multiplier = 0.5;
                if (newStatus === 'gagal') multiplier = 0.1;

                setBeratPanen(Math.round(selectedLahan.luas * potensiAvg * multiplier));
              }}
              className="w-full bg-bg-dark border border-border-medium rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition-all text-sm"
            >
              <option value="sukses">Sukses (Panen Melimpah & Bagus)</option>
              <option value="sebagian">Sebagian (Ada Kerusakan Hama/Cuaca)</option>
              <option value="gagal">Gagal Panen (Total Gagal)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Harga Jual Aktual per Kg (Rp)
            </label>
            <input
              type="number"
              value={hargaJual}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') setHargaJual('');
                else setHargaJual(Math.max(0, parseInt(val, 10) || 0));
              }}
              className="w-full bg-bg-dark border border-border-medium rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition-all text-sm font-bold"
            />
            {cropData?.hargaPasar && (
              <p className="text-[10px] text-text-muted mt-1.5">
                Info rentang harga pasar: Rp {cropData.hargaPasar.min.toLocaleString('id-ID')} - Rp{' '}
                {cropData.hargaPasar.max.toLocaleString('id-ID')} / kg
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={onCancel}
              className="flex-1 py-3 px-4 rounded-xl border border-border-medium hover:bg-border-light text-text-muted font-semibold text-sm transition-all"
            >
              Batal
            </button>
            <button
              onClick={() => onSubmit(beratPanen, statusHasil, hargaJual)}
              className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-dark text-text-main font-bold text-sm transition-all shadow-lg shadow-primary/20"
            >
              Simpan Riwayat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
