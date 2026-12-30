'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { Lahan } from '@/types';

interface PushPromptModalProps {
  isOpen: boolean;
  notifLoading: boolean;
  selectedLahan: Lahan | null;
  onDismiss: () => void;
  onActivate: () => Promise<boolean>;
  onClose: () => void;
}

export default function PushPromptModal({
  isOpen,
  notifLoading,
  selectedLahan,
  onDismiss,
  onActivate,
  onClose,
}: PushPromptModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onDismiss}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-bg-dark border border-border-medium rounded-2xl w-full max-w-md shadow-2xl shadow-black overflow-hidden"
          >
            <div className="p-6 relative z-10">
              <div className="bg-primary/20 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 border border-primary/30 shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                <Bell className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-bold text-text-main mb-3">Aktifkan Notifikasi Cuaca</h2>
              <p className="text-sm text-text-muted leading-relaxed mb-8">
                Kami akan memberi tahu Anda langsung kalau ada cuaca ekstrem terdeteksi di lahan Anda, meskipun aplikasi sedang tidak dibuka.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={onDismiss}
                  className="flex-1 py-3 px-4 rounded-xl border border-border-medium hover:bg-border-light text-text-muted font-semibold text-sm transition-all"
                >
                  Nanti Saja
                </button>
                <button
                  onClick={async () => {
                    localStorage.setItem('ecotani_push_modal_seen', 'true');
                    const ok = await onActivate();
                    onClose();
                    if (ok && 'serviceWorker' in navigator) {
                      try {
                        const registration = await navigator.serviceWorker.ready;
                        const namaLahan = selectedLahan?.nama || 'Lahan Sawah Utama';
                        await registration.showNotification('Peringatan: Hujan Ekstrem', {
                          body: `Peringatan Curah Hujan Ekstrem (68 mm) terdeteksi pada ${namaLahan}. Risiko banjir/genangan tinggi! Segera siapkan sistem drainase darurat.`,
                          icon: '/assets/logo.webp',
                          badge: '/assets/logo.webp',
                          data: { url: '/dashboard' },
                        });
                      } catch (err) {
                        console.error('Error triggering test notification:', err);
                      }
                    }
                  }}
                  disabled={notifLoading}
                  className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-sm transition-all shadow-lg shadow-primary/20 flex items-center justify-center cursor-pointer"
                >
                  {notifLoading ? 'Loading...' : 'Aktifkan Notifikasi'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
