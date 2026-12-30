import { RiwayatPanen } from '@/types';
import { supabase } from './supabase/client';

interface RiwayatPanenRow {
  id: string;
  lahan_id: string;
  nama_lahan: string;
  varietas: string;
  tanggal_panen: string;
  status_hasil: RiwayatPanen['statusHasil'];
  berat_panen: number | string;
  pendapatan_estimasi: number | string;
  created_at: string;
}

export async function getRiwayatPanens(petaniId: string): Promise<RiwayatPanen[]> {
  const { data, error } = await supabase
    .from('riwayat_panen')
    .select('*')
    .eq('petani_id', petaniId);

  if (error) {
    console.error('Gagal mengambil riwayat panen:', error.message);
    return [];
  }

  return ((data ?? []) as RiwayatPanenRow[]).map((row) => ({
    id: row.id,
    lahanId: row.lahan_id,
    namaLahan: row.nama_lahan,
    varietas: row.varietas,
    tanggalPanen: row.tanggal_panen,
    statusHasil: row.status_hasil,
    beratPanen: Number(row.berat_panen),
    pendapatanEstimasi: Number(row.pendapatan_estimasi),
    created_at: row.created_at,
  }));
}

export async function deleteRiwayatPanen(riwayatId: string): Promise<boolean> {
  const { error } = await supabase.from('riwayat_panen').delete().eq('id', riwayatId);
  if (error) {
    console.error('Gagal menghapus riwayat panen:', error.message);
    return false;
  }
  return true;
}

export async function insertRiwayatPanen(
  panenData: Omit<RiwayatPanen, 'id'>,
  petaniId: string
): Promise<boolean> {
  const { error: insertError } = await supabase.from('riwayat_panen').insert([
    {
      petani_id: petaniId,
      lahan_id: panenData.lahanId,
      nama_lahan: panenData.namaLahan,
      varietas: panenData.varietas,
      tanggal_panen: panenData.tanggalPanen,
      status_hasil: panenData.statusHasil,
      berat_panen: panenData.beratPanen,
      pendapatan_estimasi: panenData.pendapatanEstimasi,
    },
  ]);

  if (insertError) {
    console.error('Gagal menyimpan riwayat panen:', insertError.message);
    return false;
  }

  const { error: updateError } = await supabase
    .from('lahan')
    .update({
      status: 'kosong',
      varietas_ditanam: null,
      tanggal_tanam: null,
      kebutuhan_air_daily: null,
      estimasi_panen_date: null,
      catatan_mitigasi: null,
    })
    .eq('id', panenData.lahanId);

  if (updateError) {
    console.error('Gagal mengosongkan kembali lahan pasca-panen:', updateError.message);
    return false;
  }

  return true;
}
