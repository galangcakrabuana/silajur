import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Minus, ArrowRight, Maximize2, Camera } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RoadEvent, MenuView } from '../../types';

interface OverviewViewProps {
  events: RoadEvent[];
  onSelectEvent: (event: RoadEvent) => void;
  onNavigate: (view: MenuView) => void;
  onOpenUploadModal?: () => void;
  activeCount?: number;
  highPriorityCount?: number;
  inMaintCount?: number;
  resolvedCount?: number;
}

// Map controller to set zoom dynamically via state
const ZoomController: React.FC<{ zoom: number }> = ({ zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setZoom(zoom);
  }, [zoom, map]);
  return null;
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  events,
  onSelectEvent,
  onNavigate,
  onOpenUploadModal,
  activeCount = 127,
  highPriorityCount = 23,
  inMaintCount = 18,
  resolvedCount = 86,
}) => {
  const [filter, setFilter] = useState<'all' | 'high' | 'review'>('all');
  const [zoom, setZoom] = useState(14);

  // Find the event with the highest severity score to center the map on
  const highestSeverityEvent = [...events]
    .filter(e => e.priority === 'HIGH')
    .sort((a, b) => b.severityScore - a.severityScore)[0] || events[0];

  const defaultCenter: [number, number] = highestSeverityEvent?.mapCoordinates?.lat && highestSeverityEvent?.mapCoordinates?.lng
    ? [highestSeverityEvent.mapCoordinates.lat, highestSeverityEvent.mapCoordinates.lng]
    : [-7.275, 112.745];

  const filteredEvents = events.filter((evt) => {
    if (filter === 'high') return evt.priority === 'HIGH';
    if (filter === 'review') return evt.status === 'Awaiting Review';
    return true;
  });

  const getPriorityDot = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-600';
      case 'MEDIUM': return 'bg-amber-500';
      case 'LOW': return 'bg-blue-500';
      default: return 'bg-slate-400';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'In progress': return 'text-blue-700';
      case 'Scheduled': return 'text-amber-700';
      case 'Awaiting Review': return 'text-purple-700';
      case 'Resolved': return 'text-emerald-700';
      default: return 'text-slate-600';
    }
  };

  // Custom Leaflet DivIcon factory to keep UI styles consistent without loading external PNGs
  const createCustomIcon = (priority: 'HIGH' | 'MEDIUM' | 'LOW') => {
    const colorClass = priority === 'HIGH' ? 'bg-red-600' : priority === 'MEDIUM' ? 'bg-amber-500' : 'bg-blue-600';
    const pingClass = priority === 'HIGH' ? '<span class="absolute w-6 h-6 rounded-full bg-red-500/40 animate-ping"></span>' : '';
    
    return L.divIcon({
      html: `
        <div class="relative flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2">
          ${pingClass}
          <div class="w-4 h-4 rounded-full border-2 border-white shadow-md ${colorClass} hover:scale-110 transition-transform" />
        </div>
      `,
      className: 'bg-transparent border-none',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  };

  return (
    <div id="overview-dashboard-view" className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">

      {/* Stat Strip — inline, no cards */}
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="flex flex-wrap gap-8 sm:gap-12">
          <button
            onClick={() => onNavigate('events')}
            className="text-left group"
          >
            <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Active Issues Surabaya</div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums group-hover:text-blue-600 transition-colors">{activeCount}</div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse inline-block" />
              <span className="text-[11px] text-[#64748b]">monitored real-time</span>
            </div>
          </button>

          <div className="w-px bg-[#E2E8F0] self-stretch" />

          <button
            onClick={() => setFilter('high')}
            className="text-left group"
          >
            <div className="text-[11px] font-semibold text-red-700 uppercase tracking-wider mb-0.5">High Priority</div>
            <div className="text-3xl font-bold text-red-700 tabular-nums">{highPriorityCount}</div>
            <div className="text-[11px] text-[#64748b] mt-0.5">needs immediate attention</div>
          </button>

          <div className="w-px bg-[#E2E8F0] self-stretch" />

          <button
            onClick={() => onNavigate('maintenance')}
            className="text-left group"
          >
            <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider mb-0.5">Under Maintenance</div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums group-hover:text-amber-700 transition-colors">{inMaintCount}</div>
            <div className="text-[11px] text-[#64748b] mt-0.5">field team on site</div>
          </button>

          <div className="w-px bg-[#E2E8F0] self-stretch" />

          <button
            onClick={() => onNavigate('analytics')}
            className="text-left group"
          >
            <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider mb-0.5">Resolved <span className="normal-case font-normal text-[#64748b]">24h</span></div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums group-hover:text-emerald-700 transition-colors">{resolvedCount}</div>
            <div className="text-[11px] text-[#64748b] mt-0.5">reports closed</div>
          </button>
        </div>
      </div>

      {/* Main Grid: Map + Incident List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Column: Live Map */}
        <div className="lg:col-span-7 border border-[#E2E8F0] rounded overflow-hidden flex flex-col bg-white">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-white">
            <div>
              <span className="text-sm font-semibold text-[#0F172A]">Surabaya Monitoring Map</span>
              {highestSeverityEvent && (
                <span className="ml-2 text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded animate-pulse">
                  Focused on Highest Severity Incident ({highestSeverityEvent.severityScore} Score)
                </span>
              )}
            </div>
            <button
              onClick={() => onNavigate('map')}
              className="text-xs font-medium text-[#0F172A] hover:text-blue-700 flex items-center gap-1 transition-colors animate-pulse"
            >
              <span>Full Map</span>
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>

          {/* Map Area */}
          <div className="relative w-full h-[380px] sm:h-[440px] bg-[#090d16] overflow-hidden select-none">
            <MapContainer
              center={defaultCenter}
              zoom={zoom}
              zoomControl={false}
              className="w-full h-full"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />

              <ZoomController zoom={zoom} />

              {/* Pins */}
              {events.map((evt) => {
                if (!evt.mapCoordinates?.lat || !evt.mapCoordinates?.lng) return null;
                return (
                  <Marker
                    key={evt.id}
                    position={[evt.mapCoordinates.lat, evt.mapCoordinates.lng]}
                    icon={createCustomIcon(evt.priority)}
                  >
                    <Popup className="custom-popup">
                      <div className="text-slate-900 text-xs p-1 font-sans">
                        <div className="font-bold text-[#0F172A] truncate">{evt.title}</div>
                        <div className="text-[10px] text-slate-500 mb-1 truncate">{evt.location}</div>
                        <div className="flex justify-between items-center border-t border-slate-100 pt-1.5 mt-1.5">
                          <span className="text-[10px] text-emerald-600 font-mono font-semibold">{evt.confidence}% AI</span>
                          <button
                            onClick={() => onSelectEvent(evt)}
                            className="text-[10px] text-blue-600 hover:underline font-bold"
                          >
                            Investigate &rarr;
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>

            {/* Zoom Controls Overlay */}
            <div className="absolute top-3 right-3 flex flex-col bg-white border border-slate-200 rounded shadow-sm z-[1000] pointer-events-auto">
              <button
                onClick={() => setZoom((z) => Math.min(z + 1, 18))}
                className="p-1.5 hover:bg-slate-100 text-slate-600 transition-colors border-b border-slate-200"
                title="Zoom In"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(z - 1, 10))}
                className="p-1.5 hover:bg-slate-100 text-slate-600 transition-colors"
                title="Zoom Out"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Status Bar */}
            <div className="absolute bottom-0 left-0 right-0 bg-[#0F172A]/85 px-3 py-2 text-[11px] flex items-center justify-between border-t border-slate-700/50 z-[1000]">
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono">18 Surabaya CCTV Cameras Connected</span>
              </div>
              <span className="text-slate-400 font-mono text-[10px]">-7.2575° S, 112.7521° E (Surabaya)</span>
            </div>
          </div>
        </div>

        {/* Right Column: Incident List */}
        <div className="lg:col-span-5 border border-[#E2E8F0] rounded flex flex-col bg-white">
          <div className="px-4 py-3 border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-[#0F172A]">Requires Attention</span>
              {onOpenUploadModal && (
                <button
                  onClick={onOpenUploadModal}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1">
              {(['all', 'high', 'review'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    filter === f
                      ? f === 'all' ? 'bg-[#0F172A] text-white'
                        : f === 'high' ? 'bg-red-700 text-white'
                        : 'bg-purple-700 text-white'
                      : f === 'high' ? 'text-red-700 hover:bg-red-50'
                        : f === 'review' ? 'text-purple-700 hover:bg-purple-50'
                        : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {f === 'all' ? `All (${events.length})` : f === 'high' ? `High (${events.filter(e => e.priority === 'HIGH').length})` : `Review (${events.filter(e => e.status === 'Awaiting Review').length})`}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#F1F5F9] overflow-y-auto max-h-[440px]">
            {filteredEvents.map((evt) => (
              <div
                key={evt.id}
                id={`incident-item-${evt.id}`}
                onClick={() => onSelectEvent(evt)}
                className="px-4 py-3 hover:bg-[#F8FAFC] cursor-pointer transition-colors group"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 mt-0.5 ${getPriorityDot(evt.priority)}`} />
                    <span className="text-xs font-semibold text-[#0F172A] group-hover:text-blue-700 transition-colors truncate">{evt.title}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">{evt.timeAgo}</span>
                </div>
                <div className="flex items-center justify-between pl-4">
                  <div className="flex items-center gap-1 text-[11px] text-[#64748b]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{evt.location}, Surabaya</span>
                  </div>
                  <span className={`text-[11px] font-medium shrink-0 ${getStatusColor(evt.status)}`}>{evt.status}</span>
                </div>
              </div>
            ))}
            {filteredEvents.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-slate-400">No incidents in this category.</div>
            )}
          </div>

          <div className="px-4 py-3 border-t border-[#E2E8F0]">
            <button
              onClick={() => onNavigate('events')}
              className="text-xs font-medium text-[#0F172A] hover:text-blue-700 inline-flex items-center gap-1 transition-colors"
            >
              <span>View all {activeCount} active incidents in Surabaya</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
