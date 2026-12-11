import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, BarChart2, Loader2, AlertCircle } from 'lucide-react';
import { AnalyticsData, AuthUser } from '../../types';

interface AnalystDashboardProps {
  currentUser: AuthUser | null;
}

export const AnalystDashboard: React.FC<AnalystDashboardProps> = ({ currentUser }) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      const token = localStorage.getItem('auth_token');
      try {
        const res = await fetch('/api/v1/analytics?range=30d', {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);
        if (!cancelled) setData(json.data as AnalyticsData);
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Gagal memuat analitik.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const handleExport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), analytics: data }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silajur_analytics_30d_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const value = (n: number | null | undefined, suffix = '') =>
    n === null || n === undefined ? '—' : `${n}${suffix}`;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-purple-600 mb-1">
            Modul Analisis Kebijakan & Tren Infrastruktur (PRD Bab 3.5)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Analitik Persistensi & Evaluasi Perbaikan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Analis: <span className="font-semibold text-slate-800">{currentUser?.name || 'Analis'}</span> | Wilayah: Kota Surabaya
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={!data}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors shadow-2xs self-start sm:self-auto disabled:opacity-50"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span>Export Laporan Analitik</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Memuat data analitik (30 hari)...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      ) : !data || data.totals.reports === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 mx-auto">
            <BarChart2 className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Analitik Menunggu Akumulasi Laporan Warga</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Belum ada laporan pada 30 hari terakhir. Metrik akan terisi otomatis seiring bertambahnya aduan dan riwayat perbaikan fisik.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Total Aduan Warga (30 hari)</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{data.totals.reports}</div>
              <div className="text-[11px] text-slate-400 mt-1">
                {data.totals.reports_open} terbuka · {data.totals.reports_closed} ditutup
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Rata-rata Waktu Perbaikan</div>
              <div className="text-2xl font-bold text-blue-600 mt-1">{value(data.avg_resolution_hours, ' jam')}</div>
              <div className="text-[11px] text-slate-400 mt-1">{data.totals.work_orders} work order</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Efisiensi Pemeliharaan</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{value(data.maintenance_efficiency_pct, '%')}</div>
              <div className="text-[11px] text-slate-400 mt-1">
                Rata-rata confidence AI {value(data.avg_ai_confidence_pct, '%')}
              </div>
            </div>
          </div>

          {/* Status Breakdown */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">Distribusi Status Laporan</h2>
              <p className="text-[11px] text-slate-500">Berdasarkan data 30 hari terakhir</p>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.status_breakdown.map((row) => (
                  <tr key={row.status}>
                    <td className="py-2.5 px-4 font-medium text-slate-800">{row.status}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-700">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
