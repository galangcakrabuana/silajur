import React, { useState } from 'react';
import { Save, Check, Key } from 'lucide-react';
import { ASSETS } from '../../data/mockData';

export const SettingsView: React.FC = () => {
  const [minConfidence, setMinConfidence] = useState(85);
  const [autoDispatchHigh, setAutoDispatchHigh] = useState(false);
  const [edgeAnonymization, setEdgeAnonymization] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [refreshRate, setRefreshRate] = useState('15s');
  const [saved, setSaved] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [keySaved, setKeySaved] = useState(false);

  const handleSaveKey = () => {
    localStorage.setItem('gemini_api_key', geminiKey.trim());
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div id="settings-view" className="p-6 lg:p-8 max-w-3xl mx-auto w-full space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Surabaya System Settings</h1>
          <p className="text-sm text-[#64748b] mt-0.5">Operational thresholds, AI triage parameters, and Surabaya City operator permissions.</p>
        </div>
        <button
          onClick={handleSave}
          className="bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-medium px-4 py-2 rounded transition-colors flex items-center gap-1.5 shrink-0"
        >
          {saved ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>

      {/* Operator Identity */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Operator Identity</h2>
        <div className="flex items-center gap-4 pb-4 border-b border-[#F1F5F9]">
          <img
            src={ASSETS.operatorAvatar}
            alt="Operator Avatar"
            className="w-12 h-12 rounded-full object-cover border border-slate-200"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">Surabaya Operator #042 — Lead Civil Infrastructure Analyst</div>
            <div className="text-xs text-slate-500">galanggt2230@gmail.com</div>
            <div className="text-[10px] font-mono text-blue-700 mt-1">Level 3 Security Clearance: Surabaya City Command Center</div>
          </div>
        </div>
      </section>

      {/* AI Vision Thresholds */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Computer Vision & AI Inference Thresholds</h2>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <label className="font-medium text-slate-800">
                Minimum confidence level for hazard detection
              </label>
              <span className="font-bold text-blue-600 font-mono">{minConfidence}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="98"
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0F172A]"
            />
            <div className="text-[11px] text-slate-400 mt-1">Standard recommendation: 80–90%</div>
          </div>

          <div className="flex items-center justify-between py-3 border-t border-[#F1F5F9]">
            <div>
              <div className="text-sm font-medium text-slate-800">Edge privacy anonymization (Surabaya GIS)</div>
              <div className="text-xs text-slate-500">Blur faces and license plates on Surabaya CCTV cameras before sending to cloud.</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer ml-4">
              <input
                type="checkbox"
                checked={edgeAnonymization}
                onChange={(e) => setEdgeAnonymization(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:bg-[#0F172A] transition-colors" />
              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-4" />
            </label>
          </div>

          <div className="flex items-center justify-between py-3 border-t border-[#F1F5F9]">
            <div>
              <div className="text-sm font-medium text-slate-800">Automated work order (SPK) dispatch for high hazards</div>
              <div className="text-xs text-slate-500">Automatically draft work orders (SPK) for severe damage on main Surabaya roads.</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer ml-4">
              <input
                type="checkbox"
                checked={autoDispatchHigh}
                onChange={(e) => setAutoDispatchHigh(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:bg-[#0F172A] transition-colors" />
              <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-4" />
            </label>
          </div>
        </div>
      </section>

      {/* Notification & Stream */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Telemetry & Geographic Zone Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">CCTV sensor refresh cycle</label>
            <select
              value={refreshRate}
              onChange={(e) => setRefreshRate(e.target.value)}
              className="w-full bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="5s">Every 5 seconds (Ultra real-time)</option>
              <option value="15s">Every 15 seconds (Standard operational)</option>
              <option value="60s">Every 1 minute (Bandwidth saving)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Geographic GIS Zone</label>
            <select className="w-full bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Surabaya & East Java Metropolitan Network</option>
              <option>Surabaya-Gempol Highway Corridor & Gerbangkertosusila</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between py-3 border-t border-[#F1F5F9] mt-4">
          <div>
            <div className="text-sm font-medium text-slate-800">SMS notifications for critical incidents</div>
            <div className="text-xs text-slate-500">Send automated SMS alerts to standby teams during HIGH priority hazards in Surabaya.</div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer ml-4">
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:bg-[#0F172A] transition-colors" />
            <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-4" />
          </label>
        </div>
      </section>

      {/* Gemini API Key Section */}
      <section className="border-t border-[#E2E8F0] pt-6">
        <div className="flex items-center gap-2 mb-3">
          <Key className="w-4 h-4 text-purple-600" />
          <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider">Google Gemini™ API Integration</h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Provide your Gemini API key to enable live, dynamic responses in the Smart City Co-Pilot chatbot panel.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            placeholder="Paste your Gemini API key here..."
            className="flex-1 bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
          />
          <button
            onClick={handleSaveKey}
            className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold px-4 py-2.5 rounded transition-all flex items-center justify-center gap-1.5 shrink-0"
          >
            {keySaved ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved Key</span>
              </>
            ) : (
              <span>Save Key</span>
            )}
          </button>
        </div>
        <div className="text-[10px] text-slate-400 mt-1.5">
          Your key is saved locally in your browser storage and is sent directly to Google APIs.
        </div>
      </section>
    </div>
  );
};
