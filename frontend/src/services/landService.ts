import {
  ClimateScenario,
  HasilEvaluasi,
  Lahan,
  StressTestResultRow,
  Tanaman,
  TanamanWithKriteria,
} from '@/types';
import { supabase } from './supabase/client';

interface LahanRow {
  id: string;
  nama: string;
  luas: number | string;
  koordinat: string | [number, number][];
  centroid: string | [number, number];
  ketinggian: number;
  curah_hujan: number | string;
  suhu: number | string;
  tipe_drainase: Lahan['tipeDrainase'];
  jenis_tanah: Lahan['jenisTanah'];
  riwayat_hama: Lahan['riwayatHama'];
  ph: number | string | null;
  slope: number | string | null;
  clay: number | string | null;
  sand: number | string | null;
  cec: number | string | null;
  status: Lahan['status'];
  tanaman_id: string | null;
  varietas_ditanam: string | null;
  tanggal_tanam: string | null;
  kebutuhan_air_daily: number | string | null;
  estimasi_panen_date: string | null;
  catatan_mitigasi: string | null;
  created_at: string;
}

function mapLahanRow(row: LahanRow): Lahan {
  return {
    id: row.id,
    nama: row.nama,
    luas: Number(row.luas),
    koordinat: typeof row.koordinat === 'string' ? JSON.parse(row.koordinat) : row.koordinat,
    centroid: typeof row.centroid === 'string' ? JSON.parse(row.centroid) : row.centroid,
    ketinggian: row.ketinggian,
    curahHujan: Number(row.curah_hujan),
    suhu: Number(row.suhu),
    tipeDrainase: row.tipe_drainase,
    jenisTanah: row.jenis_tanah,
    riwayatHama: row.riwayat_hama,
    pH: row.ph ? Number(row.ph) : undefined,
    slope: row.slope ? Number(row.slope) : undefined,
    clay: row.clay ? Number(row.clay) : undefined,
    sand: row.sand ? Number(row.sand) : undefined,
    cec: row.cec ? Number(row.cec) : undefined,
    status: row.status,
    tanaman_id: row.tanaman_id || undefined,
    varietasDitanam: row.varietas_ditanam || undefined,
    tanggalTanam: row.tanggal_tanam || undefined,
    kebutuhanAirDaily: row.kebutuhan_air_daily ? Number(row.kebutuhan_air_daily) : undefined,
    estimasiPanenDate: row.estimasi_panen_date || undefined,
    catatanMitigasi: row.catatan_mitigasi || undefined,
    created_at: row.created_at,
  };
}

export async function getTanaman(): Promise<Tanaman[]> {
  const { data, error } = await supabase.from('tanaman').select('*');
  if (error) {
    console.error('Gagal mengambil data tanaman:', error.message);
    return [];
  }
  return (data ?? []) as Tanaman[];
}

export async function getTanamanList(): Promise<TanamanWithKriteria[]> {
  const { data, error } = await supabase.from('tanaman').select('*, kriteria_tanaman(*)');
  if (error) {
    console.error('Gagal mengambil daftar tanaman:', error.message);
    return [];
  }
  return (data ?? []) as TanamanWithKriteria[];
}

export async function getLahans(petaniId: string): Promise<Lahan[]> {
  const { data, error } = await supabase.from('lahan').select('*').eq('petani_id', petaniId);
  if (error) {
    console.error('Gagal mengambil data lahan:', error.message);
    return [];
  }
  return ((data ?? []) as LahanRow[]).map(mapLahanRow);
}

export async function insertLahan(
  lahan: Omit<Lahan, 'id' | 'status'>,
  petaniId: string
): Promise<Lahan | null> {
  const { data, error } = await supabase
    .from('lahan')
    .insert([
      {
        petani_id: petaniId,
        nama: lahan.nama,
        luas: lahan.luas,
        koordinat: lahan.koordinat,
        centroid: lahan.centroid,
        ketinggian: lahan.ketinggian,
        curah_hujan: lahan.curahHujan,
        suhu: lahan.suhu,
        tipe_drainase: lahan.tipeDrainase,
        jenis_tanah: lahan.jenisTanah,
        riwayat_hama: lahan.riwayatHama,
        ph: lahan.pH || null,
        slope: lahan.slope || null,
        clay: lahan.clay || null,
        sand: lahan.sand || null,
        cec: lahan.cec || null,
        tanaman_id: lahan.tanaman_id || null,
        status: 'kosong',
      },
    ])
    .select();

  if (error || !data || data.length === 0) {
    console.error('Gagal menyimpan lahan:', error?.message);
    return null;
  }

  return mapLahanRow(data[0] as LahanRow);
}

export async function startTanamLahan(
  lahanId: string,
  tanamanName: string,
  kebutuhanAir: number,
  estimasiPanen: string,
  mitigasi: string
): Promise<boolean> {
  const { error } = await supabase
    .from('lahan')
    .update({
      status: 'sedang-ditanam',
      varietas_ditanam: tanamanName,
      tanggal_tanam: new Date().toISOString().split('T')[0],
      kebutuhan_air_daily: kebutuhanAir,
      estimasi_panen_date: estimasiPanen,
      catatan_mitigasi: mitigasi,
    })
    .eq('id', lahanId);

  if (error) {
    console.error('Gagal mengupdate tanam lahan:', error.message);
    return false;
  }
  return true;
}

export async function updateLahanStatus(
  lahanId: string,
  newStatus: 'siap-panen' | 'kosong'
): Promise<boolean> {
  const { error } = await supabase.from('lahan').update({ status: newStatus }).eq('id', lahanId);
  if (error) {
    console.error('Gagal memperbarui status lahan:', error.message);
    return false;
  }
  return true;
}

export async function deleteLahan(lahanId: string): Promise<boolean> {
  const { error } = await supabase.from('lahan').delete().eq('id', lahanId);
  if (error) {
    console.error('Gagal menghapus lahan:', error.message);
    return false;
  }
  return true;
}

export async function updateLahanDetails(
  lahanId: string,
  lahan: Omit<Lahan, 'id' | 'status'>
): Promise<boolean> {
  const { error } = await supabase
    .from('lahan')
    .update({
      nama: lahan.nama,
      luas: lahan.luas,
      koordinat: lahan.koordinat,
      centroid: lahan.centroid,
      ketinggian: lahan.ketinggian,
      curah_hujan: lahan.curahHujan,
      suhu: lahan.suhu,
      tipe_drainase: lahan.tipeDrainase,
      jenis_tanah: lahan.jenisTanah,
      riwayat_hama: lahan.riwayatHama,
      ph: lahan.pH || null,
      slope: lahan.slope || null,
      clay: lahan.clay || null,
      sand: lahan.sand || null,
      cec: lahan.cec || null,
      tanaman_id: lahan.tanaman_id || null,
    })
    .eq('id', lahanId);

  if (error) {
    console.error('Gagal memperbarui lahan:', error.message);
    return false;
  }
  return true;
}

export async function getClimateScenarios(): Promise<ClimateScenario[]> {
  const { data, error } = await supabase
    .from('climate_scenarios')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('Gagal mengambil skenario iklim:', error.message);
    return [];
  }
  return (data ?? []) as ClimateScenario[];
}

export async function saveStressTestResult(
  lahanId: string,
  scenarioId: number,
  skorNormal: number,
  hasilSimulasi: HasilEvaluasi
): Promise<string | null> {
  const status = hasilSimulasi.skor >= 75 ? 'S1' : hasilSimulasi.skor >= 50 ? 'S2' : 'N';

  const { data, error } = await supabase
    .from('stress_test_results')
    .insert([
      {
        lahan_id: lahanId,
        scenario_id: scenarioId,
        skor_normal: skorNormal,
        skor_skenario: hasilSimulasi.skor,
        status_kelayakan_skenario: status,
        user_aware_of_climate_risk: false,
        keputusan_user: null,
      },
    ])
    .select('id')
    .single();

  if (error) {
    console.error('Gagal menyimpan hasil stress test:', error.message);
    return null;
  }

  return data?.id || null;
}

export async function updateUserDecision(
  stressTestId: string,
  keputusan: 'tetap_tanam' | 'pilih_alternatif'
): Promise<boolean> {
  const { error } = await supabase
    .from('stress_test_results')
    .update({
      user_aware_of_climate_risk: true,
      keputusan_user: keputusan,
    })
    .eq('id', stressTestId);

  if (error) {
    console.error('Gagal mengupdate keputusan user:', error.message);
    return false;
  }
  return true;
}

export async function getStressTestResultsForLands(landIds: string[]): Promise<StressTestResultRow[]> {
  if (!landIds || landIds.length === 0) return [];
  const { data, error } = await supabase
    .from('stress_test_results')
    .select('*')
    .in('lahan_id', landIds)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Gagal mengambil hasil stress test lahan:', error.message);
    return [];
  }
  return (data ?? []) as StressTestResultRow[];
}
