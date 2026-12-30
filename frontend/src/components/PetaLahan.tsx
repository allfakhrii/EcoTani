'use client';

import { useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, Polygon, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { motion, useDragControls } from 'framer-motion';
import { Check, ChevronDown, ChevronUp, Layers, MapPin, RefreshCw } from 'lucide-react';
import { calculatePolygonArea, getPolygonCentroid } from '@/lib/geo';
import { showAlertModal } from '@/lib/swal';
import { cn } from '@/lib/utils';
import { fetchSoilAndElevation } from '@/services/geospatialService';
import { getTanaman } from '@/services/landService';
import { Lahan, Tanaman } from '@/types';

const getMarkerIcon = () =>
  new L.Icon({
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 300);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

function MapClickHandler({
  setPoints,
}: {
  setPoints: React.Dispatch<React.SetStateAction<[number, number][]>>;
}) {
  useMapEvents({
    click(e) {
      const newPoint: [number, number] = [e.latlng.lat, e.latlng.lng];
      setPoints((prev) => [...prev, newPoint]);
    },
  });
  return null;
}

interface PetaLahanProps {
  onSaveLahan: (lahanData: Omit<Lahan, 'id' | 'status'>) => void;
  savedLahans: Lahan[];
  onClose: () => void;
  initialLahan?: Lahan;
}

export default function PetaLahan({
  onSaveLahan,
  savedLahans,
  onClose,
  initialLahan,
}: PetaLahanProps) {
  const [points, setPoints] = useState<[number, number][]>(initialLahan?.koordinat || []);
  const [landName, setLandName] = useState(initialLahan?.nama || '');
  const [tanamanId] = useState<string>(initialLahan?.tanaman_id || '');
  const [, setTanamanList] = useState<Tanaman[]>([]);
  const [soilType, setSoilType] = useState<Lahan['jenisTanah']>(
    initialLahan?.jenisTanah || 'Lempung'
  );
  const [drainage, setDrainage] = useState<Lahan['tipeDrainase']>(
    initialLahan?.tipeDrainase || 'Baik'
  );
  const [pestHistory, setPestHistory] = useState<Lahan['riwayatHama']>(
    initialLahan?.riwayatHama || 'Tidak'
  );
  const [pHLevel, setPHLevel] = useState<string>(
    initialLahan?.pH?.toString() || 'Netral (6.5 - 7.5)'
  );
  const [isAutoDetected, setIsAutoDetected] = useState(false);
  const [isFetchingPH, setIsFetchingPH] = useState(false);
  const [isSoilAutoDetected, setIsSoilAutoDetected] = useState(false);
  const [clayLevel, setClayLevel] = useState<number | undefined>(initialLahan?.clay);
  const [sandLevel, setSandLevel] = useState<number | undefined>(initialLahan?.sand);
  const [cecLevel, setCecLevel] = useState<number | undefined>(initialLahan?.cec);
  const [slopeLevel, setSlopeLevel] = useState<string>(
    initialLahan?.slope !== undefined ? String(initialLahan.slope) : 'Datar (<3%)'
  );
  const [isSlopeAutoDetected, setIsSlopeAutoDetected] = useState(false);
  const [isFetchingSlope, setIsFetchingSlope] = useState(false);
  const [detectedSlopePct, setDetectedSlopePct] = useState<string>('');
  const lastDetectedCentroid = useRef<string | null>(null);
  const hasShownError = useRef<boolean>(false);

  const [isSatellite, setIsSatellite] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const dragControls = useDragControls();
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  const [stats, setStats] = useState<{
    ketinggian: number;
    curahHujan: number;
    suhu: number;
    luas: number;
  } | null>(
    initialLahan
      ? {
          ketinggian: initialLahan.ketinggian,
          curahHujan: initialLahan.curahHujan,
          suhu: initialLahan.suhu,
          luas: initialLahan.luas,
        }
      : null
  );

  useEffect(() => {
    const handleResize = () => setIsMobileDevice(window.innerWidth < 1024);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!initialLahan) {
      showAlertModal(
        'Panduan Menggambar Lahan',
        'Silakan ketuk/klik pada peta minimal di 3 titik koordinat untuk menggambar batas area lahan sawah Anda. Setelah selesai, isi informasi detail lahan di panel bawah.',
        'info'
      );
    }
  }, [initialLahan]);

  useEffect(() => {
    getTanaman().then(setTanamanList);
  }, []);

  // Ambil data elevasi, iklim dasar, dan SoilGrids melalui backend API saat poligon >= 3 titik
  useEffect(() => {
    if (points.length < 3) return;

    const lats = points.map((p) => p[0]);
    const lngs = points.map((p) => p[1]);
    const deltaLat = Math.max(...lats) - Math.min(...lats);
    const deltaLng = Math.max(...lngs) - Math.min(...lngs);

    const MIN_COORD_DELTA = 0.00001;
    const isTooSmallCoords = deltaLat < MIN_COORD_DELTA && deltaLng < MIN_COORD_DELTA;
    const area = isTooSmallCoords ? 0 : calculatePolygonArea(points);
    const luas = Math.round(area);
    const isTooSmall = isTooSmallCoords || area < 1.0;
    const finalLuas = isTooSmall ? Math.max(1, luas) : luas;

    const [lat, lng] = getPolygonCentroid(points);
    const centroidKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;

    if (lastDetectedCentroid.current === centroidKey) {
      return;
    }
    lastDetectedCentroid.current = centroidKey;

    const controller = new AbortController();
    let active = true;

    const loadGeospatialData = async () => {
      if (isTooSmall) {
        if (!hasShownError.current) {
          hasShownError.current = true;
          await showAlertModal(
            'Pendeteksian Gagal',
            'Gagal mendeteksi otomatis karena area terlalu kecil, silakan isi parameter secara manual',
            'warning'
          );
        }
        return;
      }

      setIsFetchingPH(true);
      setIsFetchingSlope(true);
      setIsSoilAutoDetected(false);

      try {
        const data = await fetchSoilAndElevation(lat, lng, controller.signal);
        if (!active) return;

        setStats({
          ketinggian: data.ketinggian,
          curahHujan: data.curahHujan,
          suhu: data.suhu,
          luas: finalLuas,
        });

        setPHLevel(data.pHLabel);
        setIsAutoDetected(data.autoDetected.ph);
        setSoilType(data.jenisTanah);
        setClayLevel(data.clay);
        setSandLevel(data.sand);
        setCecLevel(data.cec);
        setIsSoilAutoDetected(data.autoDetected.soil);
        setSlopeLevel(data.slopeLabel);
        setDetectedSlopePct(data.slopePct);
        setIsSlopeAutoDetected(data.autoDetected.slope);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (!active) return;
        setStats({
          ketinggian: 150,
          curahHujan: 200,
          suhu: 28,
          luas: finalLuas,
        });
      } finally {
        if (active) {
          setIsFetchingPH(false);
          setIsFetchingSlope(false);
        }
      }
    };

    loadGeospatialData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [points]);

  const handleReset = () => {
    setPoints([]);
    setStats(null);
    lastDetectedCentroid.current = null;
    hasShownError.current = false;
    setIsAutoDetected(false);
    setIsFetchingPH(false);
    setIsSoilAutoDetected(false);
    setIsSlopeAutoDetected(false);
    setIsFetchingSlope(false);
    setDetectedSlopePct('');
    setClayLevel(undefined);
    setSandLevel(undefined);
    setCecLevel(undefined);
  };

  const handleSave = async () => {
    if (!landName.trim()) {
      await showAlertModal(
        'Informasi Kurang',
        'Silakan masukkan nama lahan terlebih dahulu.',
        'warning'
      );
      return;
    }
    if (points.length < 3) {
      await showAlertModal(
        'Batas Lahan Kosong',
        'Silakan tandai minimal 3 titik di peta untuk membentuk batas lahan.',
        'warning'
      );
      return;
    }

    if (stats) {
      onSaveLahan({
        nama: landName,
        luas: stats.luas,
        koordinat: points,
        centroid: getPolygonCentroid(points),
        ketinggian: stats.ketinggian,
        curahHujan: stats.curahHujan,
        suhu: stats.suhu,
        tipeDrainase: drainage,
        jenisTanah: soilType,
        riwayatHama: pestHistory,
        pH: pHLevel ? parseFloat(String(pHLevel).replace(/[^0-9.]/g, '')) || undefined : undefined,
        slope: slopeLevel
          ? parseFloat(String(slopeLevel).replace(/[^0-9.]/g, '')) || undefined
          : undefined,
        clay: clayLevel,
        sand: sandLevel,
        cec: cecLevel,
        tanaman_id: tanamanId || undefined,
      });
      handleReset();
      setLandName('');
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] lg:grid lg:grid-cols-3 lg:gap-6 lg:h-[calc(100vh-12rem)] lg:min-h-[500px]">
      <style>{`
        @media (max-width: 1023px) {
          .leaflet-top { top: 70px !important; left: 6px !important; }
          .leaflet-bottom { bottom: 70px !important; right: 6px !important; }
          .leaflet-left { left: 6px !important; }
          .leaflet-right { right: 6px !important; }
          .leaflet-control-attribution { margin: 0 !important; }
        }
        @media (min-width: 1024px) {
          .leaflet-top { top: 8px !important; left: 8px !important; }
          .leaflet-bottom { bottom: 8px !important; right: 8px !important; }
          .leaflet-left { left: 8px !important; }
          .leaflet-right { right: 8px !important; }
          .leaflet-control-attribution { margin: 0 !important; }
        }
      `}</style>

      {/* Peta Geospatial (Leaflet) */}
      <div className="fixed inset-0 w-full h-full z-0 lg:relative lg:col-span-2 lg:border lg:border-white/10 lg:rounded-2xl lg:overflow-hidden lg:h-full shrink-0">
        <button
          onClick={() => setIsSatellite(!isSatellite)}
          className="absolute top-[70px] right-1.5 z-[400] lg:top-2 lg:right-2 bg-bg-card/90 hover:bg-bg-card backdrop-blur-md px-3 py-2 rounded-xl border border-white/20 shadow-lg flex items-center gap-2 text-xs font-semibold text-primary-light transition-all cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>{isSatellite ? 'Ubah ke Peta Jalan' : 'Ubah ke Satelit'}</span>
        </button>

        <MapContainer
          center={initialLahan ? initialLahan.centroid : [-2.5489, 118.0148]}
          zoom={initialLahan ? 15 : 5}
          maxZoom={22}
          scrollWheelZoom={true}
          style={{ width: '100%', height: '100%' }}
          className={isSatellite ? 'satellite-mode' : 'osm-mode'}
        >
          <TileLayer
            key={isSatellite ? 'sat' : 'osm'}
            attribution='&copy; <a href="https://maps.google.com">Google Maps</a>'
            url={
              isSatellite
                ? 'https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
                : 'https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'
            }
            subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
            maxZoom={22}
            maxNativeZoom={21}
            detectRetina={true}
          />
          <MapResizer />
          <MapClickHandler setPoints={setPoints} />

          {points.map((pt, idx) => (
            <Marker key={`new-pt-${idx}`} position={pt} icon={getMarkerIcon()}>
              <Popup>Titik {idx + 1}</Popup>
            </Marker>
          ))}

          {points.length >= 3 && (
            <Polygon
              positions={points}
              pathOptions={{ fillColor: '#00a859', fillOpacity: 0.25, color: '#22c55e', weight: 3 }}
            />
          )}

          {savedLahans.map((lahan) => (
            <Polygon
              key={lahan.id}
              positions={lahan.koordinat}
              pathOptions={{
                fillColor:
                  lahan.status === 'sedang-ditanam'
                    ? '#22c55e'
                    : lahan.status === 'siap-panen'
                      ? '#f59e0b'
                      : '#3b82f6',
                fillOpacity: 0.15,
                color:
                  lahan.status === 'sedang-ditanam'
                    ? '#10b981'
                    : lahan.status === 'siap-panen'
                      ? '#f59e0b'
                      : '#3b82f6',
                weight: 2,
                dashArray: '4',
              }}
            >
              <Popup>
                <div className="text-sm">
                  <h4 className="font-bold text-gray-900">{lahan.nama}</h4>
                  <p className="text-gray-600 text-xs">
                    Luas: {lahan.luas.toLocaleString('id-ID')} m²
                  </p>
                  <p className="text-gray-600 text-xs">
                    Status:{' '}
                    <span
                      className={`font-bold ${
                        lahan.status === 'sedang-ditanam'
                          ? 'text-emerald-600'
                          : lahan.status === 'siap-panen'
                            ? 'text-amber-600'
                            : 'text-blue-600'
                      }`}
                    >
                      {lahan.status === 'sedang-ditanam'
                        ? 'Sedang Ditanam'
                        : lahan.status === 'siap-panen'
                          ? 'Siap Panen'
                          : 'Kosong'}
                    </span>
                  </p>
                </div>
              </Popup>
            </Polygon>
          ))}
        </MapContainer>

        {points.length > 0 && (
          <button
            onClick={handleReset}
            className="absolute bottom-[105px] right-2 z-[400] lg:bottom-8 lg:right-2 bg-red-600 hover:bg-red-700 text-white font-bold p-2.5 rounded-full shadow-lg flex items-center justify-center gap-1.5 transition-all text-xs"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset Titik</span>
          </button>
        )}
      </div>

      {/* Form Data Lahan */}
      <motion.div
        drag={isMobileDevice ? 'y' : false}
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.1, bottom: 0.6 }}
        onDragEnd={(_event, info) => {
          if (info.offset.y < -50) setIsExpanded(true);
          else if (info.offset.y > 50) setIsExpanded(false);
        }}
        animate={isMobileDevice ? (isExpanded ? 'expanded' : 'collapsed') : 'desktop'}
        variants={{
          collapsed: { height: '64px', y: 0 },
          expanded: { height: '80vh', y: 0 },
          desktop: { height: 'auto', y: 0 },
        }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={cn(
          'bg-bg-card border-white/10 p-6 flex flex-col justify-between',
          'fixed bottom-0 left-0 right-0 w-full rounded-t-3xl border-t border-x shadow-2xl z-[401] overflow-hidden',
          'lg:relative lg:translate-y-0 lg:h-auto lg:border lg:rounded-2xl lg:z-10 lg:col-span-1 lg:shadow-none lg:overflow-y-auto lg:flex'
        )}
      >
        <div
          className="lg:hidden flex flex-col items-center justify-center cursor-pointer pb-4 border-b border-white/5 select-none touch-none"
          onPointerDown={(e) => dragControls.start(e)}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="w-12 h-1 bg-zinc-600 rounded-full mb-2" />
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-300">
            <MapPin className="w-4 h-4 text-primary-light" />
            <span>Informasi Lahan</span>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </div>
        </div>

        <div
          className={cn(
            'flex-grow space-y-4 pt-2 lg:pt-0',
            isExpanded ? 'overflow-y-auto pr-1' : 'overflow-hidden lg:overflow-y-auto'
          )}
        >
          <h3 className="hidden lg:flex text-xl font-bold mb-5 items-center gap-2 text-white border-b border-white/5 pb-3">
            <MapPin className="w-5 h-5 text-primary-light" />
            <span>Informasi Lahan</span>
          </h3>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Nama Lahan / Sawah
            </label>
            <input
              type="text"
              placeholder="Contoh: Sawah Lor 01"
              value={landName}
              onChange={(e) => setLandName(e.target.value)}
              className="w-full bg-bg-dark border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-all text-sm"
            />
          </div>

          {points.length < 3 ? (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-4 text-xs text-primary-light leading-relaxed">
              <strong>Panduan:</strong> Klik minimal 3 kali pada peta di sebelah kiri untuk menandai sudut-sudut bidang sawah Anda. Peta akan otomatis terhubung membentuk bidang poligon.
            </div>
          ) : (
            <div className="bg-bg-dark border border-white/10 rounded-xl p-4 mb-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-500 block mb-0.5">Luas Lahan</span>
                <strong className="text-white text-sm">
                  {stats ? stats.luas.toLocaleString('id-ID') : 0} m²
                </strong>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">Ketinggian</span>
                <strong className="text-white text-sm">{stats ? stats.ketinggian : 0} mdpl</strong>
              </div>
              <div className="mt-1">
                <span className="text-gray-500 block mb-0.5">Suhu Rata-rata</span>
                <strong className="text-white text-sm">{stats ? stats.suhu : 0} °C</strong>
              </div>
              <div className="mt-1">
                <span className="text-gray-500 block mb-0.5">Curah Hujan</span>
                <strong className="text-white text-sm">
                  {stats ? stats.curahHujan : 0} mm/bln
                </strong>
              </div>
            </div>
          )}

          {points.length > 0 && (
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Titik Koordinat ({points.length})
              </label>
              <div className="bg-bg-dark border border-white/10 rounded-xl p-3 max-h-32 overflow-y-auto space-y-2">
                {points.map((pt, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-xs border-b border-white/5 pb-2 last:border-0 last:pb-0"
                  >
                    <span className="text-gray-400">P{idx + 1}</span>
                    <span className="text-white font-mono bg-white/5 px-2 py-1 rounded tracking-tight">
                      {pt[0].toFixed(5)}, {pt[1].toFixed(5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 border-t border-white/5 pt-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Jenis Tanah / Tekstur
                </label>
                {isSoilAutoDetected && (
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1 animate-pulse">
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" /> Otomatis (Satelit
                    {clayLevel !== undefined ? `: Clay ${clayLevel}%, Sand ${sandLevel}%` : ''})
                  </span>
                )}
              </div>
              <select
                value={soilType}
                onChange={(e) => {
                  setSoilType(e.target.value as Lahan['jenisTanah']);
                  setIsSoilAutoDetected(false);
                }}
                className="w-full bg-bg-dark border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-all text-sm mb-4"
              >
                <option value="Humus">Tanah Humus (Subur/Organik)</option>
                <option value="Lempung">Tanah Lempung (Baik Tahan Air)</option>
                <option value="Pasir">Tanah Pasir (Sarang Air/Poros)</option>
                <option value="Gambut">Tanah Gambut (Asam/Rawa)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Tingkat Keasaman (pH)
                </label>
                {isAutoDetected && (
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1 animate-pulse">
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" /> Otomatis (Satelit)
                  </span>
                )}
                {isFetchingPH && (
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Mendeteksi pH...
                  </span>
                )}
              </div>
              <select
                value={pHLevel}
                onChange={(e) => {
                  setPHLevel(e.target.value);
                  setIsAutoDetected(false);
                }}
                className="w-full bg-bg-dark border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-all text-sm"
              >
                <option value="Sangat Asam (< 5.5)">Sangat Asam (&lt; 5.5)</option>
                <option value="Asam (5.5 - 6.5)">Asam (5.5 - 6.5)</option>
                <option value="Netral (6.5 - 7.5)">Netral (6.5 - 7.5) - Optimal</option>
                <option value="Basa (> 7.5)">Basa (&gt; 7.5)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Kemiringan Lereng (Topografi)
                </label>
                {isSlopeAutoDetected && (
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1 animate-pulse">
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" /> Otomatis (Satelit:{' '}
                    {detectedSlopePct})
                  </span>
                )}
                {isFetchingSlope && (
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Mendeteksi lereng...
                  </span>
                )}
              </div>
              <select
                value={slopeLevel}
                onChange={(e) => {
                  setSlopeLevel(e.target.value);
                  setIsSlopeAutoDetected(false);
                }}
                className="w-full bg-bg-dark border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-all text-sm"
              >
                <option value="Datar (<3%)">Datar (&lt;3%)</option>
                <option value="Landai (3-8%)">Landai (3-8%) - Optimal</option>
                <option value="Agak Curam (8-16%)">Agak Curam (8-16%)</option>
                <option value="Curam (>16%)">Curam (&gt;16%)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Drainase Air
                </label>
                <select
                  value={drainage}
                  onChange={(e) => setDrainage(e.target.value as Lahan['tipeDrainase'])}
                  className="w-full bg-bg-dark border border-white/10 rounded-xl px-3 py-3 text-white focus:outline-none focus:border-primary transition-all text-xs"
                >
                  <option value="Sangat Terhambat">Sangat Terhambat</option>
                  <option value="Terhambat">Terhambat</option>
                  <option value="Agak Terhambat">Agak Terhambat</option>
                  <option value="Agak Baik">Agak Baik</option>
                  <option value="Baik">Baik</option>
                  <option value="Agak Cepat">Agak Cepat</option>
                  <option value="Cepat">Cepat</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Riwayat Hama
                </label>
                <select
                  value={pestHistory}
                  onChange={(e) => setPestHistory(e.target.value as Lahan['riwayatHama'])}
                  className="w-full bg-bg-dark border border-white/10 rounded-xl px-3 py-3 text-white focus:outline-none focus:border-primary transition-all text-xs"
                >
                  <option value="Tidak">Bebas Hama</option>
                  <option value="Ada">Sering Terserang Hama</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6 border-t border-white/5 pt-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-white/10 hover:bg-white/5 text-gray-300 font-semibold text-sm transition-all text-center"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={points.length < 3}
            className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-emerald-600 disabled:bg-emerald-950/40 disabled:text-emerald-700/60 text-white font-bold text-sm transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-primary/20"
          >
            <Check className="w-4 h-4" />
            <span>{initialLahan ? 'Perbarui Lahan' : 'Simpan Lahan'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
