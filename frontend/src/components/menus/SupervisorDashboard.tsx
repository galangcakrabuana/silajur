import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  MapPin, 
  AlertTriangle, 
  Wrench, 
  ExternalLink,
  MessageSquare,
  Check,
  X,
  RefreshCw
} from 'lucide-react';
import { RoadEvent, AuthUser, MenuView } from '../../types';

interface CitizenReportData {
  id: number;
  tracking_code: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  description: string;
  reporter_name: string | null;
  media_path: string | null;
  ai_detection_results: any | null;
  ai_predicted_class: string | null;
  ai_confidence: number | null;
  severity: string;
  severity_score: number;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

interface MaintenanceTaskData {
  id: number;
  work_order_code: string;
  citizen_report_id: number | null;
  issue: string;
  location: string;
  priority: string;
  assigned_team: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface SupervisorDashboardProps {
  events: RoadEvent[];
  currentUser: AuthUser | null;
  onNavigate: (view: MenuView) => void;
  onSelectEvent: (event: RoadEvent) => void;
  onOpenWorkOrderModal: (event: RoadEvent) => void;
  onDataChanged?: () => void | Promise<void>;
}

export const SupervisorDashboard: React.FC<SupervisorDashboardProps> = ({
  events,
  currentUser,
  onNavigate,
  onSelectEvent,
  onOpenWorkOrderModal,
  onDataChanged,
}) => {
  const highPriorityEvents = events.filter((e) => e.priority === 'HIGH');

  // Citizen reports state from DB
  const [citizenReports, setCitizenReports] = useState<CitizenReportData[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [selectedReportDetail, setSelectedReportDetail] = useState<CitizenReportData | null>(null);

  // Live Work Orders from DB
  const [liveWorkOrders, setLiveWorkOrders] = useState<MaintenanceTaskData[]>([]);

  const fetchLiveWorkOrders = async () => {
    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch('/api/v1/maintenance/work-orders', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });
      if (!res.ok) return;
      const text = await res.text();
      if (!text) return;
      const data = JSON.parse(text);
      if (data.success && Array.isArray(data.data)) {
        setLiveWorkOrders(data.data);
      }
    } catch (err) {
      console.warn('Failed to fetch work orders:', err);
    }
  };

  const fetchCitizenReports = async () => {
    setIsLoadingReports(true);
    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch('/api/v1/supervisor/citizen-reports', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });
      if (!res.ok) return;
      const text = await res.text();
      if (!text) return;
      const data = JSON.parse(text);
      if (data.success && Array.isArray(data.data)) {
        setCitizenReports(data.data);
      }
    } catch (err) {
      console.warn('Failed to fetch citizen reports:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  useEffect(() => {
    fetchCitizenReports();
    fetchLiveWorkOrders();
  }, []);

  // Supervisor Action: Setujui & Terbitkan Surat Perintah Kerja (WO)
  const handleApproveAndIssueWO = async (reportId: number) => {
    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch('/api/v1/maintenance/work-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          citizen_report_id: reportId,
          assigned_team: 'Tim Reaksi Cepat PU',
          priority: 'HIGH',
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert(`Surat Perintah Kerja ${data.data.work_order_code} berhasil diterbitkan dan masuk ke antrean Tim PU!`);
        await fetchCitizenReports();
        await fetchLiveWorkOrders();
        await onDataChanged?.();
      } else {
        alert(data.message || 'Gagal menerbitkan Surat Perintah Kerja.');
      }
    } catch (err) {
      alert('Gagal menerbitkan Surat Perintah Kerja.');
    }
  };

  // Supervisor Action: Verifikasi Akhir Pasca Perbaikan (Approved / Reject)
  const handleVerifyPostRepair = async (taskId: number, approved: boolean) => {
    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch(`/api/v1/maintenance/work-orders/${taskId}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          approved,
          notes: approved ? 'Lolos inspeksi fisik lapangan oleh Supervisor.' : 'Perlu penambalan ulang aspal.',
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchLiveWorkOrders();
        await fetchCitizenReports();
        await onDataChanged?.();
      } else {
        alert(data.message || 'Gagal memverifikasi perbaikan.');
      }
    } catch (err) {
      alert('Gagal memverifikasi perbaikan.');
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Command Center Pengawas Infrastruktur (PRD Bab 3.2)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pengawasan & Prioritas Penanganan Jalan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Supervisor: <span className="font-semibold text-slate-800">{currentUser?.name || 'Bambang Supriyadi'}</span> | Kota Surabaya
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
          >
            <MapPin className="w-3.5 h-3.5 text-blue-400" />
            <span>Buka Peta GIS Surabaya</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Bahaya Prioritas Tinggi</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{highPriorityEvents.length}</div>
          <div className="text-[11px] text-red-500 mt-1 font-medium">Butuh disposisi perbaikan</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Laporan Pengaduan Warga</div>
          <div className="text-2xl font-bold text-purple-600 mt-1">{citizenReports.length}</div>
          <div className="text-[11px] text-purple-500 mt-1 font-medium">Masuk via Citizen Portal</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Work Order Berjalan</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{liveWorkOrders.filter(w => w.status !== 'Resolved').length}</div>
          <div className="text-[11px] text-slate-400 mt-1">Tim reaksi cepat di lokasi</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Total Perbaikan Selesai</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {liveWorkOrders.filter((t) => t.status === 'Resolved').length}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1">Terverifikasi di lapangan</div>
        </div>
      </div>

      {/* Main Grid: Priority Incident Triage & Work Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Incident Priority Triage Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-slate-700" />
                <span>Antrean Triage & Rekomendasi Prioritas (PRD Bab 12)</span>
              </h2>
              <button
                onClick={() => onNavigate('events')}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                Lihat Semua Insiden →
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">Titik Insiden</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Skor Prioritas</th>
                    <th className="py-2.5 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.slice(0, 5).map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{evt.title}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{evt.location}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[10px] border border-slate-200 font-medium">
                          {evt.category}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{evt.severityScore}/100</span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                            evt.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {evt.priority}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => {
                            onSelectEvent(evt);
                            onNavigate('events');
                          }}
                          className="text-xs text-slate-600 hover:text-slate-900 font-medium"
                        >
                          Detail
                        </button>
                        <button
                          onClick={() => onOpenWorkOrderModal(evt)}
                          className="text-xs px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-medium transition-colors"
                        >
                          Disposisi WO
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* New Section: Antrean Laporan Masyarakat Masuk (PRD Bab 14) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-600" />
                <span>Pengaduan Kerusakan dari Warga (Citizen Reports Masuk)</span>
              </h2>
              <button 
                onClick={fetchCitizenReports} 
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                title="Muat ulang laporan warga"
              >
                <RefreshCw className={`w-3 h-3 ${isLoadingReports ? 'animate-spin' : ''}`} />
                <span>Segarkan</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
              {citizenReports.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Belum ada laporan pengaduan warga baru di database.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Tiket & Pelapor</th>
                      <th className="py-2.5 px-4">Titik Lokasi & Bahaya</th>
                      <th className="py-2.5 px-4">Analisis AI (YOLO11)</th>
                      <th className="py-2.5 px-4">Status Pengaduan</th>
                      <th className="py-2.5 px-4 text-right">Verifikasi Supervisor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {citizenReports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-slate-900">{rep.tracking_code}</div>
                          <div className="text-[11px] text-slate-400">{rep.reporter_name || 'Warga (Anonim)'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{rep.location}</div>
                          <p className="text-[11px] text-slate-500 max-w-xs truncate mt-0.5">{rep.description}</p>
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 uppercase text-[11px]">
                                {rep.ai_predicted_class || rep.category}
                              </span>
                              {rep.ai_confidence && (
                                <span className="font-mono text-[10px] text-emerald-600 font-semibold">
                                  ({Math.round(rep.ai_confidence * 100)}%)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                                rep.severity === 'HIGH' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {rep.severity} ({rep.severity_score}/100)
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            rep.status === 'Submitted' 
                              ? 'bg-purple-50 text-purple-700 border-purple-200' 
                              : rep.status === 'Accepted' || rep.status === 'Linked to Event'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {rep.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => setSelectedReportDetail(rep)}
                            className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded transition-colors inline-flex items-center gap-1 border border-slate-200"
                            title="Lihat foto bukti asli dan detail deteksi AI"
                          >
                            <ExternalLink className="w-3 h-3 text-slate-500" />
                            <span>Lihat Detail</span>
                          </button>

                          {rep.status === 'Submitted' ? (
                            <>
                              <button
                                onClick={() => handleApproveAndIssueWO(rep.id)}
                                className="text-xs px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-medium rounded transition-colors inline-flex items-center gap-1 shadow-2xs"
                                title="Setujui laporan dan terbitkan Surat Perintah Kerja ke tim PU"
                              >
                                <Check className="w-3 h-3" />
                                <span>Setujui & Terbitkan WO</span>
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                              Telah Diterbitkan WO
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right: Active Field Tasks Summary & Post-Repair Verification */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-slate-700" />
              <span>Surat Perintah Kerja (WO Aktif)</span>
            </h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3">
            {liveWorkOrders.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                Belum ada Surat Perintah Kerja (WO) yang diterbitkan.
              </div>
            ) : (
              liveWorkOrders.map((t) => (
                <div key={t.id} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                      {t.work_order_code}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      t.status === 'Verification Pending'
                        ? 'bg-purple-50 text-purple-700 border-purple-200 animate-pulse'
                        : t.status === 'Resolved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : t.status === 'In progress'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {t.status}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-800">{t.issue}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{t.location}</span>
                  </div>

                  {/* Verification action for Supervisor when Maintenance submits finished repair */}
                  {t.status === 'Verification Pending' && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-purple-700 font-semibold">PU selesai mengerjakan</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleVerifyPostRepair(t.id, true)}
                          className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[10px] font-bold transition-colors"
                        >
                          Lolos Verifikasi
                        </button>
                        <button
                          onClick={() => handleVerifyPostRepair(t.id, false)}
                          className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[10px] font-medium transition-colors"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail Aduan Warga Lengkap dengan Foto & AI Bounding Info */}
      {selectedReportDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                  {selectedReportDetail.tracking_code}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">Detail Aduan Kerusakan Warga</h3>
              </div>
              <button
                onClick={() => setSelectedReportDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Foto Bukti Warga */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">Foto Bukti dari Pelapor:</div>
                {selectedReportDetail.media_path ? (
                  <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center min-h-[200px]">
                    <img 
                      src={`/storage/${selectedReportDetail.media_path}`} 
                      alt="Bukti Aduan"
                      className="w-full h-auto max-h-[260px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-44 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                    Tidak ada lampiran foto
                  </div>
                )}
              </div>

              {/* Data Detail & Deteksi AI */}
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Lokasi Titik Jalan</span>
                  <div className="font-semibold text-slate-800 flex items-start gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{selectedReportDetail.location}</span>
                  </div>
                  {selectedReportDetail.latitude && selectedReportDetail.longitude && (
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      GPS: {selectedReportDetail.latitude}, {selectedReportDetail.longitude}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Pelapor</span>
                  <div className="font-medium text-slate-700">{selectedReportDetail.reporter_name || 'Warga (Anonim)'}</div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Deskripsi Bahaya</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200 mt-0.5 leading-relaxed">
                    {selectedReportDetail.description}
                  </p>
                </div>

                {/* AI Analysis Box */}
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5">
                  <div className="font-bold text-blue-900 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Hasil Deteksi YOLO11 GPU</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Objek Utama:</span>
                    <span className="font-bold uppercase text-slate-900">{selectedReportDetail.ai_predicted_class || selectedReportDetail.category}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Tingkat Keparahan (Severity):</span>
                    <span className="font-bold text-red-600 font-mono">{selectedReportDetail.severity} ({selectedReportDetail.severity_score}/100)</span>
                  </div>
                  {selectedReportDetail.ai_confidence && (
                    <div className="flex justify-between text-slate-700">
                      <span>Keyakinan Model (Confidence):</span>
                      <span className="font-mono text-emerald-700 font-semibold">{Math.round(selectedReportDetail.ai_confidence * 100)}%</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Waktu Lapor: {new Date(selectedReportDetail.created_at).toLocaleString('id-ID')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedReportDetail(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                >
                  Tutup
                </button>
                {selectedReportDetail.status === 'Submitted' && (
                  <button
                    onClick={() => {
                      handleApproveAndIssueWO(selectedReportDetail.id);
                      setSelectedReportDetail(null);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Setujui & Terbitkan WO Sekarang</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
