import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Minus, 
  Compass, 
  SlidersHorizontal, 
  ExternalLink,
  Route,
  X
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RoadEvent, MenuView } from '../../types';

interface MapViewProps {
  events: RoadEvent[];
  onSelectEvent: (event: RoadEvent) => void;
  onNavigate: (view: MenuView) => void;
}

// Custom Map Controller to programmatically pan/zoom
const MapController: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    map.setView(center, zoom, { animate: true, duration: 0.75 });
  }, [center, zoom, map]);
  return null;
};

// Custom Zoom Controls component that hooks into Leaflet map instance
const ZoomControls: React.FC<{ onRecenter: () => void }> = ({ onRecenter }) => {
  const map = useMap();
  return (
    <div className="flex flex-col gap-2 pointer-events-auto">
      <div className="bg-[#0F172A]/90 backdrop-blur-md rounded-lg border border-slate-700 p-1 flex flex-col shadow-xl">
        <button
          onClick={() => map.zoomIn()}
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
          title="Zoom In"
        >
          <Plus className="w-4 h-4" />
        </button>
        <div className="h-px bg-slate-800" />
        <button
          onClick={() => map.zoomOut()}
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
          title="Zoom Out"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      <button
        onClick={onRecenter}
        className="p-2 bg-[#0F172A]/90 backdrop-blur-md text-slate-300 hover:text-white rounded-lg border border-slate-700 shadow-xl hover:bg-slate-800 transition-colors flex items-center justify-center"
        title="Recenter Map"
      >
        <Compass className="w-4 h-4" />
      </button>
    </div>
  );
};

export const MapView: React.FC<MapViewProps> = ({
  events,
  onSelectEvent,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLayer, setActiveLayer] = useState<'all' | 'traffic' | 'sensors' | 'hazards'>('all');
  const [basemapStyle, setBasemapStyle] = useState<'osm' | 'carto_light' | 'carto_dark' | 'satellite'>('osm');
  const [is3DMode, setIs3DMode] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');
  const [showLayerPanel, setShowLayerPanel] = useState(false);

  // State for road status GIS layer
  const [roadGeoData, setRoadGeoData] = useState<any>(null);
  const [showRoadStatusLayer, setShowRoadStatusLayer] = useState<boolean>(true);
  const [roadFilter, setRoadFilter] = useState<'all' | 'nasional' | 'provinsi' | 'kota'>('all');
  const [selectedRoad, setSelectedRoad] = useState<{
    id: string;
    nama_jalan: string;
    status: 'Jalan Nasional' | 'Jalan Provinsi' | 'Jalan Kota';
    kewenangan: string;
    fungsi: string;
    panjang_km: number;
    tipe_perkerasan: string;
    sumber_data?: string;
    terverifikasi?: boolean;
    kecamatan?: string;
    kelurahan?: string;
    riwayat_pemeliharaan_count?: number;
    pemeliharaan_terakhir?: string;
    kegiatan_terakhir?: string;
    dishub_vc_ratio?: number;
    dishub_los?: string;
    dishub_kecepatan_kmh?: number;
    iri_bina_marga?: number;
    lebar_m?: number;
  } | null>(null);

  useEffect(() => {
    fetch('/surabaya_road_status.geojson')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (!text) throw new Error('Empty response');
        return JSON.parse(text);
      })
      .then((data) => setRoadGeoData(data))
      .catch(() => setRoadGeoData(null)); // Belum ada data jalan resmi: layer disembunyikan
  }, []);

  const getRoadColor = (status: string) => {
    switch (status) {
      case 'Jalan Nasional': return '#ef4444'; // Red
      case 'Jalan Provinsi': return '#3b82f6'; // Blue
      case 'Jalan Kota':     return '#10b981'; // Emerald
      default:               return '#94a3b8'; // Slate
    }
  };

  const roadStyle = (feature: any) => {
    const status = feature?.properties?.status;
    const weight = status === 'Jalan Nasional' ? 4.5 : status === 'Jalan Provinsi' ? 4 : 2.5;
    const opacity = status === 'Jalan Kota' ? 0.78 : 0.9;
    return {
      color: getRoadColor(status),
      weight,
      opacity,
    };
  };

  const roadFilterFn = (feature: any) => {
    if (!feature?.properties) return false;
    if (roadFilter === 'all') return true;
    if (roadFilter === 'nasional') return feature.properties.status === 'Jalan Nasional';
    if (roadFilter === 'provinsi') return feature.properties.status === 'Jalan Provinsi';
    if (roadFilter === 'kota') return feature.properties.status === 'Jalan Kota';
    return true;
  };

  const onEachRoadFeature = (feature: any, layer: any) => {
    if (!feature?.properties) return;
    const p = feature.properties;
    const color = getRoadColor(p.status);

    layer.bindTooltip(`
      <div style="font-family: ui-sans-serif, system-ui, sans-serif; font-size: 11px; padding: 2px;">
        <div style="font-weight: 700; color: #0f172a;">${p.nama_jalan}</div>
        <div style="color: ${color}; font-weight: 600; margin-top: 2px;">● ${p.status}</div>
        <div style="color: #64748b; font-size: 10px;">${p.kewenangan}</div>
      </div>
    `, { sticky: true, opacity: 0.95 });

    layer.on({
      mouseover: (e: any) => {
        e.target.setStyle({ weight: 7, opacity: 1 });
        if (e.target.bringToFront) e.target.bringToFront();
      },
      mouseout: (e: any) => {
        e.target.setStyle({
          weight: p.status === 'Jalan Nasional' ? 4.5 : p.status === 'Jalan Provinsi' ? 4 : 2.5,
          opacity: p.status === 'Jalan Kota' ? 0.78 : 0.9
        });
      },
      click: () => {
        setSelectedRoad(p);
      }
    });
  };

  // Map state for reactive controller
  const [mapCenter, setMapCenter] = useState<[number, number]>([-7.275, 112.745]);
  const [mapZoom, setMapZoom] = useState(13);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];

  // Smoothly center and zoom to selected event
  useEffect(() => {
    if (selectedEvent?.mapCoordinates?.lat && selectedEvent?.mapCoordinates?.lng) {
      setMapCenter([selectedEvent.mapCoordinates.lat, selectedEvent.mapCoordinates.lng]);
      setMapZoom(15);
    }
  }, [selectedEventId, selectedEvent]);

  const handleRecenter = () => {
    setMapCenter([-7.275, 112.745]);
    setMapZoom(13);
  };

  const filteredEvents = events.filter((e) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.title.toLowerCase().includes(q) ||
      e.location.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.city.toLowerCase().includes(q)
    );
  });

  // Custom Leaflet DivIcon factory to keep UI styles consistent without loading external PNGs
  const createCustomIcon = (priority: 'HIGH' | 'MEDIUM' | 'LOW', isSelected: boolean) => {
    const colorClass = priority === 'HIGH' ? 'bg-red-600' : priority === 'MEDIUM' ? 'bg-amber-500' : 'bg-blue-600';
    const ringClass = isSelected ? 'ring-4 ring-blue-500/50 scale-125 z-50' : 'hover:scale-110';
    const pingClass = priority === 'HIGH' ? '<span class="absolute w-8 h-8 rounded-full bg-red-500/50 animate-ping"></span>' : '';
    
    return L.divIcon({
      html: `
        <div class="relative flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2">
          ${pingClass}
          <div class="w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-xl text-xs font-bold text-white transition-transform ${colorClass} ${ringClass}">
            !
          </div>
        </div>
      `,
      className: 'bg-transparent border-none',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });
  };

  const mapStyle = is3DMode ? {
    transform: 'perspective(600px) rotateX(25deg) translateY(-20px) scale(1.05)',
    transition: 'transform 0.5s ease-out',
  } : {
    transform: 'none',
    transition: 'transform 0.5s ease-out',
  };

  return (
    <div id="map-monitor-view" className="relative w-full h-[calc(100vh-4rem-3.5rem)] bg-slate-950 overflow-hidden flex flex-col">
      {/* Top Floating Action Bar */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        {/* Search Bar */}
        <div className="pointer-events-auto w-full max-w-md bg-[#0F172A]/90 backdrop-blur-md rounded-lg border border-slate-700 shadow-xl p-1.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search road, sector code, or incident ID..."
            className="bg-transparent border-none text-xs text-white placeholder:text-slate-400 focus:outline-hidden w-full py-1"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-white px-2"
            >
              Clear
            </button>
          )}
        </div>

        {/* Mode Switchers */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#0F172A]/90 backdrop-blur-md rounded-lg border border-slate-700 p-1 shadow-xl">
          <button
            onClick={() => setIs3DMode(!is3DMode)}
            className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
              is3DMode ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {is3DMode ? '3D Oblique' : '2D Planar'}
          </button>
          <div className="w-px h-4 bg-slate-700" />
          <button
            onClick={() => setShowLayerPanel(!showLayerPanel)}
            className={`px-2.5 py-1 rounded text-xs flex items-center gap-1.5 font-medium transition-colors ${
              showLayerPanel ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Layers</span>
          </button>
        </div>
      </div>

      {/* Layer selector drawer */}
      {showLayerPanel && (
        <div className="absolute top-18 right-4 z-[1000] bg-[#0F172A]/95 backdrop-blur-md border border-slate-700 p-3 rounded-lg shadow-2xl w-64 text-xs text-slate-200">
          {/* Basemap Tile Switcher */}
          <div className="font-bold text-white mb-2 pb-1 border-b border-slate-800 flex items-center justify-between">
            <span>Pilihan Tampilan Peta</span>
          </div>
          <div className="space-y-1.5 mb-3 pb-2 border-b border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={basemapStyle === 'osm'} 
                onChange={() => setBasemapStyle('osm')}
                name="basemap" 
                className="text-blue-600"
              />
              <span>OpenStreetMap Standar (Terang)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={basemapStyle === 'carto_light'} 
                onChange={() => setBasemapStyle('carto_light')}
                name="basemap" 
                className="text-blue-600"
              />
              <span>Carto Positron (Minimalis Bersih)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={basemapStyle === 'carto_dark'} 
                onChange={() => setBasemapStyle('carto_dark')}
                name="basemap" 
                className="text-blue-600"
              />
              <span>Carto Dark (Gelap / Command Center)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={basemapStyle === 'satellite'} 
                onChange={() => setBasemapStyle('satellite')}
                name="basemap" 
                className="text-blue-600"
              />
              <span>Citra Satelit (Esri World Imagery)</span>
            </label>
          </div>

          <div className="font-bold text-white mb-2 pb-1 border-b border-slate-800 flex items-center justify-between">
            <span>Layer Data Telemetri</span>
            <span className="text-[10px] text-blue-400 font-mono">4 Aktif</span>
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={activeLayer === 'all'} 
                onChange={() => setActiveLayer('all')}
                name="maplayer" 
                className="text-blue-600"
              />
              <span>Semua Lapisan</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={activeLayer === 'hazards'} 
                onChange={() => setActiveLayer('hazards')}
                name="maplayer" 
                className="text-blue-600"
              />
              <span>Zona Bahaya Kerusakan</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={activeLayer === 'traffic'} 
                onChange={() => setActiveLayer('traffic')}
                name="maplayer" 
                className="text-blue-600"
              />
              <span>Kepadatan Arus Lalu Lintas</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer hover:text-white">
              <input 
                type="radio" 
                checked={activeLayer === 'sensors'} 
                onChange={() => setActiveLayer('sensors')}
                name="maplayer" 
                className="text-blue-600"
              />
              <span>Sensor & Node Kamera Fisik</span>
            </label>
          </div>

          {/* Status Kewenangan Jalan (Surabaya GIS) — hanya tampil jika file data resmi tersedia */}
          {roadGeoData && (
          <div className="font-bold text-white mb-2 pt-3 mt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5 text-blue-400" />
              <span>Status Jalan Surabaya</span>
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={showRoadStatusLayer} 
                onChange={(e) => setShowRoadStatusLayer(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-7 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          )}

          {roadGeoData && showRoadStatusLayer && (
            <div className="space-y-1.5 pl-0.5 mb-1 bg-slate-900/60 p-2 rounded border border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input 
                  type="radio" 
                  checked={roadFilter === 'all'} 
                  onChange={() => setRoadFilter('all')}
                  name="roadfilter" 
                  className="text-blue-600"
                />
                <span className="text-[11px]">Semua Status Ruas ({roadGeoData?.features?.length ?? 0})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input 
                  type="radio" 
                  checked={roadFilter === 'nasional'} 
                  onChange={() => setRoadFilter('nasional')}
                  name="roadfilter" 
                  className="text-red-500"
                />
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-2.5 h-1 bg-red-500 rounded-sm"></span>
                  <span>Jalan Nasional ({roadGeoData?.features?.filter((f: any) => f.properties?.status === 'Jalan Nasional').length ?? 0})</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input 
                  type="radio" 
                  checked={roadFilter === 'provinsi'} 
                  onChange={() => setRoadFilter('provinsi')}
                  name="roadfilter" 
                  className="text-blue-500"
                />
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-2.5 h-1 bg-blue-500 rounded-sm"></span>
                  <span>Jalan Provinsi ({roadGeoData?.features?.filter((f: any) => f.properties?.status === 'Jalan Provinsi').length ?? 0})</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:text-white">
                <input 
                  type="radio" 
                  checked={roadFilter === 'kota'} 
                  onChange={() => setRoadFilter('kota')}
                  name="roadfilter" 
                  className="text-emerald-500"
                />
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-2.5 h-1 bg-emerald-500 rounded-sm"></span>
                  <span>Jalan Kota ({roadGeoData?.features?.filter((f: any) => f.properties?.status === 'Jalan Kota').length ?? 0})</span>
                </span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Map Viewport */}
      <div className="relative flex-1 w-full min-h-[500px] h-full select-none overflow-hidden">
        <div
          className="absolute inset-0 transition-all duration-500 ease-out"
          style={mapStyle}
        >
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            zoomControl={false}
            className="w-full h-full min-h-[500px]"
            style={{ width: '100%', height: '100%', minHeight: '500px', background: basemapStyle === 'carto_dark' ? '#090d16' : '#e2e8f0' }}
          >
            {basemapStyle === 'osm' && (
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
            )}
            {basemapStyle === 'carto_light' && (
              <TileLayer
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              />
            )}
            {basemapStyle === 'carto_dark' && (
              <TileLayer
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              />
            )}
            {basemapStyle === 'satellite' && (
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
              />
            )}

            {/* Map Controller for panning/zooming to selected event */}
            <MapController center={mapCenter} zoom={mapZoom} />

            {/* Layer Status Kewenangan Jalan (Surabaya GeoJSON) */}
            {showRoadStatusLayer && roadGeoData && (
              <GeoJSON
                key={`roads-${roadFilter}-${basemapStyle}`}
                data={roadGeoData}
                style={roadStyle}
                filter={roadFilterFn}
                onEachFeature={onEachRoadFeature}
              />
            )}

            {/* Render Map Markers dari Laporan Warga Riil */}
            {filteredEvents.map((evt) => {
              if (!evt.mapCoordinates?.lat || !evt.mapCoordinates?.lng) return null;
              const isSelected = evt.id === selectedEventId;
              return (
                <Marker
                  key={evt.id}
                  position={[evt.mapCoordinates.lat, evt.mapCoordinates.lng]}
                  icon={createCustomIcon(evt.priority, isSelected)}
                  eventHandlers={{
                    click: () => {
                      setSelectedEventId(evt.id);
                    }
                  }}
                />
              );
            })}

            {/* Bottom Right: Zoom & Navigation Controls inside Leaflet context */}
            <div className="absolute bottom-6 right-6 z-[1000]">
              <ZoomControls onRecenter={handleRecenter} />
            </div>
          </MapContainer>
        </div>

        {/* Heatmap overlay glow (only in dark mode) */}
        {basemapStyle === 'carto_dark' && (
          <div className="absolute inset-0 bg-radial from-blue-900/10 via-transparent to-slate-950/60 pointer-events-none z-10" />
        )}

        {/* Top Left: Selected Road Status Detail Card (When a road segment is clicked) */}
        {selectedRoad && (
          <div className="absolute top-18 left-4 z-[1000] w-80 sm:w-96 bg-[#0F172A]/95 backdrop-blur-md rounded-xl border border-slate-700 p-4 text-white shadow-2xl animate-in fade-in slide-in-from-top-3 pointer-events-auto">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                  selectedRoad.status === 'Jalan Nasional' ? 'bg-red-900/60 text-red-300 border border-red-700' :
                  selectedRoad.status === 'Jalan Provinsi' ? 'bg-blue-900/60 text-blue-300 border border-blue-700' :
                  'bg-emerald-900/60 text-emerald-300 border border-emerald-700'
                }`}>
                  {selectedRoad.status.toUpperCase()}
                </span>
                <h3 className="text-sm font-bold text-white mt-1.5">{selectedRoad.nama_jalan}</h3>
              </div>
              <button 
                onClick={() => setSelectedRoad(null)}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                title="Tutup info jalan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs bg-slate-900/80 p-3 rounded-lg border border-slate-800 mb-2">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Instansi Penanggung Jawab:</span>
                <span className="font-semibold text-slate-100">{selectedRoad.kewenangan}</span>
              </div>
              {(selectedRoad.kecamatan || selectedRoad.kelurahan) && (
                <div className="pt-2 border-t border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Wilayah Administrasi:</span>
                  <span className="text-slate-200">
                    {[selectedRoad.kelurahan, selectedRoad.kecamatan].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 block">Fungsi Jalan:</span>
                  <span className="text-slate-300">{selectedRoad.fungsi}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Panjang Ruas:</span>
                  <span className="text-slate-300 font-mono">{selectedRoad.panjang_km} km</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[10px] text-slate-400 block">Tipe Perkerasan:</span>
                <span className="text-slate-300">{selectedRoad.tipe_perkerasan}</span>
              </div>
              {selectedRoad.riwayat_pemeliharaan_count ? (
                <div className="pt-2 border-t border-slate-800">
                  <span className="text-[10px] text-emerald-400 block font-medium">Open Data Pemkot Surabaya (DSDABM 2025–2026):</span>
                  <span className="text-slate-200">
                    {selectedRoad.riwayat_pemeliharaan_count} catatan pemeliharaan
                    {selectedRoad.pemeliharaan_terakhir ? ` · terakhir ${selectedRoad.pemeliharaan_terakhir}` : ''}
                  </span>
                </div>
              ) : null}
              {(selectedRoad.dishub_vc_ratio !== undefined || selectedRoad.dishub_los || selectedRoad.iri_bina_marga) && (
                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
                  {selectedRoad.dishub_vc_ratio !== undefined && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">V/C Ratio & LOS (Dishub):</span>
                      <span className="text-slate-200 font-mono">
                        {selectedRoad.dishub_vc_ratio} {selectedRoad.dishub_los ? `(LOS ${selectedRoad.dishub_los})` : ''}
                      </span>
                    </div>
                  )}
                  {selectedRoad.dishub_kecepatan_kmh !== undefined && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">Kecepatan Rata-rata:</span>
                      <span className="text-slate-200 font-mono">{selectedRoad.dishub_kecepatan_kmh} km/j</span>
                    </div>
                  )}
                  {selectedRoad.iri_bina_marga !== undefined && selectedRoad.iri_bina_marga !== null && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">IRI (Bina Marga):</span>
                      <span className="text-slate-200 font-mono">{selectedRoad.iri_bina_marga} m/km</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="text-[10px] text-slate-400 space-y-1">
              <div className="flex items-center justify-between">
                <span>Kode Ruas: <strong className="text-slate-200 font-mono">{selectedRoad.id}</strong></span>
                <span className={selectedRoad.terverifikasi ? 'text-emerald-400 font-medium' : 'text-amber-400'}>
                  {selectedRoad.terverifikasi ? '● Data Resmi Terverifikasi' : '● Belum Terverifikasi'}
                </span>
              </div>
              {selectedRoad.sumber_data && (
                <div className="text-[9px] text-slate-400 truncate" title={selectedRoad.sumber_data}>
                  Sumber: {selectedRoad.sumber_data}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Floating Legend: Road Status Hierarchy */}
        {roadGeoData && showRoadStatusLayer && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] bg-[#0F172A]/90 backdrop-blur-md rounded-lg border border-slate-700 px-3.5 py-1.5 flex items-center gap-4 text-xs shadow-xl pointer-events-auto">
            <span className="text-slate-400 font-medium text-[11px] hidden sm:inline">Status Kewenangan:</span>
            <div className="flex items-center gap-1.5 text-slate-200">
              <span className="w-3 h-1 bg-red-500 rounded-full inline-block"></span>
              <span className="text-[11px] font-medium">Jalan Nasional</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-200">
              <span className="w-3 h-1 bg-blue-500 rounded-full inline-block"></span>
              <span className="text-[11px] font-medium">Jalan Provinsi</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-200">
              <span className="w-3 h-1 bg-emerald-500 rounded-full inline-block"></span>
              <span className="text-[11px] font-medium">Jalan Kota</span>
            </div>
          </div>
        )}

        {/* Bottom Left: Selected Event Detail Card */}
        {selectedEvent ? (
          <div className="absolute bottom-6 left-6 z-[1000] w-80 sm:w-96 bg-[#0F172A]/95 backdrop-blur-md rounded-xl border border-slate-700 p-4 text-white shadow-2xl animate-in fade-in slide-in-from-bottom-3 pointer-events-auto">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                  selectedEvent.priority === 'HIGH' ? 'bg-red-900/60 text-red-300 border border-red-700' : 'bg-amber-900/60 text-amber-300 border border-amber-700'
                }`}>
                  {selectedEvent.priority} PRIORITY
                </span>
                <h3 className="text-sm font-bold text-white mt-1.5">{selectedEvent.title}</h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{selectedEvent.timeAgo}</span>
            </div>

            <p className="text-xs text-slate-300 mb-3 line-clamp-2">
              {selectedEvent.description}
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 mb-3">
              <div>
                <span className="text-[10px] text-slate-400">Location</span>
                <div className="font-semibold text-slate-200 truncate">{selectedEvent.location}</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400">Status</span>
                <div className="font-semibold text-emerald-400 font-mono">{selectedEvent.status}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onSelectEvent(selectedEvent);
                  onNavigate('events');
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>Investigasi Tiket Pengaduan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-6 left-6 z-[1000] bg-[#0F172A]/90 backdrop-blur-md px-4 py-2.5 rounded-lg border border-slate-700 text-xs text-slate-300 shadow-xl">
            Menampilkan marker peta berdasarkan laporan warga yang masuk dari database.
          </div>
        )}
      </div>
    </div>
  );
};
