'use client';

import { motion } from 'framer-motion';
import { Bell, Settings } from 'lucide-react';
import { Lahan } from '@/types';
import { showAlertModal } from '@/lib/swal';

interface ProfileSettingsViewProps {
  petaniName: string;
  onChangeName: (name: string) => void;
  onSaveProfile: (e: React.FormEvent) => void;
  onCancel: () => void;
  dataLoading: boolean;
  isSubscribed: boolean;
  notifLoading: boolean;
  onToggleNotification: () => void;
  selectedLahan: Lahan | null;
  activeAlerts: Lahan[];
  lahans: Lahan[];
}

export default function ProfileSettingsView({
  petaniName,
  onChangeName,
  onSaveProfile,
  onCancel,
  dataLoading,
  isSubscribed,
  notifLoading,
  onToggleNotification,
  selectedLahan,
  activeAlerts,
  lahans,
}: ProfileSettingsViewProps) {
  const handleTestNotification = async () => {
    try {
      if ('serviceWorker' in navigator && 'Notification' in window) {
        const perm = Notification.permission;
        if (perm !== 'granted') {
          const requested = await Notification.requestPermission();
          if (requested !== 'granted') {
            await showAlertModal(
              'Izin Ditolak',
              'Notifikasi diblokir oleh browser. Izinkan notifikasi pada setelan browser Anda.',
              'warning'
            );
            return;
          }
        }
        const registration = await navigator.serviceWorker.ready;
        const targetLahan = selectedLahan || activeAlerts[0] || lahans[0];
        const namaLahan = targetLahan?.nama || 'Lahan Sawah Utama';
        const hasRealAlert =
          activeAlerts.some((a) => targetLahan && a.id === targetLahan.id) ||
          (targetLahan && targetLahan.curahHujan > 250);

        const notifTitle =
          hasRealAlert && targetLahan
            ? 'Peringatan: Hujan Ekstrem'
            : 'Peringatan: Hujan Ekstrem (Simulasi)';
        const notifBody =
          hasRealAlert && targetLahan
            ? `Peringatan Curah Hujan Ekstrem (${targetLahan.curahHujan} mm) terdeteksi pada ${namaLahan}. Risiko banjir/genangan tinggi! Segera siapkan sistem drainase darurat.`
            : `Status ${namaLahan} saat ini Aman. Ini adalah contoh notifikasi EWS jika terdeteksi curah hujan tinggi (>250mm).`;

        await registration.showNotification(notifTitle, {
          body: notifBody,
          icon: '/assets/logo.webp',
          badge: '/assets/logo.webp',
          data: { url: '/dashboard' },
        });
        await showAlertModal('Sukses', 'Notifikasi EWS telah dikirim ke perangkat Anda.', 'success');
      } else {
        await showAlertModal(
          'Gagal',
          'Fitur Notifikasi tidak didukung pada browser atau perangkat ini.',
          'error'
        );
      }
    } catch (err) {
      console.error('Test notification error:', err);
      await showAlertModal('Gagal', 'Terjadi kesalahan saat mengirim notifikasi tes.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-bg-dark flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-bg-card border border-border-light rounded-3xl p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex items-center gap-3 mb-6">
          <Settings className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-bold text-text-main">Pengaturan Profil</h2>
        </div>

        <form onSubmit={onSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={petaniName}
              onChange={(e) => onChangeName(e.target.value)}
              required
              className="w-full bg-bg-dark border border-border-medium rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition-all text-sm font-bold"
            />
          </div>

          <div className="border-t border-border-medium pt-4 mt-4">
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Notifikasi Dini Cuaca
            </label>
            <div className="flex items-center justify-between p-3 bg-bg-dark border border-border-medium rounded-xl">
              <span className="text-sm font-semibold text-text-main">Aktifkan Notifikasi Push</span>
              <button
                type="button"
                disabled={notifLoading}
                onClick={onToggleNotification}
                className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all duration-300 ${
                  isSubscribed ? 'bg-emerald-500 justify-end' : 'bg-white/10 justify-start'
                }`}
              >
                <motion.div layout className="bg-white w-4 h-4 rounded-full shadow-md" />
              </button>
            </div>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">
              Terima pemberitahuan langsung di perangkat Anda ketika ada anomali cuaca ekstrem terdeteksi pada lahan yang Anda tanam.
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={handleTestNotification}
                className="w-full py-3 px-4 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Bell className="w-4 h-4" />
                <span>Simulasi Peringatan Dini Cuaca</span>
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 px-4 rounded-xl border border-border-medium hover:bg-border-light text-text-muted font-semibold text-sm transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={dataLoading}
              className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-sm transition-all shadow-lg shadow-primary/20"
            >
              {dataLoading ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
