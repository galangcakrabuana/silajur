import React, { useEffect, useState } from 'react';
import {
  Download,
  Cpu,
  Activity,
  Server,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { CitizenReportRecord } from '../../types';

interface AiHealth {
  status: string;
  device: string;
  models: Record<string, { task?: string; classes?: Record<string, string>; path?: string }>;
  severity_strategy?: string;
}

type VerificationFilter = 'ALL' | 'ANALYZED' | 'PENDING';

export const AIMonitorView: React.FC = () => {
  const [health, setHealth] = useState<AiHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [reports, setReports] = useState<CitizenReportRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<VerificationFilter>('ALL');
  const [exportNotice, setExportNotice] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const headers = {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const load = async () => {
      setIsLoading(true);

      try {
        const res = await fetch('/api/v1/admin/health', { headers });
        const json = await res.json().catch(() => ({}));
        const ai = json?.data?.ai_service;

        if (!res.ok || !json.success || !ai) {
          throw new Error(ai?.error || `HTTP ${res.status}`);
        }

        setHealth({
          status: ai.status,
          device: ai.device,
          models: ai.models || {},
          severity_strategy: ai.severity_strategy,
        });
        setHealthError(null);
      } catch (err: any) {
        setHealth(null);
        setHealthError(err.message || 'Layanan AI tidak dapat dijangkau.');
      }

      try {
        const res = await fetch('/api/v1/internal/reports', { headers });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success && Array.isArray(json.data)) {
          setReports(json.data as CitizenReportRecord[]);
        }
      } catch {
        // reports panel simply stays empty
      }

      setIsLoading(false);
    };

    load();
  }, []);

  const filteredReports = reports.filter((r) => {
    if (filter === 'ANALYZED') return !!r.ai_predicted_class;
    if (filter === 'PENDING') return !r.ai_predicted_class;
    return true;
  });

  const analyzedCount = reports.filter((r) => !!r.ai_predicted_class).length;

  const handleExport = () => {
    const log = reports.map((r) => ({
      tracking_code: r.tracking_code,
      created_at: r.created_at,
      class: r.ai_predicted_class,
      confidence: r.ai_confidence,
      severity: r.severity,
      severity_score: r.severity_score,
      status: r.status,
    }));
    const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), log }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silajur_ai_log_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 2500);
  };

  type ModelInfo = { task?: string; classes?: Record<string, string>; path?: string };
  const modelEntries: [string, ModelInfo][] = health?.models
    ? (Object.entries(health.models) as [string, ModelInfo][])
    : [];

  return (
    <div id="ai-monitor-view" className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded tracking-wide font-mono uppercase">
            Ultralytics YOLO11 · FastAPI
          </span>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">AI Service Monitor</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            Status layanan inferensi dan riwayat keputusan AI yang tersimpan di database.
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={reports.length === 0}
          className="text-sm font-medium text-[#0F172A] hover:text-blue-700 border border-[#CBD5E1] hover:border-blue-300 px-3.5 py-2 rounded transition-colors flex items-center gap-1.5 bg-white shrink-0 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exportNotice ? 'Terekspor' : 'Export log AI'}</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Memeriksa layanan AI...</span>
        </div>
      ) : (
        <>
          {/* Service status cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#0F172A] text-white p-5 rounded-xl border border-slate-800 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Server className="w-5 h-5 text-blue-400" />
                  <h3 className="font-bold text-sm">Status Layanan</h3>
                </div>
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-400">Endpoint</span>
                    <span>127.0.0.1:8001</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span className="text-slate-400">Status</span>
                    <span className={health ? 'text-emerald-400' : 'text-red-400'}>
                      {health ? 'online' : 'offline'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Device</span>
                    <span className="text-blue-400">{health?.device || '—'}</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-800 mt-4 flex items-center gap-2">
                {health ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <span className="text-[11px] text-slate-300">
                  {health ? 'Model termuat dan siap menerima gambar.' : healthError}
                </span>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-sm text-[#0F172A]">Model Aktif</h3>
              </div>
              {health ? (
                <div className="space-y-3">
                  {modelEntries.map(([name, info]) => (
                    <div key={name} className="border border-slate-200 rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800 font-mono">{name}</span>
                        <span className="text-[10px] font-mono text-slate-400">{info.task || '—'}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Kelas: {Object.values(info.classes || {}).join(', ') || '—'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">{info.path}</div>
                    </div>
                  ))}
                  <div className="text-[10px] text-slate-400">
                    Strategi severity: {health.severity_strategy || '—'}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>{healthError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Laporan Dianalisis AI</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {analyzedCount}
                <span className="text-sm text-slate-400 font-normal"> / {reports.length}</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Menunggu Analisis</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{reports.length - analyzedCount}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Deteksi HIGH</div>
              <div className="text-2xl font-bold text-red-600 mt-1">
                {reports.filter((r) => r.severity === 'HIGH').length}
              </div>
            </div>
          </div>

          {/* Transparency Log */}
          <div className="border border-[#E2E8F0] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
              <div>
                <span className="text-xs font-semibold text-[#0F172A]">Log Keputusan AI</span>
                <span className="ml-2 text-xs text-[#64748b]">Diambil dari hasil deteksi yang tersimpan pada laporan</span>
              </div>
              <div className="flex items-center gap-1">
                {(['ALL', 'ANALYZED', 'PENDING'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                      filter === f
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {f === 'ALL' ? 'Semua' : f === 'ANALYZED' ? 'Dianalisis' : 'Pending'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider bg-white">
                  <tr>
                    <th className="py-3 px-4">Tiket</th>
                    <th className="py-3 px-4">Kelas Terdeteksi</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Status Laporan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Tidak ada data laporan.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-slate-700">{r.tracking_code}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {new Date(r.created_at).toLocaleString('id-ID')}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {r.ai_predicted_class ? (
                            <span className="font-semibold text-slate-800 uppercase">{r.ai_predicted_class}</span>
                          ) : (
                            <span className="text-slate-400">Belum dianalisis</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">
                          {r.ai_confidence != null ? `${Math.round(r.ai_confidence * 100)}%` : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            r.severity === 'HIGH'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : r.severity === 'LOW'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {r.severity} ({r.severity_score})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{r.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" />
            <span>
              Catatan: layanan inferensi memakai PyTorch/Ultralytics YOLO11, bukan OpenVINO. Severity berasal dari model
              severity dengan fallback heuristik.
            </span>
          </div>
        </>
      )}
    </div>
  );
};
