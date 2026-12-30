import { supabase } from './supabase/client';

export interface PetaniProfile {
  id: string;
  nama: string;
  komoditas_utama?: string | null;
  email?: string | null;
}

export async function getPetaniProfile(userId: string): Promise<{
  data: PetaniProfile | null;
  errorCode?: string;
  errorMessage?: string;
}> {
  const { data, error } = await supabase
    .from('petani')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    return {
      data: null,
      errorCode: error.code,
      errorMessage: error.message,
    };
  }

  return { data: data as PetaniProfile };
}

export async function upsertPetaniProfile(
  userId: string,
  nama: string,
  komoditasUtama: string = ''
): Promise<{ success: boolean; errorMessage?: string }> {
  const { error } = await supabase.from('petani').upsert([
    {
      id: userId,
      nama,
      komoditas_utama: komoditasUtama,
    },
  ]);

  if (error) {
    return { success: false, errorMessage: error.message };
  }
  return { success: true };
}

export async function updatePetaniProfile(
  petaniId: string,
  nama: string,
  komoditas: string
): Promise<boolean> {
  const { error } = await supabase
    .from('petani')
    .update({ nama, komoditas_utama: komoditas })
    .eq('id', petaniId);

  if (error) {
    console.error('Gagal memperbarui profil petani:', error.message);
    return false;
  }
  return true;
}
