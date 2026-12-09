import React, { useState } from 'react';
import { Save, Check } from 'lucide-react';
import { ASSETS } from '../../data/mockData';

export const SettingsView: React.FC = () => {
  const [minConfidence, setMinConfidence] = useState(85);
  const [autoDispatchHigh, setAutoDispatchHigh] = useState(false);
  const [edgeAnonymization, setEdgeAnonymization] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [refreshRate, setRefreshRate] = useState('15s');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div id="settings-view" className="p-6 lg:p-8 max-w-3xl mx-auto w-full space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Konfigurasi Sistem Surabaya</h1>
          <p className="text-sm text-[#64748b] mt-0.5">Ambang batas operasional, parameter triase AI, dan wewenang operator Kota Surabaya.</p>
        </div>
        <button
          onClick={handleSave}
          className="bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-medium px-4 py-2 rounded transition-colors flex items-center gap-1.5 shrink-0"
        >
          {saved ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Tersimpan</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </>
          )}
        </button>
      </div>

      {/* Operator Identity */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Identitas Operator</h2>
        <div className="flex items-center gap-4 pb-4 border-b border-[#F1F5F9]">
          <img
            src={ASSETS.operatorAvatar}
            alt="Operator Avatar"
            className="w-12 h-12 rounded-full object-cover border border-slate-200"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">Operator Surabaya #042 — Analis Infrastruktur Sipil Utama</div>
            <div className="text-xs text-slate-500">galanggt2230@gmail.com</div>
            <div className="text-[10px] font-mono text-blue-700 mt-1">Tingkat Izin Level 3: Command Center Pemerintah Kota Surabaya</div>
          </div>
        </div>
      </section>

      {/* AI Vision Thresholds */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Ambang Batas Visi Komputer & Inferensi AI</h2>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <label className="font-medium text-slate-800">
                Minimum tingkat kepercayaan untuk mendeteksi bahaya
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
            <div className="text-[11px] text-slate-400 mt-1">Rekomendasi standar: 80–90%</div>
          </div>

          <div className="flex items-center justify-between py-3 border-t border-[#F1F5F9]">
            <div>
              <div className="text-sm font-medium text-slate-800">Anonimisasi privasi edge (Surabaya GIS)</div>
              <div className="text-xs text-slate-500">Kaburkan wajah dan plat nomor pada kamera CCTV Surabaya sebelum dikirim ke cloud.</div>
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
              <div className="text-sm font-medium text-slate-800">Otomatisasi pengiriman SPK untuk bahaya tinggi</div>
              <div className="text-xs text-slate-500">Otomatis siapkan draf SPK untuk kerusakan berat di jalan utama Surabaya.</div>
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
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Pengaturan Telemetri & Zona Wilayah</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Siklus pembaruan sensor CCTV</label>
            <select
              value={refreshRate}
              onChange={(e) => setRefreshRate(e.target.value)}
              className="w-full bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="5s">Setiap 5 detik (Real-time ultra)</option>
              <option value="15s">Setiap 15 detik (Operasional standar)</option>
              <option value="60s">Setiap 1 menit (Hemat bandwidth)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Zona Geografis GIS</label>
            <select className="w-full bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Surabaya & Jawa Timur Metropolitan Network</option>
              <option>Koridor Tol Surabaya-Gempol & Gerbangkertosusila</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between py-3 border-t border-[#F1F5F9] mt-4">
          <div>
            <div className="text-sm font-medium text-slate-800">Notifikasi SMS untuk insiden kritis</div>
            <div className="text-xs text-slate-500">Kirim pesan SMS otomatis ke tim siaga saat ada bahaya prioritas HIGH di Surabaya.</div>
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
    </div>
  );
};
