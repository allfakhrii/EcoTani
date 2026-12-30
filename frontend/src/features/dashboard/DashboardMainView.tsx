'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Edit2,
  FileSpreadsheet,
  LogOut,
  Map,
  Map as MapIcon,
  Plus,
  Settings,
  Trash2,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import EarlyWarning from '@/components/EarlyWarning';
import { evaluateDetailedLandWarnings } from '@/lib/agro/anomalyDetection';
import { generateTimelineItems } from '@/lib/agro/climateInsight';
import HarvestHistoryTab from '@/features/harvest/HarvestHistoryTab';
import { showConfirmModal } from '@/lib/swal';
import {
  ActivityLog,
  Lahan,
  RiwayatPanen,
  StressTestResultRow,
  TanamanWithKriteria,
} from '@/types';
import AllActivitiesModal, { TimelineItemRow } from './AllActivitiesModal';
import PushPromptModal from './PushPromptModal';

interface DashboardMainViewProps {
  petaniName: string;
  lahans: Lahan[];
  panens: RiwayatPanen[];
  cropsList: TanamanWithKriteria[];
  allActivityLogs: ActivityLog[];
  allStressTests: StressTestResultRow[];
  activeAlerts: Lahan[];
  selectedLahan: Lahan | null;
  showPushModal: boolean;
  setShowPushModal: (show: boolean) => void;
  notifLoading: boolean;
  onActivatePush: () => Promise<boolean>;
  onOpenProfile: () => void;
  onLogout: () => void;
  onAddLahanClick: () => void;
  onEditLahanClick: (lahan: Lahan) => void;
  onDeleteLahan: (lahanId: string) => void;
  onCheckSuitabilityClick: (lahan: Lahan) => void;
  onMonitorLahanClick: (lahan: Lahan) => void;
  onStartHarvestFromCard: (lahan: Lahan, defaultPrice: number) => void;
  onDeleteRiwayat: (riwayatId: string) => void;
}

export default function DashboardMainView({
  petaniName,
  lahans,
  panens,
  cropsList,
  allActivityLogs,
  allStressTests,
  activeAlerts,
  selectedLahan,
  showPushModal,
  setShowPushModal,
  notifLoading,
  onActivatePush,
  onOpenProfile,
  onLogout,
  onAddLahanClick,
  onEditLahanClick,
  onDeleteLahan,
  onCheckSuitabilityClick,
  onMonitorLahanClick,
  onStartHarvestFromCard,
  onDeleteRiwayat,
}: DashboardMainViewProps) {
  const [activeTab, setActiveTab] = useState<'lahan' | 'panen'>('lahan');
  const [isAlertDismissed, setIsAlertDismissed] = useState<boolean>(false);
  const [isActivitiesModalOpen, setIsActivitiesModalOpen] = useState<boolean>(false);
  const [activitiesPage, setActivitiesPage] = useState<number>(1);

  const timelineItems = generateTimelineItems({
    lahans,
    panens,
    allActivityLogs,
    allStressTests,
  });
  const displayItems = timelineItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#00a85908_1px,transparent_1px),linear-gradient(to_bottom,#00a85908_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_0%,#000_40%,transparent_100%)]"></div>
      </div>

      {/* Navbar */}
      <div className="fixed top-4 left-4 right-4 z-50 flex justify-center">
        <header className="w-full max-w-6xl bg-white/5 backdrop-blur-xl rounded-full shadow-2xl border border-white/10 px-4 md:px-6 py-2 flex items-center justify-between h-16 transition-all duration-300">
          <div className="flex items-center gap-2 md:gap-3 pl-1 md:pl-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/logo.webp"
              alt="EcoTani"
              className="h-8 w-8 drop-shadow-[0_0_8px_rgba(0,168,89,0.5)]"
            />
            <span className="font-extrabold text-lg text-white tracking-tight">EcoTani</span>
          </div>

          <div className="flex items-center gap-4 text-gray-300 text-sm font-semibold">
            <div className="hidden sm:flex items-center gap-1 bg-white/10 rounded-full px-3 py-1 text-xs border border-white/5">
              <User className="w-3.5 h-3.5 text-primary" />
              <span>{petaniName}</span>
            </div>

            <button
              onClick={onOpenProfile}
              className="p-1.5 text-gray-400 hover:text-primary transition-colors bg-white/5 hover:bg-white/10 border border-white/5 rounded-full"
              title="Pengaturan Profil"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={onLogout}
              className="flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold text-xs border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-full transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main className="flex-grow pt-24 pb-12 max-w-6xl w-full mx-auto px-4 relative z-10">
        {/* Bento Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 mb-10">
          <div className="md:col-span-8 bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-2xl border border-white/10 p-6 md:p-8 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:border-white/20 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none transition-all group-hover:bg-primary/20"></div>
            <div>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-[0.2em] mb-2 block">
                Portofolio Lahan
              </span>
              <div className="flex items-end gap-3 flex-wrap">
                <strong className="text-5xl md:text-6xl font-extrabold text-white tracking-tighter leading-none">
                  {lahans.length}
                </strong>
                <span className="text-lg text-gray-400 font-medium mb-1">Bidang Aktif</span>
              </div>
            </div>

            <div className="h-full w-full md:w-px md:h-16 bg-white/10"></div>

            <div className="flex-1">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider mb-1 block">
                Total Luas Kelolaan
              </span>
              <strong className="text-2xl md:text-3xl text-white font-bold tracking-tight">
                {lahans.reduce((sum, l) => sum + l.luas, 0).toLocaleString('id-ID')}{' '}
                <span className="text-lg text-primary">m²</span>
              </strong>
            </div>
          </div>

          <div className="md:col-span-4 bg-white/5 backdrop-blur-xl border border-white/10 p-6 md:p-8 rounded-3xl flex flex-col justify-between gap-4 hover:bg-white/10 transition-colors shadow-xl group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-[0.15em]">
                Panen Sukses
              </span>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div>
              <strong className="text-4xl text-white font-extrabold tracking-tighter block">
                {panens.filter((p) => p.statusHasil === 'sukses').length}
              </strong>
              <span className="text-sm text-gray-400 mt-1 block">Siklus Diselesaikan</span>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {activeAlerts.length > 0 && !isAlertDismissed && (
          <div className="bg-gradient-to-r from-red-500/10 to-transparent border-l-4 border-l-red-500 border-y border-r border-white/5 backdrop-blur-md rounded-r-2xl p-6 mb-10 flex items-start justify-between gap-4 shadow-lg relative">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-red-500/20 rounded-xl border border-red-500/30 shrink-0 animate-pulse">
                <AlertTriangle className="w-6 h-6 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-white tracking-tight text-base mb-1.5">
                  Peringatan Dini Cuaca Ekstrem Terdeteksi
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
                  Terdapat <strong>{activeAlerts.length} Lahan</strong> Anda berada di profil cuaca ekstrem. Silakan klik tombol &quot;Pantau Lahan&quot; di lahan yang bersangkutan untuk mendapatkan rincian panduan mitigasi bencana pertanian.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsAlertDismissed(true)}
              className="p-1.5 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer shrink-0"
              title="Sembunyikan Peringatan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Pills */}
        <div
          id="daftar-lahan-section"
          className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-5"
        >
          <div className="inline-flex bg-white/5 backdrop-blur-md border border-white/10 rounded-full p-1.5">
            <button
              onClick={() => setActiveTab('lahan')}
              className={`py-2.5 px-6 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'lahan'
                  ? 'bg-white text-black shadow-md'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <MapIcon className="w-4 h-4" /> Daftar Lahan
            </button>
            <button
              onClick={() => setActiveTab('panen')}
              className={`py-2.5 px-6 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'panen'
                  ? 'bg-white text-black shadow-md'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" /> Riwayat Panen
            </button>
          </div>

          {activeTab === 'lahan' && (
            <button
              onClick={onAddLahanClick}
              className="bg-primary hover:bg-primary-dark text-black font-bold py-3 px-6 rounded-full text-sm transition-all flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] w-full md:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Lahan Baru</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'lahan' && (
            <motion.div
              key="lahan"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <EarlyWarning lahans={lahans} />

              <div className="flex overflow-x-auto no-scrollbar gap-4 pb-4 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 snap-x snap-mandatory">
                {lahans.map((lahan) => (
                  <div
                    key={lahan.id}
                    className="bg-white/5 backdrop-blur-xl border border-white/5 rounded-3xl p-6 hover:bg-white/10 hover:shadow-[0_8px_30px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden shrink-0 w-[85vw] sm:w-[350px] md:w-auto snap-start"
                  >
                    <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 rounded-full blur-[60px] -mr-16 -mt-16 pointer-events-none group-hover:bg-primary/20 transition-all duration-500"></div>
                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <h3 className="text-white font-extrabold text-xl leading-tight group-hover:text-primary transition-colors tracking-tight">
                            {lahan.nama}
                          </h3>
                          <span className="text-sm text-gray-400 mt-1 block font-medium">
                            Luas: {lahan.luas.toLocaleString('id-ID')} m²
                          </span>
                        </div>

                        {lahan.status === 'kosong' ? (
                          <div className="flex gap-2 items-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold uppercase tracking-wider">
                              Kosong
                            </span>
                            <button
                              onClick={() => onEditLahanClick(lahan)}
                              className="p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg transition-colors"
                              title="Edit Lahan"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteLahan(lahan.id)}
                              className="p-1.5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 rounded-lg transition-colors"
                              title="Hapus Lahan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : lahan.status === 'sedang-ditanam' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-primary/10 text-primary border border-primary/20 font-bold uppercase tracking-wider">
                            Sedang Ditanam
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold uppercase tracking-wider">
                            Siap Panen
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 bg-bg-dark/50 border border-border-light rounded-xl p-3 text-xs mb-4">
                        <div>
                          <span className="text-text-muted block mb-0.5">Ketinggian Lahan</span>
                          <strong className="text-text-main">{lahan.ketinggian} mdpl</strong>
                        </div>
                        <div>
                          <span className="text-text-muted block mb-0.5">Suhu Tanah/Udara</span>
                          <strong className="text-text-main">{lahan.suhu} °C</strong>
                        </div>
                        <div className="mt-1">
                          <span className="text-text-muted block mb-0.5">Curah Hujan</span>
                          <strong className="text-text-main">{lahan.curahHujan} mm/bln</strong>
                        </div>
                        <div className="mt-1">
                          <span className="text-text-muted block mb-0.5">Jenis Tanah</span>
                          <strong className="text-text-main">{lahan.jenisTanah}</strong>
                        </div>
                        <div className="mt-1">
                          <span className="text-text-muted block mb-0.5">pH Tanah</span>
                          <strong className="text-text-main">{lahan.pH || 'Tidak disetel'}</strong>
                        </div>
                        <div className="mt-1">
                          <span className="text-text-muted block mb-0.5">Kemiringan Lereng</span>
                          <strong className="text-text-main">{lahan.slope || 'Tidak disetel'}</strong>
                        </div>
                      </div>

                      {lahan.status !== 'kosong' && (
                        <div className="border-t border-border-light pt-3 mb-4 text-xs space-y-2">
                          <div className="flex justify-between">
                            <span className="text-text-muted">Tanaman:</span>
                            <strong className="text-text-main">{lahan.varietasDitanam}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-text-muted">Tanggal Tanam:</span>
                            <strong className="text-text-main">
                              {lahan.tanggalTanam || 'Tidak tersedia'}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-text-muted">Estimasi Panen:</span>
                            <strong className="text-orange-400">{lahan.estimasiPanenDate}</strong>
                          </div>
                          {(() => {
                            const landWarnings = evaluateDetailedLandWarnings(lahan);
                            if (landWarnings.length === 0) return null;
                            const badgeText =
                              landWarnings.length === 1
                                ? landWarnings[0].badge
                                : landWarnings.length === 2
                                  ? `${landWarnings[0].badge} & ${landWarnings[1].badge}`
                                  : `${landWarnings.length} Anomali Cuaca`;

                            return (
                              <div className="bg-red-500/15 border border-red-500/30 text-red-400 p-2.5 rounded-xl flex items-center gap-2 mt-2">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                <span className="text-[10px] font-extrabold uppercase tracking-wider truncate">
                                  Terdeteksi: {badgeText}
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 flex gap-2 relative z-10">
                      {lahan.status === 'kosong' ? (
                        <button
                          onClick={() => onCheckSuitabilityClick(lahan)}
                          className="flex-1 text-xs font-bold py-2.5 rounded-xl border border-primary/30 text-primary hover:bg-primary/10 transition-colors text-center cursor-pointer"
                        >
                          Cek Kelayakan
                        </button>
                      ) : lahan.status === 'sedang-ditanam' ? (
                        <button
                          onClick={() => onMonitorLahanClick(lahan)}
                          className="flex-1 text-xs font-bold py-2.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-colors text-center flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>Pantau Lahan</span>
                        </button>
                      ) : (
                        <button
                          onClick={async () => {
                            const confirmed = await showConfirmModal(
                              'Catat Hasil Panen',
                              'Apakah Anda yakin ingin mencatat hasil panen untuk lahan ini? Tindakan ini akan mengarahkan Anda ke formulir pencatatan hasil.',
                              'Ya, Catat Sekarang',
                              'Batalkan'
                            );
                            if (confirmed) {
                              const cropData = cropsList.find(
                                (t) => t.nama === lahan.varietasDitanam
                              );
                              onStartHarvestFromCard(lahan, cropData?.harga_pasar || 7000);
                            }
                          }}
                          className="flex-1 text-xs font-bold py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-text-inverse transition-colors text-center flex items-center justify-center gap-1 cursor-pointer font-bold"
                        >
                          Catat Hasil Panen
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {lahans.length === 0 && (
                  <div className="col-span-full bg-bg-card border border-border-light rounded-2xl p-12 text-center">
                    <Map className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-text-main font-bold text-lg mb-1">Belum Ada Lahan</h3>
                    <p className="text-xs text-text-muted max-w-sm mx-auto mb-6">
                      Tandai wilayah persawahan Anda sekarang untuk mendeteksi data geospasial serta memantau kesehatan tanaman secara berkala.
                    </p>
                    <button
                      onClick={onAddLahanClick}
                      className="bg-primary hover:bg-primary-dark text-text-main font-bold py-2.5 px-6 rounded-full text-xs transition-all inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Gambar Lahan Pertama</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Aktivitas Terbaru */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 md:p-6 mt-8 shadow-lg shadow-black/20">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                  <h3 className="font-bold text-text-main text-sm md:text-base flex items-center gap-2">
                    <Clock className="w-4.5 h-4.5 text-primary-light" />
                    <span>Aktivitas Terbaru</span>
                  </h3>
                  {timelineItems.length > 0 && (
                    <span className="bg-primary/10 text-primary-light border border-primary/20 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {timelineItems.length} Aktivitas
                    </span>
                  )}
                </div>

                {timelineItems.length === 0 ? (
                  <div className="text-center py-6 text-xs text-text-muted">
                    Belum ada aktivitas — mulai dengan menambah lahan pertama Anda.
                  </div>
                ) : (
                  <div className="space-y-0 divide-y divide-white/5">
                    {displayItems.map((item) => (
                      <TimelineItemRow key={item.id} item={item} />
                    ))}
                  </div>
                )}

                {timelineItems.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-white/5 flex justify-center">
                    <button
                      onClick={() => {
                        setActivitiesPage(1);
                        setIsActivitiesModalOpen(true);
                      }}
                      className="text-xs text-primary-light hover:text-primary font-bold transition-all flex items-center gap-1 hover:translate-x-0.5 cursor-pointer"
                    >
                      <span>Lihat Semua Aktivitas</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'panen' && (
            <HarvestHistoryTab panens={panens} onDeleteRiwayat={onDeleteRiwayat} />
          )}
        </AnimatePresence>

        <AllActivitiesModal
          isOpen={isActivitiesModalOpen}
          timeline={timelineItems}
          activitiesPage={activitiesPage}
          setActivitiesPage={setActivitiesPage}
          onClose={() => setIsActivitiesModalOpen(false)}
        />
      </main>

      <footer className="border-t border-white/10 py-6 bg-black/40 text-center text-xs text-text-muted">
        <p>&copy; 2026 EcoTani. Hak Cipta Dilindungi Undang-Undang.</p>
        <p className="mt-1">
          Developed by{' '}
          <a href="#" className="text-primary-light hover:underline font-extrabold">
            Tim Rudal
          </a>{' '}
          <br className="md:hidden" />
          <span className="hidden md:inline"> | </span>Telkom University Purwokerto{' '}
          <span className="text-emerald-500 font-bold mx-1">X</span> Universitas Jenderal Soedirman
        </p>
      </footer>

      <PushPromptModal
        isOpen={showPushModal}
        notifLoading={notifLoading}
        selectedLahan={selectedLahan}
        onDismiss={() => {
          localStorage.setItem('ecotani_push_modal_seen', 'true');
          setShowPushModal(false);
        }}
        onActivate={onActivatePush}
        onClose={() => setShowPushModal(false)}
      />
    </div>
  );
}
