import React, { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, AlertCircle, BarChart3 } from 'lucide-react';
import { AnalyticsData } from '../../types';

type Range = '7d' | '30d' | '90d';

function bucketSeries(
  series: { date: string; reported: number; resolved: number }[],
  maxBuckets = 14
) {
  if (series.length <= maxBuckets) {
    return series.map((d) => ({ label: d.date.slice(5), reported: d.reported, resolved: d.resolved }));
  }
  const bucketSize = Math.ceil(series.length / maxBuckets);
  const buckets: { label: string; reported: number; resolved: number }[] = [];
  for (let i = 0; i < series.length; i += bucketSize) {
    const chunk = series.slice(i, i + bucketSize);
    buckets.push({
      label: chunk[0]?.date.slice(5) ?? '',
      reported: chunk.reduce((sum, d) => sum + d.reported, 0),
      resolved: chunk.reduce((sum, d) => sum + d.resolved, 0),
    });
  }
  return buckets;
}

function formatNumber(value: number | null, suffix = ''): string {
  return value === null || value === undefined ? '—' : `${value}${suffix}`;
}

export const AnalyticsView: React.FC = () => {
  const [range, setRange] = useState<Range>('7d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exported, setExported] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      const token = localStorage.getItem('auth_token');
      try {
        const res = await fetch(`/api/v1/analytics?range=${range}`, {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.message || `HTTP ${res.status}`);
        }
        if (!cancelled) setData(json.data as AnalyticsData);
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Gagal memuat analitik.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [range]);

  const buckets = useMemo(() => (data ? bucketSeries(data.daily_series) : []), [data]);
  const maxVal = Math.max(1, ...buckets.map((d) => Math.max(d.reported, d.resolved)));
  const categoryTotal = data?.category_breakdown.reduce((sum, c) => sum + c.count, 0) ?? 0;

  const handleExport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), analytics: data }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silajur_analytics_${range}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2500);
  };

  return (
    <div id="analytics-view" className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Operational Analytics</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            Metrik dihitung langsung dari tabel laporan warga dan work order.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="border border-[#E2E8F0] rounded p-0.5 flex items-center gap-0.5 bg-[#F8FAFC]">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${range === r ? 'bg-white text-[#0F172A] shadow-xs border border-[#E2E8F0]' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {r === '7d' ? '7 hari' : r === '30d' ? '30 hari' : '90 hari'}
              </button>
            ))}
          </div>
          <button
            onClick={handleExport}
            disabled={!data}
            className="text-sm font-medium text-[#0F172A] hover:text-blue-700 border border-[#CBD5E1] hover:border-blue-300 px-3.5 py-2 rounded transition-colors flex items-center gap-1.5 bg-white disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exported ? 'Terekspor' : 'Export data'}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Memuat analitik...</span>
        </div>
      ) : error ? (
        <div className="py-10 px-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      ) : !data || data.totals.reports === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 mx-auto">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Belum Ada Data Pada Rentang Ini</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Analitik akan terisi otomatis setelah ada laporan warga dan work order pada {data?.range_days ?? 7} hari terakhir.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="flex flex-wrap gap-8 sm:gap-12 py-2 border-b border-[#E2E8F0] pb-6">
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Rata-rata Waktu Perbaikan</div>
              <div className="text-3xl font-bold text-[#0F172A] font-mono">{formatNumber(data.avg_resolution_hours, ' jam')}</div>
              <div className="text-[11px] text-[#64748b] mt-1">Dihitung dari work order selesai</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Rata-rata Confidence AI</div>
              <div className="text-3xl font-bold text-[#0F172A] font-mono">{formatNumber(data.avg_ai_confidence_pct, '%')}</div>
              <div className="text-[11px] text-[#64748b] mt-1">Cakupan deteksi: {formatNumber(data.detection_rate_pct, '%')} laporan</div>
            </div>
            <div className="w-px bg-[#E2E8F0] self-stretch" />
            <div>
              <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Efisiensi Pemeliharaan</div>
              <div className="text-3xl font-bold text-[#0F172A] font-mono">{formatNumber(data.maintenance_efficiency_pct, '%')}</div>
              <div className="text-[11px] text-[#64748b] mt-1">{data.totals.work_orders} work order · {data.totals.reports} laporan</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar Chart */}
            <div className="lg:col-span-7 border border-[#E2E8F0] rounded bg-white">
              <div className="px-5 py-4 border-b border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">Laporan vs Perbaikan</div>
                    <div className="text-xs text-[#64748b]">{data.range_days} hari terakhir</div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                      Dilaporkan
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                      Selesai
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-5 pb-5 pt-4">
                <div className="h-48 flex items-end justify-between gap-2 border-b border-slate-100">
                  {buckets.map((d, i) => (
                    <div key={`${d.label}-${i}`} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group min-w-0">
                      <div className="w-full flex justify-center items-end gap-1 h-40">
                        <div
                          className="w-3 sm:w-4 bg-blue-600 rounded-t transition-all group-hover:bg-blue-700"
                          style={{ height: `${(d.reported / maxVal) * 100}%` }}
                          title={`${d.label}: ${d.reported} dilaporkan`}
                        />
                        <div
                          className="w-3 sm:w-4 bg-emerald-500 rounded-t transition-all group-hover:bg-emerald-600"
                          style={{ height: `${(d.resolved / maxVal) * 100}%` }}
                          title={`${d.label}: ${d.resolved} selesai`}
                        />
                      </div>
                      <span className="text-[9px] font-medium text-slate-400 mt-1.5 truncate">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Issues by Type */}
            <div className="lg:col-span-5 border border-[#E2E8F0] rounded bg-white">
              <div className="px-5 py-4 border-b border-[#E2E8F0]">
                <div className="text-sm font-semibold text-[#0F172A]">Kategori Kerusakan</div>
                <div className="text-xs text-[#64748b]">Distribusi laporan warga</div>
              </div>
              <div className="px-5 py-4 space-y-4">
                {data.category_breakdown.length === 0 ? (
                  <div className="text-xs text-slate-400">Tidak ada data kategori.</div>
                ) : (
                  data.category_breakdown.map((it) => {
                    const pct = categoryTotal > 0 ? Math.round((it.count / categoryTotal) * 100) : 0;
                    return (
                      <div key={it.category}>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-slate-700 font-medium capitalize">{it.category}</span>
                          <span className="font-bold text-[#0F172A] font-mono">{it.count} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5">
                          <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Status Breakdown */}
          <div className="border border-[#E2E8F0] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="text-xs font-semibold text-[#0F172A]">Status Laporan</div>
              <div className="text-xs text-[#64748b]">Jumlah tiket per status pada rentang ini</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider bg-white">
                  <tr>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {data.status_breakdown.map((row) => (
                    <tr key={row.status} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{row.status}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-700">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
