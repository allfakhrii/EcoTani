import { ActivityLog } from '@/types';
import { supabase } from './supabase/client';

export async function getTodayActivityLogs(landId: string): Promise<ActivityLog[]> {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('land_id', landId)
    .gte('created_at', `${today}T00:00:00.000Z`)
    .lte('created_at', `${today}T23:59:59.999Z`);

  if (error) {
    console.error('Gagal mengambil log aktivitas hari ini:', error.message);
    return [];
  }
  return (data ?? []) as ActivityLog[];
}

export async function upsertActivityLog(
  landId: string,
  activityName: string,
  isCompleted: boolean
): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];

  const { data: existing, error: fetchError } = await supabase
    .from('activity_logs')
    .select('id')
    .eq('land_id', landId)
    .eq('activity_name', activityName)
    .gte('created_at', `${today}T00:00:00.000Z`)
    .lte('created_at', `${today}T23:59:59.999Z`)
    .limit(1);

  if (fetchError) {
    console.error('Gagal mengecek log aktivitas:', fetchError.message);
  }

  if (existing && existing.length > 0) {
    const { error } = await supabase
      .from('activity_logs')
      .update({ is_completed: isCompleted })
      .eq('id', existing[0].id);

    if (error) {
      console.error('Gagal memperbarui log aktivitas:', error.message);
      return false;
    }
  } else {
    const { error } = await supabase.from('activity_logs').insert([
      {
        land_id: landId,
        activity_name: activityName,
        is_completed: isCompleted,
        created_at: new Date().toISOString(),
      },
    ]);

    if (error) {
      console.error('Gagal membuat log aktivitas baru:', error.message);
      return false;
    }
  }
  return true;
}

export async function getActivityLogsForLands(landIds: string[]): Promise<ActivityLog[]> {
  if (!landIds || landIds.length === 0) return [];
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .in('land_id', landIds)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Gagal mengambil log aktivitas lahan:', error.message);
    return [];
  }
  return (data ?? []) as ActivityLog[];
}
