import React, { useState } from 'react';
import {
  MapPin,
  Download,
  Wrench,
  Check,
  CheckCircle2,
  Cpu,
  AlertCircle,
} from 'lucide-react';
import { RoadEvent } from '../../types';

interface EventsViewProps {
  events: RoadEvent[];
  selectedEvent: RoadEvent;
  onSelectEvent: (event: RoadEvent) => void;
  onOpenWorkOrderModal: (event: RoadEvent) => void;
  onAcknowledgeEvent: (eventId: string) => void;
  /** Only supervisor/admin may issue work orders or change report status. */
  canManage?: boolean;
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  selectedEvent,
  onSelectEvent,
  onOpenWorkOrderModal,
  onAcknowledgeEvent,
  canManage = true,
}) => {
  const [acknowledgedSuccess, setAcknowledgedSuccess] = useState(false);

  const handleAcknowledge = () => {
    onAcknowledgeEvent(selectedEvent.id);
    setAcknowledgedSuccess(true);
    setTimeout(() => setAcknowledgedSuccess(false), 2500);
  };

  const handleDownload = () => {
    if (!selectedEvent.cameraFeedUrl) return;
    const link = document.createElement('a');
    link.href = selectedEvent.cameraFeedUrl;
    link.download = `surabaya-incident-${selectedEvent.id}.png`;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.click();
  };

  const detections = selectedEvent.aiDetections ?? [];
  const hasAi = selectedEvent.confidence > 0 || detections.length > 0;

  return (
    <div id="event-investigation-view" className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">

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
                {hasAi ? 'Analisis YOLO11' : 'Belum Dianalisis AI'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">{selectedEvent.title}</h1>
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mt-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{selectedEvent.location}, Surabaya</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Pilih tiket:</label>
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

          {/* Photo */}
          <div className="border border-[#E2E8F0] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-sm font-semibold text-[#0F172A]">Foto Bukti Lapangan</span>
                <span className="ml-2 text-xs text-[#64748b]">Unggahan pelapor</span>
              </div>
              <button
                onClick={handleDownload}
                disabled={!selectedEvent.cameraFeedUrl}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-500 transition-colors disabled:opacity-40"
                title="Unduh foto"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
              {selectedEvent.cameraFeedUrl ? (
                <img
                  src={selectedEvent.cameraFeedUrl}
                  alt={selectedEvent.title}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="text-center text-slate-400 text-xs px-6">
                  <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-500" />
                  Foto bukti tidak tersedia untuk tiket ini.
                </div>
              )}
              <div className="absolute bottom-2 left-3 bg-black/70 text-white text-[10px] font-mono px-2 py-1 rounded border border-white/10">
                WAKTU LAPOR: {selectedEvent.timestamp}
              </div>
            </div>
          </div>

          {/* Inline Metrics (real values only) */}
          <div className="flex flex-wrap gap-6 sm:gap-10 px-1 py-2 border-b border-[#F1F5F9]">
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">AI Confidence</div>
              <div className="text-xl font-bold text-blue-600 font-mono">
                {selectedEvent.confidence > 0 ? `${selectedEvent.confidence}%` : '—'}
              </div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Skor Keparahan</div>
              <div className="text-xl font-bold text-[#0F172A] font-mono">{selectedEvent.severityScore}/100</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Jumlah Laporan</div>
              <div className="text-xl font-bold text-[#0F172A] font-mono">{selectedEvent.corroboratingReports}</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Tingkat Risiko</div>
              <div className="text-xl font-bold text-red-600 font-mono">{selectedEvent.trafficExposure}</div>
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Deskripsi & Konteks Lapangan</div>
            <p className="text-sm text-[#505f76] leading-relaxed">{selectedEvent.description}</p>
          </div>
        </div>

        {/* Right: AI analysis + Actions */}
        <div className="lg:col-span-5 space-y-5">

          {/* AI Detections (real) */}
          <div className="border border-[#E2E8F0] rounded bg-white">
            <div className="px-4 py-3 border-b border-[#E2E8F0]">
              <div className="text-sm font-semibold text-[#0F172A]">Hasil Deteksi AI</div>
              <div className="text-xs text-[#64748b]">Objek yang benar-benar dikembalikan model YOLO11</div>
            </div>
            <div className="px-4 py-4">
              {detections.length === 0 ? (
                <div className="text-xs text-slate-500 leading-relaxed">
                  {hasAi
                    ? 'Model tidak mengembalikan objek bahaya pada foto ini.'
                    : 'Laporan ini belum dianalisis oleh model AI. Menunggu verifikasi manual.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {detections.map((det, idx) => (
                    <div key={`${det.class_name}-${idx}`} className="flex items-center justify-between border-b border-slate-100 last:border-0 pb-2 last:pb-0">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 uppercase">{det.class_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          severity: {det.severity || 'UNKNOWN'}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        {Math.round(det.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recommended Action */}
          <div className="border border-[#E2E8F0] rounded bg-white">
            <div className="px-4 py-3 border-b border-[#E2E8F0]">
              <div className="text-sm font-semibold text-[#0F172A]">Rekomendasi Tindakan</div>
            </div>
            <div className="px-4 py-4 space-y-3">
              <p className="text-sm font-medium text-[#0F172A]">{selectedEvent.recommendedAction}</p>
              <div className="text-xs text-[#64748b]">
                Penanggung jawab: <span className="font-semibold text-slate-700">{selectedEvent.responsibleTeam}</span>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <button
                  id="create-work-order-btn"
                  onClick={() => onOpenWorkOrderModal(selectedEvent)}
                  disabled={!canManage || selectedEvent.status === 'Resolved' || !selectedEvent.reportId}
                  title={canManage ? undefined : 'Hanya supervisor/admin yang dapat menerbitkan work order.'}
                  className="flex-1 bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-medium py-2.5 px-4 rounded transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Terbitkan Work Order (SPK)</span>
                </button>
                <button
                  id="acknowledge-event-btn"
                  onClick={handleAcknowledge}
                  disabled={!canManage}
                  title={canManage ? undefined : 'Hanya supervisor/admin yang dapat mengubah status tiket.'}
                  className="flex-1 bg-white hover:bg-slate-50 text-[#0F172A] text-sm font-medium py-2.5 px-4 rounded border border-[#CBD5E1] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {acknowledgedSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Ditandai</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Tandai Ditinjau</span>
                    </>
                  )}
                </button>
              </div>
              {!selectedEvent.reportId && (
                <p className="text-[10px] text-slate-400">
                  Work order hanya dapat diterbitkan untuk tiket yang tersimpan di database.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
