/**
 * Menghitung luas poligon lahan dalam satuan meter persegi (m²)
 * menggunakan rumus Shoelace berbasis proyeksi lokal koordinat lintang/bujur.
 */
export function calculatePolygonArea(coords: [number, number][]): number {
  if (coords.length < 3) return 0;

  let totalArea = 0;
  const metersPerDegree = 111300;

  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    const x1 = coords[i][1] * metersPerDegree * Math.cos((coords[i][0] * Math.PI) / 180);
    const y1 = coords[i][0] * metersPerDegree;
    const x2 = coords[j][1] * metersPerDegree * Math.cos((coords[j][0] * Math.PI) / 180);
    const y2 = coords[j][0] * metersPerDegree;

    totalArea += x1 * y2 - x2 * y1;
  }

  return Math.abs(totalArea / 2);
}

/**
 * Menghitung titik pusat (centroid) rata-rata dari sekumpulan koordinat poligon.
 */
export function getPolygonCentroid(coords: [number, number][]): [number, number] {
  if (coords.length === 0) return [-2.5489, 118.0148]; // Default pusat Indonesia
  const avgLat = coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
  const avgLng = coords.reduce((sum, c) => sum + c[1], 0) / coords.length;
  return [avgLat, avgLng];
}

/**
 * Memformat timestamp ISO menjadi waktu relatif dalam Bahasa Indonesia.
 */
export function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays === 1) return 'Kemarin';
    if (diffDays < 7) return `${diffDays} hari lalu`;

    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}
