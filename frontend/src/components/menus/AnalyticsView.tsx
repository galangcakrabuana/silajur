import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Download } from 'lucide-react';
import { RECURRING_ISSUES } from '../../data/mockData';

interface AnalyticsViewProps {
  onInspectLocation?: (locationId: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ onInspectLocation }) => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [exported, setExported] = useState(false);

  const handleExport = () => {
    setExported(true);
    setTimeout(() => setExported(false), 3000);
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      generatedAt: new Date().toISOString(),
      kpis: { avgResolutionTime: '4.2 hrs', detectionAccuracy: '94.8%', maintenanceEfficiency: '88.4%' },
      recurringIssues: RECURRING_ISSUES,
    }, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `road_ops_analytics_${new Date().toISOString().slice(0, 10)}.json`);
    a.click();
  };

  const daysData = [
    { day: 'Mon', reported: 18, resolved: 14 },
    { day: 'Tue', reported: 24, resolved: 21 },
    { day: 'Wed', reported: 19, resolved: 17 },
    { day: 'Thu', reported: 29, resolved: 26 },
    { day: 'Fri', reported: 32, resolved: 28 },
    { day: 'Sat', reported: 15, resolved: 16 },
    { day: 'Sun', reported: 12, resolved: 14 },
  ];
  const maxVal = Math.max(...daysData.map((d) => Math.max(d.reported, d.resolved)));

  const issueTypes = [
    { label: 'Surface Degradation (Potholes/Cracks)', pct: 38, color: 'bg-blue-600' },
    { label: 'Drainage & Standing Water', pct: 26, color: 'bg-indigo-500' },
    { label: 'Road Debris & Shoulder Obstructions', pct: 18, color: 'bg-amber-500' },
    { label: 'Signal & Electronics Faults', pct: 12, color: 'bg-purple-500' },
    { label: 'Guardrails & Barriers', pct: 6, color: 'bg-red-500' },
  ];

  return (
    <div id="analytics-view" className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Operational Analytics</h1>
          <p className="text-sm text-[#64748b] mt-0.5">System performance and infrastructure health metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="border border-[#E2E8F0] rounded p-0.5 flex items-center gap-0.5 bg-[#F8FAFC]">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${timeRange === r ? 'bg-white text-[#0F172A] shadow-xs border border-[#E2E8F0]' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {r === '7d' ? '7 days' : r === '30d' ? '30 days' : '90 days'}
              </button>
            ))}
          </div>
          <button
            onClick={handleExport}
            className="text-sm font-medium text-[#0F172A] hover:text-blue-700 border border-[#CBD5E1] hover:border-blue-300 px-3.5 py-2 rounded transition-colors flex items-center gap-1.5 bg-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exported ? 'Exported' : 'Export report'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip — no cards */}
      <div className="flex flex-wrap gap-8 sm:gap-12 py-2 border-b border-[#E2E8F0] pb-6">
        <div>
          <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Avg. Resolution Time</div>
          <div className="text-3xl font-bold text-[#0F172A] font-mono">4.2 hrs</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-700 font-semibold">
            <TrendingDown className="w-3 h-3" />
            <span>−12% vs previous period</span>
          </div>
        </div>
        <div className="w-px bg-[#E2E8F0] self-stretch" />
        <div>
          <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Detection Accuracy</div>
          <div className="text-3xl font-bold text-[#0F172A] font-mono">94.8%</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-700 font-semibold">
            <TrendingUp className="w-3 h-3" />
            <span>+1.2% after model refinement</span>
          </div>
        </div>
        <div className="w-px bg-[#E2E8F0] self-stretch" />
        <div>
          <div className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-0.5">Maintenance Efficiency</div>
          <div className="text-3xl font-bold text-[#0F172A] font-mono">88.4%</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-700 font-semibold">
            <TrendingUp className="w-3 h-3" />
            <span>Resource deployment optimum</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Bar Chart */}
        <div className="lg:col-span-7 border border-[#E2E8F0] rounded bg-white">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#0F172A]">Issues Over Time</div>
                <div className="text-xs text-[#64748b]">Reported anomalies vs resolved tasks</div>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                  Reported
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                  Resolved
                </div>
              </div>
            </div>
          </div>
          <div className="px-5 pb-5 pt-4">
            <div className="h-48 flex items-end justify-between gap-2 border-b border-slate-100">
              {daysData.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <div className="w-full flex justify-center items-end gap-1 h-40">
                    <div
                      className="w-4 bg-blue-600 rounded-t transition-all group-hover:bg-blue-700 relative"
                      style={{ height: `${(d.reported / maxVal) * 100}%` }}
                    >
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">{d.reported}</span>
                    </div>
                    <div
                      className="w-4 bg-emerald-500 rounded-t transition-all group-hover:bg-emerald-600 relative"
                      style={{ height: `${(d.resolved / maxVal) * 100}%` }}
                    >
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">{d.resolved}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 mt-1.5">{d.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Issues by Type */}
        <div className="lg:col-span-5 border border-[#E2E8F0] rounded bg-white">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <div className="text-sm font-semibold text-[#0F172A]">Issues by Type</div>
            <div className="text-xs text-[#64748b]">Classification of detected anomalies</div>
          </div>
          <div className="px-5 py-4 space-y-4">
            {issueTypes.map((it) => (
              <div key={it.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-700 font-medium">{it.label}</span>
                  <span className="font-bold text-[#0F172A] font-mono">{it.pct}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div className={`${it.color} h-1.5 rounded-full`} style={{ width: `${it.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recurring Issues Table */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div className="text-xs font-semibold text-[#0F172A]">Recurring Issues</div>
          <div className="text-xs text-[#64748b]">Identified chronic hotspots requiring long-term civil engineering solutions</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider bg-white">
              <tr>
                <th className="py-3 px-4">Location ID</th>
                <th className="py-3 px-4">Issue Type</th>
                <th className="py-3 px-4">Frequency</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {RECURRING_ISSUES.map((rec) => (
                <tr key={rec.locationId} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-700">{rec.locationId}</td>
                  <td className="py-3 px-4 font-medium text-[#0F172A]">{rec.issueType}</td>
                  <td className="py-3 px-4 text-slate-600 font-mono">{rec.frequency}</td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      rec.status === 'Requires Structural Review'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : rec.status === 'Monitoring'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {rec.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => alert(`Engineering audit record for hotspot ${rec.locationId}`)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors"
                    >
                      Audit record →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
