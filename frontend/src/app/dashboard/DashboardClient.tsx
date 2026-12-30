'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { User } from '@supabase/supabase-js';
import { ArrowLeft } from 'lucide-react';
import { runStressTest } from '@/lib/agro/climateStressTest';
import { evaluasiLahanDinamis } from '@/lib/agro/suitability';
import OnboardingWizard from '@/features/auth/OnboardingWizard';
import ProfileSetupView from '@/features/auth/ProfileSetupView';
import DashboardMainView from '@/features/dashboard/DashboardMainView';
import HarvestFormView from '@/features/harvest/HarvestFormView';
import MonitoringView from '@/features/monitoring/MonitoringView';
import ProfileSettingsView from '@/features/profile/ProfileSettingsView';
import SuitabilityWizard from '@/features/suitability/SuitabilityWizard';
import { useNotificationSubscription } from '@/hooks/useNotificationSubscription';
import { showAlertModal, showConfirmModal } from '@/lib/swal';
import {
  getActivityLogsForLands,
  getTodayActivityLogs,
  upsertActivityLog,
} from '@/services/activityService';
import {
  fetchClimateInsightFromApi,
  fetchSuitabilityWeatherSummary,
} from '@/services/geospatialService';
import {
  deleteRiwayatPanen,
  getRiwayatPanens,
  insertRiwayatPanen,
} from '@/services/harvestService';
import {
  deleteLahan,
  getClimateScenarios,
  getLahans,
  getStressTestResultsForLands,
  getTanamanList,
  insertLahan,
  saveStressTestResult,
  startTanamLahan,
  updateLahanDetails,
  updateUserDecision,
} from '@/services/landService';
import {
  getPetaniProfile,
  updatePetaniProfile,
  upsertPetaniProfile,
} from '@/services/profileService';
import { supabase } from '@/services/supabase/client';
import {
  ActivityLog,
  ClimateInsight,
  ClimateScenario,
  HasilEvaluasi,
  Lahan,
  LiveWeatherSummary,
  RiwayatPanen,
  StressTestResultRow,
  TanamanWithKriteria,
} from '@/types';

const PetaLahan = dynamic(() => import('@/components/PetaLahan'), { ssr: false });

type DashboardView =
  | 'dashboard'
  | 'add-lahan'
  | 'edit-lahan'
  | 'suitability'
  | 'monitoring'
  | 'panen'
  | 'profile';

interface DashboardClientProps {
  initialUser: User;
}

export default function DashboardClient({ initialUser }: DashboardClientProps) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  const {
    isSubscribed,
    loading: notifLoading,
    checkSubscriptionStatus,
    subscribeToPush,
    unsubscribe,
  } = useNotificationSubscription(user?.id);
  const [showPushModal, setShowPushModal] = useState(false);

  const [petaniName, setPetaniName] = useState<string>('');
  const [needProfileSetup, setNeedProfileSetup] = useState<boolean>(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [lahans, setLahans] = useState<Lahan[]>([]);
  const [panens, setPanens] = useState<RiwayatPanen[]>([]);
  const [cropsList, setCropsList] = useState<TanamanWithKriteria[]>([]);
  const [climateScenarios, setClimateScenarios] = useState<ClimateScenario[]>([]);
  const [allActivityLogs, setAllActivityLogs] = useState<ActivityLog[]>([]);
  const [allStressTests, setAllStressTests] = useState<StressTestResultRow[]>([]);
  const [dataLoading, setDataLoading] = useState<boolean>(false);

  const activeAlerts = lahans.filter(
    (l) => l.status === 'sedang-ditanam' && l.ketinggian > 800 && l.curahHujan > 250
  );

  const [currentView, setCurrentView] = useState<DashboardView>('dashboard');
  const [selectedLahan, setSelectedLahan] = useState<Lahan | null>(null);

  // Suitability & Stress Test States
  const [selectedCropId, setSelectedCropId] = useState<string>('');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [selectedScenario, setSelectedScenario] = useState<ClimateScenario | null>(null);
  const [isStressTestModalOpen, setIsStressTestModalOpen] = useState<boolean>(false);
  const [stressTestResult, setStressTestResult] = useState<HasilEvaluasi | null>(null);
  const [stressTestId, setStressTestId] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Monitoring & Climate Insight States
  const [innerTab, setInnerTab] = useState<'overview' | 'weather' | 'checklist'>('overview');
  const [liveWeatherState, setLiveWeatherState] = useState<{
    lahanId: string;
    data: LiveWeatherSummary;
  } | null>(null);
  const [climateInsightState, setClimateInsightState] = useState<{
    lahanId: string;
    data: ClimateInsight | null;
    loading: boolean;
    error: string;
  }>({ lahanId: '', data: null, loading: false, error: '' });
  const [checkedActivitiesState, setCheckedActivitiesState] = useState<{
    lahanId: string;
    map: Record<string, boolean>;
  }>({ lahanId: '', map: {} });

  const liveWeather =
    selectedLahan &&
    (currentView === 'suitability' || currentView === 'monitoring') &&
    liveWeatherState?.lahanId === selectedLahan.id
      ? liveWeatherState.data
      : null;

  const climateInsight =
    selectedLahan && currentView === 'monitoring' && climateInsightState.lahanId === selectedLahan.id
      ? climateInsightState.data
      : null;
  const climateLoading =
    Boolean(selectedLahan && currentView === 'monitoring') &&
    climateInsightState.lahanId === selectedLahan?.id &&
    climateInsightState.loading;
  const climateError =
    selectedLahan && currentView === 'monitoring' && climateInsightState.lahanId === selectedLahan.id
      ? climateInsightState.error
      : '';

  const checkedActivities =
    selectedLahan && currentView === 'monitoring' && checkedActivitiesState.lahanId === selectedLahan.id
      ? checkedActivitiesState.map
      : {};

  // Harvest States
  const [beratPanen, setBeratPanen] = useState<number | ''>('');
  const [statusHasil, setStatusHasil] = useState<RiwayatPanen['statusHasil']>('sukses');
  const [hargaJual, setHargaJual] = useState<number | ''>('');

  useEffect(() => {
    document.documentElement.classList.add('dark');
    localStorage.setItem('ecotani_theme', 'dark');
  }, []);

  const loadDashboardData = useCallback(async (userId: string) => {
    setDataLoading(true);
    try {
      const [fetchedLahans, fetchedPanens, fetchedCrops, fetchedScenarios] = await Promise.all([
        getLahans(userId),
        getRiwayatPanens(userId),
        getTanamanList(),
        getClimateScenarios(),
      ]);

      const landIds = fetchedLahans.map((l) => l.id);
      let fetchedLogs: ActivityLog[] = [];
      let fetchedStressTests: StressTestResultRow[] = [];

      if (landIds.length > 0) {
        const [logs, stressTests] = await Promise.all([
          getActivityLogsForLands(landIds),
          getStressTestResultsForLands(landIds),
        ]);
        fetchedLogs = logs;
        fetchedStressTests = stressTests;
      }

      setLahans(fetchedLahans);
      setPanens(fetchedPanens);
      setCropsList(fetchedCrops);
      setClimateScenarios(fetchedScenarios);
      setAllActivityLogs(fetchedLogs);
      setAllStressTests(fetchedStressTests);
    } catch (e) {
      console.error('Gagal memuat data:', e);
    } finally {
      setDataLoading(false);
    }
  }, []);

  const checkPetaniProfile = useCallback(
    async (userId: string) => {
      try {
        const { data, errorCode, errorMessage } = await getPetaniProfile(userId);
        if (errorCode && errorCode !== 'PGRST116') {
          console.error('Error fetching profile:', errorMessage);
        }

        if (data) {
          setPetaniName(data.nama);
          setNeedProfileSetup(false);
          await loadDashboardData(userId);
        } else {
          setNeedProfileSetup(true);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setAuthLoading(false);
      }
    },
    [loadDashboardData]
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (initialUser && active) {
        await checkPetaniProfile(initialUser.id);
      }
    };
    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        void checkPetaniProfile(currentUser.id);
      } else {
        setLahans([]);
        setPanens([]);
        setPetaniName('');
        setNeedProfileSetup(false);
        window.location.href = '/auth';
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initialUser, checkPetaniProfile]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('confirmed') === 'true') {
        showAlertModal(
          'Email Berhasil Diverifikasi',
          'Alamat email Anda telah berhasil dikonfirmasi! Selamat menggunakan EcoTani.',
          'success'
        );
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  const loadClimateInsight = useCallback(async (lahanId: string, forceRefresh: boolean = false) => {
    setClimateInsightState((prev) => ({
      lahanId,
      data: prev.lahanId === lahanId ? prev.data : null,
      loading: true,
      error: '',
    }));
    try {
      const result = await fetchClimateInsightFromApi(lahanId, forceRefresh);
      if (result.success && result.data) {
        setClimateInsightState({
          lahanId,
          data: result.data,
          loading: false,
          error: '',
        });
      } else {
        setClimateInsightState({
          lahanId,
          data: null,
          loading: false,
          error: result.error || 'Data perubahan iklim belum tersedia untuk wilayah ini.',
        });
      }
    } catch (err) {
      console.warn('Climate insight fetch warning:', err instanceof Error ? err.message : err);
      setClimateInsightState({
        lahanId,
        data: null,
        loading: false,
        error: 'Gagal memuat insight iklim wilayah.',
      });
    }
  }, []);

  useEffect(() => {
    if (!selectedLahan || currentView !== 'monitoring') return;
    let active = true;
    const lahanId = selectedLahan.id;

    fetchClimateInsightFromApi(lahanId, false)
      .then((result) => {
        if (!active) return;
        if (result.success && result.data) {
          setClimateInsightState({
            lahanId,
            data: result.data,
            loading: false,
            error: '',
          });
        } else {
          setClimateInsightState({
            lahanId,
            data: null,
            loading: false,
            error: result.error || 'Data perubahan iklim belum tersedia untuk wilayah ini.',
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        console.warn('Climate insight fetch warning:', err instanceof Error ? err.message : err);
        setClimateInsightState({
          lahanId,
          data: null,
          loading: false,
          error: 'Gagal memuat insight iklim wilayah.',
        });
      });

    return () => {
      active = false;
    };
  }, [selectedLahan, currentView]);

  useEffect(() => {
    if ((currentView !== 'suitability' && currentView !== 'monitoring') || !selectedLahan) return;
    const [lat, lng] = selectedLahan.centroid;
    const lahanId = selectedLahan.id;
    const controller = new AbortController();

    fetchSuitabilityWeatherSummary(lat, lng, controller.signal)
      .then((summary) => {
        setLiveWeatherState({
          lahanId,
          data: summary ?? {
            suhu: selectedLahan.suhu,
            curahHujan: selectedLahan.curahHujan,
            currentTemp: selectedLahan.suhu,
            weatherDesc: 'Cerah (Offline)',
          },
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setLiveWeatherState({
            lahanId,
            data: {
              suhu: selectedLahan.suhu,
              curahHujan: selectedLahan.curahHujan,
              currentTemp: selectedLahan.suhu,
              weatherDesc: 'Cerah (Offline)',
            },
          });
        }
      });

    return () => controller.abort();
  }, [currentView, selectedLahan]);

  useEffect(() => {
    if (!selectedLahan || currentView !== 'monitoring') return;
    let active = true;
    const lahanId = selectedLahan.id;

    getTodayActivityLogs(lahanId)
      .then((logs) => {
        if (!active) return;
        const map: Record<string, boolean> = {};
        logs.forEach((log) => {
          map[log.activity_name] = log.is_completed;
        });
        setCheckedActivitiesState({ lahanId, map });
      })
      .catch((err) => console.error('Error fetching today logs:', err));

    return () => {
      active = false;
    };
  }, [selectedLahan, currentView]);

  const handleResetStressTest = () => {
    setStressTestResult(null);
    setStressTestId(null);
    setSelectedScenario(null);
    setIsStressTestModalOpen(false);
  };

  const handleProfileSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petaniName.trim() || !user) return;

    setAuthLoading(true);
    try {
      const { success, errorMessage } = await upsertPetaniProfile(user.id, petaniName, '');
      if (!success) throw new Error(errorMessage || 'Terjadi kesalahan.');
      setNeedProfileSetup(false);
      await loadDashboardData(user.id);
      setShowOnboarding(true);
    } catch (err) {
      await showAlertModal(
        'Gagal Membuat Profil',
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
        'error'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    const confirmed = await showConfirmModal(
      'Logout',
      'Apakah Anda ingin keluar dari akun EkoTani?'
    );
    if (confirmed) {
      await supabase.auth.signOut();
      setCurrentView('dashboard');
    }
  };

  const handleAddLahan = async (lahanData: Omit<Lahan, 'id' | 'status'>) => {
    if (!user) return;
    const isFirstLahan = lahans.length === 0;
    setDataLoading(true);
    const result = await insertLahan(lahanData, user.id);
    setDataLoading(false);

    if (result) {
      setLahans((prev) => [...prev, result]);
      setCurrentView('dashboard');
      await showAlertModal('Berhasil', 'Lahan sawah berhasil disimpan!', 'success');

      if (isFirstLahan) {
        const hasSeenModal = localStorage.getItem('ecotani_push_modal_seen');
        if (!hasSeenModal) {
          const currentStatus = await checkSubscriptionStatus();
          if (currentStatus === 'not-asked') {
            setShowPushModal(true);
          }
        }
      }
    } else {
      await showAlertModal('Gagal', 'Gagal menyimpan lahan. Silakan coba kembali.', 'error');
    }
  };

  const handleUpdateLahan = async (lahanData: Omit<Lahan, 'id' | 'status'>) => {
    if (!user || !selectedLahan) return;
    setDataLoading(true);
    const success = await updateLahanDetails(selectedLahan.id, lahanData);
    setDataLoading(false);

    if (success) {
      await loadDashboardData(user.id);
      setCurrentView('dashboard');
      setSelectedLahan(null);
      await showAlertModal('Berhasil', 'Perubahan lahan berhasil disimpan!', 'success');
    } else {
      await showAlertModal('Gagal', 'Gagal memperbarui lahan. Silakan coba kembali.', 'error');
    }
  };

  const handleDeleteLahan = async (lahanId: string) => {
    const confirmed = await showConfirmModal(
      'Hapus Lahan',
      'Apakah Anda yakin ingin menghapus lahan ini secara permanen?'
    );
    if (!confirmed) return;

    const success = await deleteLahan(lahanId);
    if (success) {
      setLahans((prev) => prev.filter((l) => l.id !== lahanId));
      if (selectedLahan?.id === lahanId) {
        setSelectedLahan(null);
        setCurrentView('dashboard');
      }
    } else {
      await showAlertModal('Gagal', 'Gagal menghapus lahan. Silakan coba lagi.', 'error');
    }
  };

  const handleDeleteRiwayat = async (riwayatId: string) => {
    const confirmed = await showConfirmModal(
      'Hapus Riwayat',
      'Apakah Anda yakin ingin menghapus riwayat panen ini?'
    );
    if (!confirmed) return;

    const success = await deleteRiwayatPanen(riwayatId);
    if (success) {
      setPanens((prev) => prev.filter((p) => p.id !== riwayatId));
    } else {
      await showAlertModal('Gagal', 'Gagal menghapus riwayat panen.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setDataLoading(true);
    const success = await updatePetaniProfile(user.id, petaniName, '');
    setDataLoading(false);
    if (success) {
      await showAlertModal('Berhasil', 'Profil berhasil diperbarui!', 'success');
      setCurrentView('dashboard');
    } else {
      await showAlertModal('Gagal', 'Gagal memperbarui profil.', 'error');
    }
  };

  const handleToggleNotification = async () => {
    if (notifLoading) return;
    try {
      if (isSubscribed) {
        const success = await unsubscribe();
        await showAlertModal(
          success ? 'Dinonaktifkan' : 'Gagal',
          success
            ? 'Notifikasi push berhasil dinonaktifkan.'
            : 'Gagal menonaktifkan notifikasi push.',
          success ? 'success' : 'error'
        );
      } else {
        const success = await subscribeToPush();
        await showAlertModal(
          success ? 'Diaktifkan' : 'Peringatan',
          success
            ? 'Notifikasi push berhasil diaktifkan!'
            : 'Gagal mengaktifkan notifikasi push. Pastikan izin notifikasi diberikan pada setelan browser Anda.',
          success ? 'success' : 'warning'
        );
      }
    } catch (err) {
      console.error('Error toggling push notifications:', err);
    }
  };

  const handleConfirmTanam = async (cropId: string, customMitigasi?: string) => {
    if (!selectedLahan || !user) return;
    const tanaman = cropsList.find((t) => t.id === cropId);
    if (!tanaman) return;

    const evalResult = evaluasiLahanDinamis(selectedLahan, tanaman);
    const cycleDays = tanaman.siklus_tanam_days || 120;
    const estimasiPanen = new Date(Date.now() + cycleDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];
    const mitigasi = customMitigasi || evalResult.saranMitigasi;

    setDataLoading(true);
    const success = await startTanamLahan(
      selectedLahan.id,
      tanaman.nama,
      evalResult.kebutuhanAirDaily,
      estimasiPanen,
      mitigasi
    );

    if (success) {
      await loadDashboardData(user.id);
      setCurrentView('dashboard');
      setSelectedLahan(null);
      await showAlertModal(
        'Tanam Diaktifkan',
        `Status penanaman ${tanaman.nama} berhasil diaktifkan.`,
        'success'
      );
    } else {
      await showAlertModal('Gagal', 'Gagal mengaktifkan penanaman.', 'error');
    }
    setDataLoading(false);
  };

  const handleExecuteStressTest = async (
    activeCrop: TanamanWithKriteria,
    normalScore: number
  ) => {
    if (!selectedScenario || !selectedLahan || !activeCrop) return;
    setIsSimulating(true);
    try {
      const normalLahan = liveWeather
        ? { ...selectedLahan, suhu: liveWeather.suhu, curahHujan: liveWeather.curahHujan }
        : selectedLahan;
      const hasilSimulasi = runStressTest(normalLahan, activeCrop, selectedScenario);

      const savedId = await saveStressTestResult(
        selectedLahan.id,
        selectedScenario.id,
        normalScore,
        hasilSimulasi
      );

      setStressTestResult(hasilSimulasi);
      setStressTestId(savedId);
      setIsStressTestModalOpen(false);
    } catch (e) {
      console.error('Error running stress test:', e);
      await showAlertModal('Error', 'Gagal menjalankan simulasi iklim.', 'error');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleStressTestDecision = async (keputusan: 'tetap_tanam' | 'pilih_alternatif') => {
    if (!stressTestId || !selectedLahan) return;
    setDataLoading(true);
    const success = await updateUserDecision(stressTestId, keputusan);
    setDataLoading(false);

    if (success) {
      if (keputusan === 'tetap_tanam') {
        const activeCrop = cropsList.find((c) => c.id === selectedCropId) || null;
        handleConfirmTanam(
          selectedCropId,
          stressTestResult?.saranMitigasi ||
            (activeCrop ? evaluasiLahanDinamis(selectedLahan, activeCrop).saranMitigasi : '')
        );
      } else {
        setActiveStep(5);
      }
    } else {
      await showAlertModal('Gagal', 'Gagal memperbarui keputusan simulasi.', 'error');
    }
  };

  const handleSimpanPanen = async (
    berat: number | '',
    status: RiwayatPanen['statusHasil'],
    hargaJualActual: number | ''
  ) => {
    if (!selectedLahan || !selectedLahan.varietasDitanam || !user) return;
    const numBerat = typeof berat === 'number' ? berat : 0;
    const numHarga = typeof hargaJualActual === 'number' ? hargaJualActual : 0;

    const panenData: Omit<RiwayatPanen, 'id'> = {
      lahanId: selectedLahan.id,
      namaLahan: selectedLahan.nama,
      varietas: selectedLahan.varietasDitanam,
      tanggalPanen: new Date().toISOString().split('T')[0],
      statusHasil: status,
      beratPanen: numBerat,
      pendapatanEstimasi: numBerat * numHarga,
    };

    setDataLoading(true);
    const success = await insertRiwayatPanen(panenData, user.id);

    if (success) {
      await loadDashboardData(user.id);
      setCurrentView('dashboard');
      setSelectedLahan(null);
      await showAlertModal(
        'Panen Dicatat',
        'Hasil panen berhasil disimpan! Status lahan Anda telah dikembalikan menjadi kosong.',
        'success'
      );
    } else {
      await showAlertModal('Gagal', 'Gagal mencatat hasil panen.', 'error');
    }
    setDataLoading(false);
  };

  const handleToggleActivity = async (activityName: string, isChecked: boolean) => {
    if (!selectedLahan) return;

    const nextMap = { ...checkedActivities, [activityName]: isChecked };
    setCheckedActivitiesState({ lahanId: selectedLahan.id, map: nextMap });

    try {
      await upsertActivityLog(selectedLahan.id, activityName, isChecked);
    } catch (err) {
      console.warn('DB Log Activity Error (table might not exist yet):', err);
    }

    const isExtremeWeather = selectedLahan.ketinggian > 800 && selectedLahan.curahHujan > 250;
    const requiredItems = isExtremeWeather
      ? [
          'Buka katup drainase sawah',
          'Pemangkasan daun terbawah',
          'Semprotkan fungisida organik',
          'Monitor tanggul bedengan',
        ]
      : ['Irigasi Harian Terjadwal', 'Pembersihan Parit', 'Pengecekan Mulsa Lahan'];

    const completedCount = requiredItems.filter((item) => nextMap[item]).length;
    if (completedCount === requiredItems.length && isChecked) {
      await showAlertModal(
        'Luar biasa!',
        'Pemeliharaan harian telah selesai 100% dan tercatat di sistem.',
        'success'
      );
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary mb-4"></div>
        <p className="text-xs text-text-muted uppercase tracking-widest">Menghubungkan...</p>
      </div>
    );
  }

  if (needProfileSetup) {
    return (
      <ProfileSetupView
        petaniName={petaniName}
        onChangeName={setPetaniName}
        onSubmit={handleProfileSetupSubmit}
      />
    );
  }

  if (showOnboarding) {
    return <OnboardingWizard onComplete={() => setShowOnboarding(false)} />;
  }

  if (currentView === 'add-lahan') {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col">
        <header className="border-b border-border-light py-4 px-6 bg-bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentView('dashboard')}
              className="p-2 hover:bg-border-light rounded-full text-text-muted hover:text-text-main transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-text-main">
              Tandai Batas Wilayah Lahan Sawah
            </h1>
          </div>
          <span className="hidden md:inline text-xs text-text-muted">
            Teknologi Geospatial EcoTani
          </span>
        </header>

        <main className="flex-grow p-4 md:p-6 md:overflow-hidden overflow-y-auto">
          <PetaLahan
            onSaveLahan={handleAddLahan}
            savedLahans={lahans}
            onClose={() => setCurrentView('dashboard')}
          />
        </main>
      </div>
    );
  }

  if (currentView === 'edit-lahan' && selectedLahan) {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col">
        <header className="border-b border-border-light py-4 px-6 bg-bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setCurrentView('dashboard');
                setSelectedLahan(null);
              }}
              className="p-2 hover:bg-border-light rounded-full text-text-muted hover:text-text-main transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-text-main">Edit Lahan Sawah</h1>
          </div>
          <span className="hidden md:inline text-xs text-text-muted">
            Teknologi Geospatial EcoTani
          </span>
        </header>

        <main className="flex-grow p-4 md:p-6 md:overflow-hidden overflow-y-auto">
          <PetaLahan
            onSaveLahan={handleUpdateLahan}
            savedLahans={lahans.filter((l) => l.id !== selectedLahan.id)}
            onClose={() => {
              setCurrentView('dashboard');
              setSelectedLahan(null);
            }}
            initialLahan={selectedLahan}
          />
        </main>
      </div>
    );
  }

  if (currentView === 'suitability' && selectedLahan) {
    return (
      <SuitabilityWizard
        selectedLahan={selectedLahan}
        cropsList={cropsList}
        liveWeather={liveWeather}
        climateScenarios={climateScenarios}
        selectedCropId={selectedCropId}
        setSelectedCropId={setSelectedCropId}
        activeStep={activeStep}
        setActiveStep={setActiveStep}
        selectedScenario={selectedScenario}
        setSelectedScenario={setSelectedScenario}
        isStressTestModalOpen={isStressTestModalOpen}
        setIsStressTestModalOpen={setIsStressTestModalOpen}
        stressTestResult={stressTestResult}
        isSimulating={isSimulating}
        onExecuteStressTest={handleExecuteStressTest}
        onStressTestDecision={handleStressTestDecision}
        onResetStressTest={handleResetStressTest}
        onConfirmTanam={handleConfirmTanam}
        onBackToDashboard={() => {
          setCurrentView('dashboard');
          setSelectedLahan(null);
          setActiveStep(1);
          handleResetStressTest();
        }}
      />
    );
  }

  if (currentView === 'monitoring' && selectedLahan) {
    return (
      <MonitoringView
        selectedLahan={selectedLahan}
        cropsList={cropsList}
        liveWeather={liveWeather}
        innerTab={innerTab}
        setInnerTab={setInnerTab}
        climateInsight={climateInsight}
        climateLoading={climateLoading}
        climateError={climateError}
        onRefreshClimateInsight={(id) => loadClimateInsight(id, true)}
        checkedActivities={checkedActivities}
        onToggleActivity={handleToggleActivity}
        onBackToDashboard={() => {
          setCurrentView('dashboard');
          setSelectedLahan(null);
        }}
        onStartHarvest={() => {
          const cropData = cropsList.find((t) => t.nama === selectedLahan?.varietasDitanam);
          setBeratPanen(0);
          setHargaJual(cropData?.harga_pasar || 7000);
          setStatusHasil('sukses');
          setCurrentView('panen');
        }}
      />
    );
  }

  if (currentView === 'panen' && selectedLahan) {
    return (
      <HarvestFormView
        selectedLahan={selectedLahan}
        cropsList={cropsList}
        beratPanen={beratPanen}
        setBeratPanen={setBeratPanen}
        statusHasil={statusHasil}
        setStatusHasil={setStatusHasil}
        hargaJual={hargaJual}
        setHargaJual={setHargaJual}
        onCancel={() => setCurrentView('monitoring')}
        onSubmit={handleSimpanPanen}
      />
    );
  }

  if (currentView === 'profile') {
    return (
      <ProfileSettingsView
        petaniName={petaniName}
        onChangeName={setPetaniName}
        onSaveProfile={handleSaveProfile}
        onCancel={() => setCurrentView('dashboard')}
        dataLoading={dataLoading}
        isSubscribed={isSubscribed}
        notifLoading={notifLoading}
        onToggleNotification={handleToggleNotification}
        selectedLahan={selectedLahan}
        activeAlerts={activeAlerts}
        lahans={lahans}
      />
    );
  }

  return (
    <DashboardMainView
      petaniName={petaniName}
      lahans={lahans}
      panens={panens}
      cropsList={cropsList}
      allActivityLogs={allActivityLogs}
      allStressTests={allStressTests}
      activeAlerts={activeAlerts}
      selectedLahan={selectedLahan}
      showPushModal={showPushModal}
      setShowPushModal={setShowPushModal}
      notifLoading={notifLoading}
      onActivatePush={subscribeToPush}
      onOpenProfile={() => setCurrentView('profile')}
      onLogout={handleLogout}
      onAddLahanClick={() => setCurrentView('add-lahan')}
      onEditLahanClick={(lahan) => {
        setSelectedLahan(lahan);
        setCurrentView('edit-lahan');
      }}
      onDeleteLahan={handleDeleteLahan}
      onCheckSuitabilityClick={(lahan) => {
        setSelectedLahan(lahan);
        setCurrentView('suitability');
        setActiveStep(1);
      }}
      onMonitorLahanClick={(lahan) => {
        setSelectedLahan(lahan);
        setCurrentView('monitoring');
        setInnerTab('overview');
      }}
      onStartHarvestFromCard={(lahan, defaultPrice) => {
        setSelectedLahan(lahan);
        setBeratPanen(0);
        setHargaJual(defaultPrice);
        setStatusHasil('sukses');
        setCurrentView('panen');
      }}
      onDeleteRiwayat={handleDeleteRiwayat}
    />
  );
}
