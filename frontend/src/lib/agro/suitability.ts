import {
  EvaluationDetail,
  HasilEvaluasi,
  KriteriaTanaman,
  Lahan,
  SuitabilityRating,
  TanamanWithKriteria,
} from '@/types';

export type { HasilEvaluasi };

export const TANAMAN_DATABASE: TanamanWithKriteria[] = [
  {
    id: 'padi',
    nama: 'Padi Sawah',
    nama_latin: 'Oryza sativa',
    kategori: 'Tanaman Pangan',
    siklus_tanam_days: 115,
    kebutuhanSuhu: { min: 20, max: 32 },
    kebutuhanCurahHujan: { min: 150, max: 300 },
    kebutuhanKetinggian: { min: 0, max: 1200 },
    tanahCocok: ['Lempung', 'Humus'],
    drainaseCocok: 'Baik',
    hargaPasar: { min: 6000, max: 8500 },
    potensiHasil: { min: 0.5, max: 0.8 },
  },
  {
    id: 'jagung',
    nama: 'Jagung',
    nama_latin: 'Zea mays',
    kategori: 'Tanaman Pangan',
    siklus_tanam_days: 100,
    kebutuhanSuhu: { min: 21, max: 30 },
    kebutuhanCurahHujan: { min: 80, max: 180 },
    kebutuhanKetinggian: { min: 0, max: 1800 },
    tanahCocok: ['Humus', 'Lempung', 'Pasir'],
    drainaseCocok: 'Baik',
    hargaPasar: { min: 4500, max: 6500 },
    potensiHasil: { min: 0.5, max: 0.7 },
  },
  {
    id: 'cabai',
    nama: 'Cabai Merah',
    nama_latin: 'Capsicum annuum',
    kategori: 'Hortikultura',
    siklus_tanam_days: 120,
    kebutuhanSuhu: { min: 18, max: 28 },
    kebutuhanCurahHujan: { min: 60, max: 150 },
    kebutuhanKetinggian: { min: 0, max: 1400 },
    tanahCocok: ['Humus', 'Lempung'],
    drainaseCocok: 'Baik',
    hargaPasar: { min: 25000, max: 55000 },
    potensiHasil: { min: 1.0, max: 1.5 },
  },
  {
    id: 'kedelai',
    nama: 'Kedelai',
    nama_latin: 'Glycine max',
    kategori: 'Tanaman Pangan',
    siklus_tanam_days: 85,
    kebutuhanSuhu: { min: 21, max: 30 },
    kebutuhanCurahHujan: { min: 100, max: 200 },
    kebutuhanKetinggian: { min: 0, max: 900 },
    tanahCocok: ['Lempung', 'Humus'],
    drainaseCocok: 'Baik',
    hargaPasar: { min: 9000, max: 12000 },
    potensiHasil: { min: 0.15, max: 0.25 },
  },
  {
    id: 'bawang',
    nama: 'Bawang Merah',
    nama_latin: 'Allium cepa',
    kategori: 'Hortikultura',
    siklus_tanam_days: 70,
    kebutuhanSuhu: { min: 25, max: 32 },
    kebutuhanCurahHujan: { min: 50, max: 120 },
    kebutuhanKetinggian: { min: 0, max: 1000 },
    tanahCocok: ['Humus', 'Lempung'],
    drainaseCocok: 'Baik',
    hargaPasar: { min: 20000, max: 40000 },
    potensiHasil: { min: 1.0, max: 1.2 },
  },
];

const SUITABILITY_RANKS: Record<SuitabilityRating, number> = { S1: 4, S2: 3, S3: 2, N: 1 };
const RANK_TO_SUITABILITY: Record<number, SuitabilityRating> = { 4: 'S1', 3: 'S2', 2: 'S3', 1: 'N' };

export const RATING_LABELS: Record<SuitabilityRating, string> = {
  S1: 'S1 (Sangat Sesuai)',
  S2: 'S2 (Cukup Sesuai)',
  S3: 'S3 (Sesuai Marginal)',
  N: 'N (Tidak Sesuai)',
};

const PARAMETER_WEIGHTS: Record<string, number> = {
  temperatur: 20,
  curah_hujan: 20,
  ph_tanah: 20,
  ketinggian: 10,
  lereng: 10,
  drainase: 10,
  tekstur_tanah: 10,
};

const REMEDIABLE_PARAMS = ['ph_tanah', 'lereng', 'drainase', 'tekstur_tanah'];

const DEFAULT_FERTILIZATION_CYCLE = [
  'Minggu ke-1: Pemupukan dasar dengan Pupuk Organik Kompos.',
  'Minggu ke-4: Pemupukan susulan pertama (urea/NPK untuk fase vegetatif).',
  'Minggu ke-8: Pemupukan susulan kedua (fase generatif/pembuahan).',
];

export function normalizeParameterName(param: string): string {
  if (!param) return '';
  const p = param.toLowerCase().trim();
  if (p === 'suhu' || p === 'temperatur' || p === 'temperature') return 'temperatur';
  if (p === 'curah hujan' || p === 'curah_hujan' || p === 'precipitation') return 'curah_hujan';
  if (p === 'ph' || p === 'ph_tanah' || p === 'ph tanah') return 'ph_tanah';
  if (p === 'ketinggian' || p === 'elevation' || p === 'altitude') return 'ketinggian';
  if (p === 'lereng' || p === 'slope' || p === 'kemiringan') return 'lereng';
  if (p === 'drainase' || p === 'drainage') return 'drainase';
  if (p === 'tekstur_tanah' || p === 'tekstur' || p === 'tekstur tanah' || p === 'soil_texture') {
    return 'tekstur_tanah';
  }
  return param;
}

export function parsePH(phStr?: string | number | null, defaultVal: number = 6.5): number {
  if (phStr === undefined || phStr === null || phStr === '') return defaultVal;
  if (typeof phStr === 'number') return phStr;
  const str = String(phStr);
  if (str.includes('< 5.5')) return 5.0;
  if (str.includes('5.5 - 6.5')) return 6.0;
  if (str.includes('6.5 - 7.5')) return 7.0;
  if (str.includes('> 7.5')) return 8.0;
  const num = parseFloat(str);
  return isNaN(num) ? defaultVal : num;
}

export function parseSlope(slopeStr?: string | number | null, defaultVal: number = 2.0): number {
  if (slopeStr === undefined || slopeStr === null || slopeStr === '') return defaultVal;
  if (typeof slopeStr === 'number') return slopeStr;
  const str = String(slopeStr);
  if (str.includes('<3%')) return 1.5;
  if (str.includes('3-8%')) return 5.5;
  if (str.includes('8-16%')) return 12.0;
  if (str.includes('>16%')) return 20.0;
  const num = parseFloat(str);
  return isNaN(num) ? defaultVal : num;
}

function normalizeTextList(arr: string[] | string | null | undefined): string[] {
  if (Array.isArray(arr)) return arr.map((x) => String(x).toLowerCase().trim());
  if (typeof arr === 'string' && arr.trim()) {
    return arr.split(',').map((x) => x.toLowerCase().trim());
  }
  return [];
}

/**
 * Mengevaluasi satu kriteria tumbuh FAO/GAEZ terhadap nilai aktual parameter lahan.
 */
export function evaluateCriterionRating(
  parameter: string,
  val: string | number,
  criterion: KriteriaTanaman
): SuitabilityRating {
  const { s1_min, s1_max, s2_min, s2_max, s3_min, s3_max, s1_text, s2_text, s3_text } = criterion;
  const isTextParam = parameter === 'drainase' || parameter === 'tekstur_tanah';

  if (isTextParam) {
    const valStr = String(val).toLowerCase().trim();
    if (normalizeTextList(s1_text).includes(valStr)) return 'S1';
    if (normalizeTextList(s2_text).includes(valStr)) return 'S2';
    if (normalizeTextList(s3_text).includes(valStr)) return 'S3';
    return 'N';
  }

  const numVal = Number(val);
  const matchesRange = (min: number | null, max: number | null) => {
    if (min === null || max === null) return false;
    return numVal >= Number(min) && numVal <= Number(max);
  };

  if (matchesRange(s1_min, s1_max)) return 'S1';
  if (matchesRange(s2_min, s2_max)) return 'S2';
  if (matchesRange(s3_min, s3_max)) return 'S3';
  if (
    s1_min === null &&
    s1_max === null &&
    s2_min === null &&
    s2_max === null &&
    s3_min === null &&
    s3_max === null
  ) {
    return 'S1';
  }
  return 'N';
}

function resolveLandParameter(
  parameter: string,
  lahan: Pick<Lahan, 'suhu' | 'curahHujan' | 'ketinggian' | 'pH' | 'slope' | 'tipeDrainase' | 'jenisTanah'>,
  criterion: KriteriaTanaman
): { val: string | number | null; label: string; unit: string; actualStr: string; idealStr: string } {
  const { s1_min, s1_max, s1_text } = criterion;
  const formatTextIdeal = (text: string[] | string | null) =>
    Array.isArray(text) ? text.join(', ') : String(text || '-');

  switch (parameter) {
    case 'temperatur':
      return {
        val: lahan.suhu,
        label: 'Suhu udara',
        unit: ' °C',
        actualStr: `${lahan.suhu} °C`,
        idealStr: `${s1_min} - ${s1_max} °C`,
      };
    case 'curah_hujan':
      return {
        val: lahan.curahHujan,
        label: 'Curah hujan',
        unit: ' mm/bln',
        actualStr: `${lahan.curahHujan} mm/bln`,
        idealStr: `${s1_min} - ${s1_max} mm/bln`,
      };
    case 'ketinggian':
      return {
        val: lahan.ketinggian,
        label: 'Ketinggian lahan',
        unit: ' mdpl',
        actualStr: `${lahan.ketinggian} mdpl`,
        idealStr: `${s1_min} - ${s1_max} mdpl`,
      };
    case 'ph_tanah':
      return {
        val: parsePH(lahan.pH),
        label: 'Derajat keasaman pH',
        unit: '',
        actualStr: lahan.pH !== undefined ? String(lahan.pH) : '6.5 (Netral)',
        idealStr: `${s1_min} - ${s1_max}`,
      };
    case 'lereng':
      return {
        val: parseSlope(lahan.slope),
        label: 'Kemiringan lereng',
        unit: '%',
        actualStr: lahan.slope !== undefined ? String(lahan.slope) : 'Datar (<3%)',
        idealStr: s1_max && Number(s1_max) <= 3 ? '< 3%' : `${s1_min} - ${s1_max}%`,
      };
    case 'drainase':
      return {
        val: lahan.tipeDrainase,
        label: 'Tipe drainase',
        unit: '',
        actualStr: lahan.tipeDrainase,
        idealStr: formatTextIdeal(s1_text),
      };
    case 'tekstur_tanah':
      return {
        val: lahan.jenisTanah,
        label: 'Tekstur jenis tanah',
        unit: '',
        actualStr: lahan.jenisTanah,
        idealStr: formatTextIdeal(s1_text),
      };
    default:
      return { val: null, label: '', unit: '', actualStr: '', idealStr: '' };
  }
}

/**
 * Evaluasi kelayakan lahan menggunakan daftar fallback statis TANAMAN_DATABASE.
 */
export function cekKelayakan(lahan: Lahan, tanamanId: string): HasilEvaluasi {
  const tanaman = TANAMAN_DATABASE.find((t) => t.id === tanamanId);
  if (!tanaman) {
    throw new Error('Tanaman tidak terdaftar');
  }

  const kendala: string[] = [];
  const weights = {
    suhu: 20,
    curahHujan: 20,
    ph: 20,
    ketinggian: 10,
    jenisTanah: 10,
    drainase: 10,
  };

  const totalWeight = 90;
  let weightedScore = 0;
  let weightedPotentialScore = 0;

  const kebutuhanSuhu = tanaman.kebutuhanSuhu ?? { min: 20, max: 32 };
  const kebutuhanCurahHujan = tanaman.kebutuhanCurahHujan ?? { min: 100, max: 300 };
  const kebutuhanKetinggian = tanaman.kebutuhanKetinggian ?? { min: 0, max: 1500 };
  const tanahCocok = tanaman.tanahCocok ?? ['Lempung', 'Humus'];

  // 1. Suhu
  let suhuScore = weights.suhu;
  if (lahan.suhu < kebutuhanSuhu.min) {
    kendala.push(`Suhu terlalu rendah (${lahan.suhu}°C < Min: ${kebutuhanSuhu.min}°C)`);
    suhuScore = weights.suhu * 0.5;
  } else if (lahan.suhu > kebutuhanSuhu.max) {
    kendala.push(`Suhu terlalu tinggi (${lahan.suhu}°C > Max: ${kebutuhanSuhu.max}°C)`);
    suhuScore = weights.suhu * 0.8;
  }
  weightedScore += suhuScore;
  weightedPotentialScore += suhuScore;

  // 2. Curah Hujan
  let curahHujanScore = weights.curahHujan;
  if (lahan.curahHujan < kebutuhanCurahHujan.min) {
    kendala.push(`Curah hujan terlalu rendah (${lahan.curahHujan} mm/bln < Min: ${kebutuhanCurahHujan.min} mm/bln)`);
    curahHujanScore = weights.curahHujan * 0.5;
  } else if (lahan.curahHujan > kebutuhanCurahHujan.max) {
    kendala.push(`Curah hujan terlalu tinggi (${lahan.curahHujan} mm/bln > Max: ${kebutuhanCurahHujan.max} mm/bln)`);
    curahHujanScore = weights.curahHujan * 0.8;
  }
  weightedScore += curahHujanScore;
  weightedPotentialScore += curahHujanScore;

  // 3. pH
  const pHVal = parsePH(lahan.pH);
  let phScore = weights.ph;
  let phRating: SuitabilityRating = 'S1';
  if (pHVal < 5.5) {
    kendala.push(`pH tanah terlalu asam (${pHVal} < 5.5)`);
    phScore = weights.ph * 0.5;
    phRating = 'S3';
  } else if (pHVal > 7.5) {
    kendala.push(`pH tanah terlalu basa (${pHVal} > 7.5)`);
    phScore = weights.ph * 0.5;
    phRating = 'S3';
  }
  weightedScore += phScore;
  weightedPotentialScore += phRating === 'S3' ? phScore + (weights.ph - phScore) * 0.25 : phScore;

  // 4. Ketinggian
  let ketinggianScore = weights.ketinggian;
  if (lahan.ketinggian < kebutuhanKetinggian.min || lahan.ketinggian > kebutuhanKetinggian.max) {
    kendala.push(
      `Ketinggian lahan tidak ideal (${lahan.ketinggian} mdpl tidak dalam rentang ${kebutuhanKetinggian.min}-${kebutuhanKetinggian.max} mdpl)`
    );
    ketinggianScore = weights.ketinggian * 0.5;
  }
  weightedScore += ketinggianScore;
  weightedPotentialScore += ketinggianScore;

  // 5. Jenis Tanah
  let tanahScore = weights.jenisTanah;
  let tanahRating: SuitabilityRating = 'S1';
  if (!tanahCocok.includes(lahan.jenisTanah)) {
    kendala.push(`Jenis tanah tidak ideal (Tanaman butuh: ${tanahCocok.join('/')}, Lahan Anda: ${lahan.jenisTanah})`);
    tanahScore = 0;
    tanahRating = 'N';
  }
  weightedScore += tanahScore;
  weightedPotentialScore += tanahRating === 'N' ? tanahScore + (weights.jenisTanah - tanahScore) * 0.25 : tanahScore;

  // 6. Drainase
  const drainageIdealForBaik = ['Agak Baik', 'Baik', 'Agak Cepat', 'Cepat'];
  const isDrainageIdeal =
    tanaman.drainaseCocok === 'Baik'
      ? drainageIdealForBaik.includes(lahan.tipeDrainase)
      : lahan.tipeDrainase === tanaman.drainaseCocok;

  let drainaseScore = weights.drainase;
  let drainaseRating: SuitabilityRating = 'S1';
  if (!isDrainageIdeal) {
    kendala.push(`Kondisi drainase kurang ideal (Sistem drainase lahan terdeteksi ${lahan.tipeDrainase.toLowerCase()})`);
    drainaseScore = weights.drainase * 0.5;
    drainaseRating = 'S3';
  }
  weightedScore += drainaseScore;
  weightedPotentialScore += drainaseRating === 'S3' ? drainaseScore + (weights.drainase - drainaseScore) * 0.25 : drainaseScore;

  const skor = Math.max(0, Math.min(100, Math.round((weightedScore / totalWeight) * 100)));
  const skorPotensial = Math.max(0, Math.min(100, Math.round((weightedPotentialScore / totalWeight) * 100)));
  const layak = skorPotensial >= 50;

  let kebutuhanAirDaily = 5;
  if (tanamanId === 'padi') kebutuhanAirDaily = 8;
  else if (tanamanId === 'cabai') kebutuhanAirDaily = 4;
  else if (tanamanId === 'bawang') kebutuhanAirDaily = 3;

  let saranMitigasi = '';
  if (kendala.length > 0) {
    saranMitigasi = 'Rekomendasi Mitigasi Khusus:\n';
    if (lahan.curahHujan < kebutuhanCurahHujan.min) {
      saranMitigasi += '- Pasang instalasi irigasi tetes ekstra dan tampung air hujan menggunakan embung.\n';
    }
    if (lahan.curahHujan > kebutuhanCurahHujan.max) {
      saranMitigasi += '- Perdalam saluran drainase primer di sekitar bedengan untuk menghindari pembusukan akar.\n';
    }
    if (!tanahCocok.includes(lahan.jenisTanah)) {
      saranMitigasi += `- Tambahkan amelioran tanah (kompos/pupuk kandang sebanyak 2-3 kg/m²) untuk meningkatkan struktur tanah ${lahan.jenisTanah}.\n`;
    }
    if (['Sangat Terhambat', 'Terhambat', 'Agak Terhambat'].includes(lahan.tipeDrainase)) {
      saranMitigasi += '- Buat parit bedengan yang lebih tinggi (minimal 30cm) untuk mempercepat aliran air berlebih.\n';
    }
    if (lahan.riwayatHama === 'Ada') {
      saranMitigasi += '- Lakukan rotasi tanaman dengan leguminosa sebelum menanam dan gunakan pestisida nabati secara berkala.\n';
    }
  } else {
    saranMitigasi = 'Lahan Anda sangat ideal! Ikuti petunjuk perawatan dasar dan jaga kelembapan tanah agar panen optimal.';
  }

  return {
    layak,
    skor,
    skorPotensial,
    kendala,
    siklusPemupukan: DEFAULT_FERTILIZATION_CYCLE,
    kebutuhanAirDaily,
    saranMitigasi,
  };
}

/**
 * Evaluasi kelayakan lahan dinamis berbasis kriteria FAO/GAEZ dari database Supabase (Weighted Score).
 */
export function evaluasiLahanDinamis(lahan: Lahan, cropDb: TanamanWithKriteria): HasilEvaluasi {
  const kendala: string[] = [];
  const details: EvaluationDetail[] = [];

  const cropName = cropDb.nama || '';
  const kriteriaList = cropDb.kriteria_tanaman || [];

  let totalWeight = 0;
  let weightedScore = 0;
  let weightedPotentialScore = 0;

  for (const criterion of kriteriaList) {
    const parameter = normalizeParameterName(criterion.parameter);
    const resolved = resolveLandParameter(parameter, lahan, criterion);

    if (resolved.val === null || resolved.val === undefined) continue;

    const rating = evaluateCriterionRating(parameter, resolved.val, criterion);
    const weight = PARAMETER_WEIGHTS[parameter] || 10;
    totalWeight += weight;

    let paramScore = 0;
    if (rating === 'S1') {
      paramScore = weight;
    } else if (rating === 'S2') {
      paramScore = weight * 0.8;
      kendala.push(`${resolved.label} cukup sesuai (S2). Aktifkan pemantauan.`);
    } else if (rating === 'S3') {
      paramScore = weight * 0.5;
      kendala.push(`${resolved.label} kurang optimal (S3/Marginal). Butuh mitigasi.`);
    } else {
      paramScore = 0;
      kendala.push(`${resolved.label} tidak sesuai (N/Ekstrem). Berisiko tinggi.`);
    }

    weightedScore += paramScore;

    let paramPotentialScore = paramScore;
    if ((rating === 'S3' || rating === 'N') && REMEDIABLE_PARAMS.includes(parameter)) {
      paramPotentialScore = paramScore + (weight - paramScore) * 0.25;
    }
    weightedPotentialScore += paramPotentialScore;

    details.push({
      parameter,
      label: resolved.label,
      actual: resolved.actualStr,
      ideal: resolved.idealStr,
      rating,
    });
  }

  const skor = totalWeight > 0 ? Math.max(0, Math.min(100, Math.round((weightedScore / totalWeight) * 100))) : 100;
  const skorPotensial =
    totalWeight > 0 ? Math.max(0, Math.min(100, Math.round((weightedPotentialScore / totalWeight) * 100))) : 100;
  const layak = skorPotensial >= 50;

  let kebutuhanAirDaily = 5;
  const nameLower = cropName.toLowerCase();
  if (nameLower.includes('padi')) kebutuhanAirDaily = 8;
  else if (nameLower.includes('cabai') || nameLower.includes('bawang') || nameLower.includes('selada')) {
    kebutuhanAirDaily = 4;
  } else if (nameLower.includes('kaktus') || nameLower.includes('lidah buaya')) {
    kebutuhanAirDaily = 2;
  }

  let saranMitigasi = '';
  if (kendala.length > 0) {
    saranMitigasi = 'Rekomendasi Langkah Mitigasi:\n';
    const hasIssue = (param: string) => kendala.some((k) => k.toLowerCase().includes(param));

    if (hasIssue('suhu')) {
      saranMitigasi += '- Suhu ekstrem: Gunakan naungan net/mulsa organik untuk mereduksi penguapan berlebih.\n';
    }
    if (hasIssue('curah hujan')) {
      saranMitigasi += '- Curah hujan bermasalah: Buat tampungan air (embung) untuk kemarau, atau perluas drainase untuk musim basah.\n';
    }
    if (hasIssue('keasaman') || hasIssue('ph')) {
      saranMitigasi += '- pH kurang netral: Taburkan kapur dolomit jika asam (pH rendah), atau belerang/pupuk organik jika basa.\n';
    }
    if (hasIssue('lereng')) {
      saranMitigasi += '- Lereng curam: Terapkan metode terasering / sabuk gunung pada bedengan sawah.\n';
    }
    if (hasIssue('drainase')) {
      saranMitigasi += '- Drainase terhambat: Tinggikan parit bedengan sawah (min. 30 cm) untuk melancarkan sirkulasi air.\n';
    }
    if (hasIssue('tanah')) {
      saranMitigasi += '- Struktur tanah kurang ideal: Tambahkan kompos/amelioran organik guna gemburkan media tanam.\n';
    }
  } else {
    saranMitigasi = 'Kondisi lahan sangat prima! Lanjutkan perawatan dasar sesuai dengan panduan siklus pemupukan.';
  }

  return {
    layak,
    skor,
    skorPotensial,
    kendala,
    siklusPemupukan: DEFAULT_FERTILIZATION_CYCLE,
    kebutuhanAirDaily,
    saranMitigasi,
    details,
  };
}

/**
 * Evaluasi kelayakan lahan menggunakan metode FAO Limiting Factor (minimum suitability class)
 * untuk endpoint API `/api/lands/[id]/evaluate`.
 */
export function evaluasiLahanLimitingFactor(
  lahan: Pick<Lahan, 'suhu' | 'curahHujan' | 'ketinggian' | 'pH' | 'slope' | 'tipeDrainase' | 'jenisTanah'>,
  kriteriaList: KriteriaTanaman[]
) {
  let minRank = 4;
  const details: Record<string, { value: string; rating: SuitabilityRating; label: string }> = {};

  for (const criterion of kriteriaList) {
    const parameter = normalizeParameterName(criterion.parameter);
    const resolved = resolveLandParameter(parameter, lahan, criterion);

    if (resolved.val === null || resolved.val === undefined) continue;

    const rating = evaluateCriterionRating(parameter, resolved.val, criterion);
    const rank = SUITABILITY_RANKS[rating] || 1;
    if (rank < minRank) {
      minRank = rank;
    }

    details[parameter] = {
      value: `${resolved.val}${resolved.unit}`,
      rating,
      label: RATING_LABELS[rating],
    };
  }

  const overallRating = RANK_TO_SUITABILITY[minRank] || 'N';
  return {
    class: overallRating,
    label: RATING_LABELS[overallRating],
    details,
  };
}

export function cariAlternatif(lahan: Lahan): { tanaman: TanamanWithKriteria; evaluasi: HasilEvaluasi }[] {
  return TANAMAN_DATABASE.map((tanaman) => ({
    tanaman,
    evaluasi: cekKelayakan(lahan, tanaman.id),
  })).sort((a, b) => b.evaluasi.skor - a.evaluasi.skor);
}

export function cariAlternatifDinamis(
  lahan: Lahan,
  cropsDbList: TanamanWithKriteria[]
): { tanaman: TanamanWithKriteria; evaluasi: HasilEvaluasi }[] {
  return cropsDbList
    .map((crop) => ({
      tanaman: crop,
      evaluasi: evaluasiLahanDinamis(lahan, crop),
    }))
    .sort((a, b) => b.evaluasi.skor - a.evaluasi.skor);
}
