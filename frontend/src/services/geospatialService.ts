import {
  ClimateInsight,
  LiveWeatherSummary,
  PlantingDayForecast,
  SoilElevationResponse,
} from '@/types';
import { supabase } from './supabase/client';

export interface EwsDailyForecast {
  time: string[];
  precipitation_sum: number[];
  temperature_2m_max: number[];
  windspeed_10m_max: number[];
}

export interface CurrentWeatherBadge {
  temp: number;
  desc: string;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
}

/**
 * Mengambil estimasi elevasi, iklim dasar, pH, tekstur tanah, dan lereng dari backend FastAPI.
 */
export async function fetchSoilAndElevation(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<SoilElevationResponse> {
  const res = await fetch(
    `/api/geospatial/soil-elevation?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
    { signal }
  );
  if (!res.ok) {
    throw new Error(`Geospatial API failed (${res.status})`);
  }
  return (await res.json()) as SoilElevationResponse;
}

export async function fetchCurrentWeather(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<CurrentWeatherBadge | null> {
  const res = await fetch(
    `/api/geospatial/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&mode=current`,
    { signal }
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json.current ?? null;
}

export async function fetchWeatherForecast14Days(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<PlantingDayForecast[]> {
  const res = await fetch(
    `/api/geospatial/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&mode=forecast14`,
    { signal }
  );
  if (!res.ok) {
    throw new Error(`Weather forecast14 failed (${res.status})`);
  }
  const json = await res.json();
  return (json.days ?? []) as PlantingDayForecast[];
}

export async function fetchEwsForecast3Days(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<EwsDailyForecast | null> {
  const res = await fetch(
    `/api/geospatial/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&mode=ews`,
    { signal }
  );
  if (!res.ok) return null;
  const json = await res.json();
  return (json.daily ?? null) as EwsDailyForecast | null;
}

export async function fetchSuitabilityWeatherSummary(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<LiveWeatherSummary | null> {
  const res = await fetch(
    `/api/geospatial/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&mode=suitability`,
    { signal }
  );
  if (!res.ok) return null;
  const json = await res.json();
  return (json.summary ?? null) as LiveWeatherSummary | null;
}

export async function fetchClimateInsightFromApi(
  lahanId: string,
  forceRefresh: boolean = false
): Promise<{ success: boolean; data?: ClimateInsight; error?: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch(
    `/api/lands/${lahanId}/climate-insight${forceRefresh ? '?refresh=true' : ''}`,
    { headers }
  );
  const json = await res.json().catch(() => null);
  if (json && json.success && json.data) {
    return { success: true, data: json.data as ClimateInsight };
  }
  return {
    success: false,
    error: json?.error || json?.detail || 'Data perubahan iklim belum tersedia untuk wilayah ini.',
  };
}
