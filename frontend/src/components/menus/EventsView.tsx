import React, { useState, useRef } from 'react';
import {
  MapPin,
  Download,
  Wrench,
  Check,
  CheckCircle2,
  Camera,
  Cpu
} from 'lucide-react';
import { RoadEvent } from '../../types';

interface EventsViewProps {
  events: RoadEvent[];
  selectedEvent: RoadEvent;
  onSelectEvent: (event: RoadEvent) => void;
  onOpenWorkOrderModal: (event: RoadEvent) => void;
  onAcknowledgeEvent: (eventId: string) => void;
  onUpdateEventPhoto?: (eventId: string, newPhotoUrl: string) => void;
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  selectedEvent,
  onSelectEvent,
  onOpenWorkOrderModal,
  onAcknowledgeEvent,
  onUpdateEventPhoto,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showBoundingBox, setShowBoundingBox] = useState(true);
  const [isZoomed, setIsZoomed] = useState(false);
  const [acknowledgedSuccess, setAcknowledgedSuccess] = useState(false);
  const [photoUpdateToast, setPhotoUpdateToast] = useState(false);

  const handleAcknowledge = () => {
    onAcknowledgeEvent(selectedEvent.id);
    setAcknowledgedSuccess(true);
    setTimeout(() => setAcknowledgedSuccess(false), 2500);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = selectedEvent.cameraFeedUrl;
    link.download = `surabaya-incident-${selectedEvent.id}-frame.png`;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.click();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      if (onUpdateEventPhoto) {
        onUpdateEventPhoto(selectedEvent.id, url);
        setPhotoUpdateToast(true);
        setTimeout(() => setPhotoUpdateToast(false), 3000);
      }
    }
  };

  const scoreItems = [
    { label: 'Physical Severity', value: selectedEvent.severityScore, color: 'bg-red-600' },
    { label: 'Temporal Persistence', value: selectedEvent.persistenceScore, color: 'bg-amber-500' },
    { label: 'Surabaya Historical Recurrence', value: selectedEvent.recurrenceScore, color: 'bg-amber-500' },
    { label: 'Traffic Volume Exposure', value: selectedEvent.exposureScore, color: 'bg-red-600' },
    { label: 'Citizen Report & Sensor Corroboration', value: selectedEvent.corroborationScore, color: 'bg-blue-600' },
  ];

  return (
    <div id="event-investigation-view" className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">

      {/* Hidden File Input for Event Photo Update */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* Event Header */}
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                selectedEvent.priority === 'HIGH'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
                PRIORITY {selectedEvent.priority}
              </span>
              <span className="text-xs text-slate-400 font-mono">{selectedEvent.id}</span>
              <span className="text-xs text-slate-500">•</span>
              <span className="text-xs text-slate-600">{selectedEvent.status}</span>
              <span className="text-[10px] bg-blue-50 border border-blue-200 text-blue-700 font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
                <Cpu className="w-3 h-3" />
                Intel® OpenVINO™ Edge Node Active
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">{selectedEvent.title}</h1>
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mt-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{selectedEvent.location}, Surabaya</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Select incident:</label>
            <select
              value={selectedEvent.id}
              onChange={(e) => {
                const found = events.find((ev) => ev.id === e.target.value);
                if (found) onSelectEvent(found);
              }}
              className="text-xs bg-white border border-[#CBD5E1] rounded px-3 py-1.5 text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-xs"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  [{ev.priority}] {ev.title} ({ev.location})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left: Visual Feed + Metrics */}
        <div className="lg:col-span-7 space-y-5">

          {/* Camera Feed */}
          <div className="border border-[#E2E8F0] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-sm font-semibold text-[#0F172A]">Field Observation Photo</span>
                <span className="ml-2 text-xs text-[#64748b]">AI analysis & bounding box display</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1 border border-slate-200"
                  title="Upload new field photo for this incident"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Update Photo</span>
                </button>
                <button
                  onClick={() => setShowBoundingBox(!showBoundingBox)}
                  className={`text-xs px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1.5 border ${
                    showBoundingBox 
                      ? 'bg-blue-600 border-blue-700 text-white shadow-sm' 
                      : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{showBoundingBox ? 'OpenVINO Overlay On' : 'OpenVINO Overlay Off'}</span>
                </button>
                <button
                  onClick={handleDownload}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-500 transition-colors"
                  title="Download photo"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {photoUpdateToast && (
              <div className="bg-emerald-600 text-white text-xs px-4 py-2 flex items-center justify-between font-medium">
                <span>Surabaya incident field photo updated successfully!</span>
                <button onClick={() => setPhotoUpdateToast(false)}>✕</button>
              </div>
            )}

            <div className="relative w-full aspect-video bg-black overflow-hidden">
              <img
                src={selectedEvent.cameraFeedUrl}
                alt={selectedEvent.title}
                className={`w-full h-full object-cover transition-transform duration-300 ${
                  isZoomed ? 'scale-150 origin-center cursor-zoom-out' : 'cursor-zoom-in'
                }`}
                onClick={() => setIsZoomed(!isZoomed)}
                referrerPolicy="no-referrer"
              />
              
              {showBoundingBox && (
                <>
                  {/* Bounding Box overlay */}
                  <div className="absolute inset-[20%_25%_25%_20%] border-2 border-emerald-400 bg-emerald-500/15 pointer-events-none rounded animate-pulse">
                    <span className="absolute -top-6 left-0 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm whitespace-nowrap flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                      {selectedEvent.boundingBoxLabel || 'SURABAYA ANOMALY DETECTED'}
                    </span>
                  </div>

                  {/* OpenVINO Performance Specs Overlay */}
                  <div className="absolute top-3 right-3 bg-[#0F172A]/90 border border-slate-700 text-white text-[10px] font-mono px-2.5 py-1.5 rounded-md shadow-md flex items-center gap-2 pointer-events-none">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Inference: <strong className="text-blue-400">4.2ms</strong></span>
                    <span className="text-slate-600">|</span>
                    <span>FPS: <strong className="text-blue-400">128 FPS</strong></span>
                    <span className="text-slate-600">|</span>
                    <span>Device: <strong className="text-emerald-400">Intel NPU</strong></span>
                  </div>
                </>
              )}
              
              <div className="absolute bottom-2 left-3 bg-black/70 text-white text-[10px] font-mono px-2 py-1 rounded border border-white/10">
                OBSERVATION TIME: {selectedEvent.timestamp}
              </div>
            </div>
          </div>

          {/* Inline Observation Metrics */}
          <div className="flex flex-wrap gap-6 sm:gap-10 px-1 py-2 border-b border-[#F1F5F9]">
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">AI Confidence</div>
              <div className="text-xl font-bold text-blue-600 font-mono">{selectedEvent.confidence}%</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Observed Duration</div>
              <div className="text-xl font-bold text-[#0F172A] font-mono">{selectedEvent.observedMinutes} minutes</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Citizen Reports</div>
              <div className="text-xl font-bold text-[#0F172A] font-mono">{selectedEvent.corroboratingReports}</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Risk Level</div>
              <div className="text-xl font-bold text-red-600 font-mono">{selectedEvent.trafficExposure}</div>
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Description & Field Context</div>
            <p className="text-sm text-[#505f76] leading-relaxed">{selectedEvent.description}</p>
          </div>
        </div>

        {/* Right: Scoring + Actions */}
        <div className="lg:col-span-5 space-y-5">

          {/* Prioritization Scores */}
          <div className="border border-[#E2E8F0] rounded bg-white">
            <div className="px-4 py-3 border-b border-[#E2E8F0]">
              <div className="text-sm font-semibold text-[#0F172A]">Response Urgency Criteria</div>
              <div className="text-xs text-[#64748b]">Infrastructure algorithmic composite score</div>
            </div>
            <div className="px-4 py-4 space-y-4">
              {scoreItems.map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">{s.label}</span>
                    <span className="font-bold text-[#0F172A] font-mono">{s.value}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div className={`${s.color} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${s.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Action */}
          <div className="border border-[#E2E8F0] rounded bg-white">
            <div className="px-4 py-3 border-b border-[#E2E8F0]">
              <div className="text-sm font-semibold text-[#0F172A]">Recommended Action</div>
            </div>
            <div className="px-4 py-4 space-y-3">
              <p className="text-sm font-medium text-[#0F172A]">{selectedEvent.recommendedAction}</p>
              <div className="text-xs text-[#64748b]">
                Responsible Team: <span className="font-semibold text-slate-700">{selectedEvent.responsibleTeam}</span>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <button
                  id="create-work-order-btn"
                  onClick={() => onOpenWorkOrderModal(selectedEvent)}
                  className="flex-1 bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-medium py-2.5 px-4 rounded transition-colors flex items-center justify-center gap-2"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Issue Work Order (SPK)</span>
                </button>
                <button
                  id="acknowledge-event-btn"
                  onClick={handleAcknowledge}
                  className="flex-1 bg-white hover:bg-slate-50 text-[#0F172A] text-sm font-medium py-2.5 px-4 rounded border border-[#CBD5E1] transition-colors flex items-center justify-center gap-1.5"
                >
                  {acknowledgedSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Acknowledged</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Acknowledge Report</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
