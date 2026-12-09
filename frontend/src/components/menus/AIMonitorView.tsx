import React, { useState } from 'react';
import { Download, Cpu, Zap, Activity, ShieldCheck, BarChart3, Server, Thermometer } from 'lucide-react';
import { TransparencyLogEntry } from '../../types';
import { TRANSPARENCY_LOGS } from '../../data/mockData';

export const AIMonitorView: React.FC = () => {
  const [logs, setLogs] = useState<TransparencyLogEntry[]>(TRANSPARENCY_LOGS);
  const [filter, setFilter] = useState<'ALL' | 'VERIFIED' | 'PENDING' | 'FALSE_POSITIVE'>('ALL');
  const [exportNotice, setExportNotice] = useState(false);

  const handleVerify = (id: string, status: TransparencyLogEntry['verification']) => {
    setLogs((prev) => prev.map((item) => (item.id === id ? { ...item, verification: status } : item)));
  };

  const handleExport = () => {
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 3000);
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `ai_transparency_log_${new Date().toISOString().slice(0, 10)}.json`);
    a.click();
  };

  const filteredLogs = logs.filter((l) => {
    if (filter === 'VERIFIED') return l.verification.includes('Verified');
    if (filter === 'PENDING') return l.verification.includes('Pending');
    if (filter === 'FALSE_POSITIVE') return l.verification.includes('False');
    return true;
  });

  const models = [
    { 
      name: 'Vision Model V4 (Optical)', 
      desc: 'Edge frame anomaly detection & bounding segmentation', 
      inference: '4.2ms', 
      secondary: '128 fps (OpenVINO INT8)', 
      status: 'Online',
      device: 'Intel Core Ultra NPU',
      optimization: 'NNCF Quantized (INT8)',
      baseline: '18.4ms (CPU FP32)',
      speedup: '4.38x'
    },
    { 
      name: 'Anomaly Classifier V2', 
      desc: 'Multi-sensor cross-corroboration & hazard categorization', 
      inference: '1.8ms', 
      secondary: '320 fps (OpenVINO FP16)', 
      status: 'Online',
      device: 'Intel Arc GPU',
      optimization: 'Post-Training Opt (FP16)',
      baseline: '7.5ms (CPU FP32)',
      speedup: '4.16x'
    },
    { 
      name: 'Traffic Impact Predictor', 
      desc: 'Flow impact forecasting & composite exposure scoring', 
      inference: '12.5ms', 
      secondary: '80 fps (OpenVINO FP16)', 
      status: 'Online',
      device: 'Intel Core Ultra CPU',
      optimization: 'OpenVINO Runtime (FP16)',
      baseline: '48.2ms (CPU FP32)',
      speedup: '3.85x'
    },
  ];

  const edgeNodes = [
    {
      id: 'SBY-EDGE-DARMO-01',
      location: 'Jl. Raya Darmo (Taman Bungkul)',
      device: 'Intel® Core™ Ultra 7 165H',
      accelerator: 'Intel® AI Boost NPU',
      status: 'Online',
      temp: '42°C',
      power: '12W',
      fps: '128 FPS',
      latency: '4.2ms',
      cctvCount: 4
    },
    {
      id: 'SBY-EDGE-TUNJUNGAN-02',
      location: 'Jl. Tunjungan (Siola)',
      device: 'Intel® Core™ Ultra 7 165H',
      accelerator: 'Intel® Arc™ GPU',
      status: 'Online',
      temp: '54°C',
      power: '24W',
      fps: '320 FPS',
      latency: '1.8ms',
      cctvCount: 6
    },
    {
      id: 'SBY-EDGE-AYANI-03',
      location: 'Jl. Ahmad Yani (Frontage)',
      device: 'Intel® Core™ i5-1340P',
      accelerator: 'Intel® Xe Graphics',
      status: 'Online',
      temp: '48°C',
      power: '18W',
      fps: '85 FPS',
      latency: '8.4ms',
      cctvCount: 3
    },
    {
      id: 'SBY-EDGE-MAYJEN-04',
      location: 'Jl. Mayjen Sungkono (Underpass)',
      device: 'Intel® Core™ Ultra 5 125H',
      accelerator: 'Intel® AI Boost NPU',
      status: 'Online',
      temp: '39°C',
      power: '9W',
      fps: '110 FPS',
      latency: '4.8ms',
      cctvCount: 2
    }
  ];

  return (
    <div id="ai-monitor-view" className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded tracking-wide font-mono uppercase">
              Intel® OpenVINO™ Optimized
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mt-1">AI Model Monitor & Transparency</h1>
          <p className="text-sm text-[#64748b] mt-0.5">Real-time model performance, Intel® hardware acceleration metrics, and audit logs.</p>
        </div>
        <button
          onClick={handleExport}
          className="text-sm font-medium text-[#0F172A] hover:text-blue-700 border border-[#CBD5E1] hover:border-blue-300 px-3.5 py-2 rounded transition-colors flex items-center gap-1.5 bg-white shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exportNotice ? 'Exported' : 'Export transparency log'}</span>
        </button>
      </div>

      {/* Hardware Acceleration Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* OpenVINO Specs */}
        <div className="bg-[#0F172A] text-white p-5 rounded-xl border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Cpu className="w-5 h-5 text-blue-400" />
              <h3 className="font-bold text-sm">Intel® OpenVINO™ Environment</h3>
            </div>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Toolkit Version</span>
                <span className="text-blue-400 font-semibold">2024.2.0-LTS</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Target Device</span>
                <span>Intel® Core™ Ultra 7</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Optimization Library</span>
                <span>Intel® NNCF / POT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Model Format</span>
                <span className="text-emerald-400">OpenVINO IR (.xml/.bin)</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-800 mt-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] text-slate-300">NNCF INT8 Quantization enables low-power high-speed execution.</span>
          </div>
        </div>

        {/* Live Hardware Utilization */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-sm text-[#0F172A]">Hardware Execution Units</h3>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1 font-semibold text-slate-700">
                <span>Intel® AI Boost NPU (Neural Processing Unit)</span>
                <span className="text-blue-600 font-mono">68% Load</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '68%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1 font-semibold text-slate-700">
                <span>Intel® Arc™ GPU (Graphics Unit)</span>
                <span className="text-amber-600 font-mono">42% Load</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full" style={{ width: '42%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1 font-semibold text-slate-700">
                <span>Intel® Xeon® / Core™ CPU</span>
                <span className="text-emerald-600 font-mono">15% Load</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '15%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Inference Speedup */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-sm text-[#0F172A]">Performance Uplift</h3>
            </div>
            <p className="text-xs text-slate-500">
              Intel® OpenVINO™ optimizes graph calculations, memory access, and executes on specialized low-power NPU hardware blocks.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-center mt-3 pt-3 border-t border-[#E2E8F0]">
            <div>
              <div className="text-[10px] text-slate-400 font-semibold uppercase">Avg Latency Drop</div>
              <div className="text-2xl font-black text-emerald-600 font-mono">-77.1%</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-semibold uppercase">Energy Saving</div>
              <div className="text-2xl font-black text-blue-600 font-mono">4.5x</div>
            </div>
          </div>
        </div>
      </div>

      {/* Model Status Table */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
          <span className="text-xs font-semibold text-[#64748b] uppercase tracking-wider">Active Models (Intel Optimized)</span>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Active Acceleration
          </span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider bg-white">
            <tr>
              <th className="py-3 px-4">Model</th>
              <th className="py-3 px-4">Device Target</th>
              <th className="py-3 px-4 hidden md:table-cell">Optimization Method</th>
              <th className="py-3 px-4">OpenVINO Latency</th>
              <th className="py-3 px-4 hidden sm:table-cell">Baseline CPU</th>
              <th className="py-3 px-4">Speedup</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {models.map((m) => (
              <tr key={m.name} className="hover:bg-[#F8FAFC] transition-colors">
                <td className="py-3 px-4 font-semibold text-[#0F172A]">
                  <div>{m.name}</div>
                  <div className="text-[10px] text-slate-400 font-normal hidden sm:block">{m.desc}</div>
                </td>
                <td className="py-3 px-4 font-medium text-slate-700">
                  <span className="bg-slate-100 border border-slate-200 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono">
                    {m.device}
                  </span>
                </td>
                <td className="py-3 px-4 text-[#64748b] font-mono text-[11px] hidden md:table-cell">{m.optimization}</td>
                <td className="py-3 px-4 font-mono font-bold text-blue-600">{m.inference}</td>
                <td className="py-3 px-4 font-mono text-slate-400 hidden sm:table-cell">{m.baseline}</td>
                <td className="py-3 px-4 font-mono text-emerald-600 font-bold">{m.speedup}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {m.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Intel Edge Device Fleet Monitor */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden bg-white">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold text-[#0F172A]">Intel® Edge Device Fleet Monitor</span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Surabaya Edge Network</span>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {edgeNodes.map((node) => (
            <div key={node.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between gap-3 shadow-xs">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">{node.id}</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {node.status}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-[#0F172A] truncate mb-2">{node.location}</h4>

                <div className="space-y-1 text-[11px] text-slate-600 font-mono">
                  <div className="flex justify-between">
                    <span>Host:</span>
                    <span className="text-[#0F172A] text-right truncate max-w-[120px]">{node.device}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Target:</span>
                    <span className="text-blue-600 font-semibold">{node.accelerator}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200/55 pt-1 mt-1">
                    <span>Streams:</span>
                    <span className="text-slate-700">{node.cctvCount} CCTVs</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200/60 pt-2 grid grid-cols-3 gap-1 text-center font-mono text-[10px] bg-white p-2 rounded-lg border">
                <div>
                  <div className="text-slate-400 flex items-center justify-center gap-0.5">
                    <Thermometer className="w-3 h-3 text-red-400" />
                    <span>Temp</span>
                  </div>
                  <div className="font-bold text-[#0F172A]">{node.temp}</div>
                </div>
                <div>
                  <div className="text-slate-400">Power</div>
                  <div className="font-bold text-[#0F172A]">{node.power}</div>
                </div>
                <div>
                  <div className="text-slate-400">Perf</div>
                  <div className="font-bold text-emerald-600">{node.fps}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transparency Log */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
          <div>
            <span className="text-xs font-semibold text-[#0F172A]">Algorithmic Transparency Log</span>
            <span className="ml-2 text-xs text-[#64748b]">Auditable trail of automated decisions and operator audits</span>
          </div>
          <div className="flex items-center gap-1">
            {(['ALL', 'PENDING', 'VERIFIED'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  filter === f
                    ? f === 'ALL' ? 'bg-[#0F172A] text-white'
                      : f === 'PENDING' ? 'bg-amber-700 text-white'
                      : 'bg-emerald-700 text-white'
                    : f === 'PENDING' ? 'text-amber-700 hover:bg-amber-50'
                      : f === 'VERIFIED' ? 'text-emerald-700 hover:bg-emerald-50'
                      : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f === 'ALL' ? 'All' : f === 'PENDING' ? 'Pending' : 'Verified'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider bg-white">
              <tr>
                <th className="py-3 px-4">Log ID / Timestamp</th>
                <th className="py-3 px-4">Event Ref</th>
                <th className="py-3 px-4">Decision</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Audit Status</th>
                <th className="py-3 px-4 text-right">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-mono font-semibold text-slate-700">{log.id}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{log.timestamp}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-blue-600 font-semibold">{log.eventId}</td>
                  <td className="py-3 px-4 text-[#0F172A]">{log.decisionType}</td>
                  <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">{log.confidence}%</td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      log.verification.includes('True Pos') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : log.verification.includes('False') ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {log.verification}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleVerify(log.id, 'Verified - True Pos')}
                        className="px-2 py-1 text-emerald-700 hover:bg-emerald-50 rounded text-[11px] font-medium transition-colors"
                      >
                        Verify
                      </button>
                      <button
                        onClick={() => handleVerify(log.id, 'False Positive')}
                        className="px-2 py-1 text-red-700 hover:bg-red-50 rounded text-[11px] font-medium transition-colors"
                      >
                        False Pos
                      </button>
                    </div>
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
