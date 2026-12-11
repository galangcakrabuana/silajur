import React, { useState } from 'react';
import { Save, Check, Key, Info } from 'lucide-react';
import { AuthUser } from '../../types';

interface SettingsViewProps {
  currentUser: AuthUser | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentUser }) => {
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [keySaved, setKeySaved] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveKey = () => {
    const trimmed = geminiKey.trim();
    if (trimmed) {
      localStorage.setItem('gemini_api_key', trimmed);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div id="settings-view" className="p-6 lg:p-8 max-w-3xl mx-auto w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Pengaturan Sistem</h1>
          <p className="text-sm text-[#64748b] mt-0.5">Identitas operator dan integrasi opsional Co-Pilot.</p>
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
              <span>Simpan</span>
            </>
          )}
        </button>
      </div>

      {/* Operator Identity */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Identitas Operator</h2>
        <div className="flex items-center gap-4 pb-4 border-b border-[#F1F5F9]">
          <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold">
            {(currentUser?.name || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">{currentUser?.name || 'Pengguna'}</div>
            <div className="text-xs text-slate-500">{currentUser?.email || '—'}</div>
            <div className="text-[10px] font-mono text-blue-700 mt-1">
              Role: {currentUser?.roles?.[0]?.label || 'Tanpa role'} · @{currentUser?.username || '—'}
            </div>
          </div>
        </div>
      </section>

      {/* Server-side note */}
      <section>
        <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-4">Konfigurasi Operasional</h2>
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>
              Ambang batas inferensi, penugasan otomatis work order, dan notifikasi SMS dikelola di sisi server
              (backend/ai_service), bukan dari halaman ini.
            </p>
            <p className="text-slate-400">
              Perubahan konfigurasi produksi dilakukan melalui variabel lingkungan dan database, bukan preferensi browser.
            </p>
          </div>
        </div>
      </section>

      {/* Gemini API Key Section */}
      <section className="border-t border-[#E2E8F0] pt-6">
        <div className="flex items-center gap-2 mb-3">
          <Key className="w-4 h-4 text-purple-600" />
          <h2 className="text-xs font-semibold text-[#64748b] uppercase tracking-wider">Google Gemini API (Opsional)</h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Kunci ini hanya dipakai oleh panel Co-Pilot untuk jawaban dinamis. Tanpa kunci, Co-Pilot memakai perintah lokal.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            placeholder="Tempel API key Gemini (opsional)..."
            className="flex-1 bg-white border border-[#CBD5E1] rounded px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
          />
          <button
            onClick={handleSaveKey}
            className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold px-4 py-2.5 rounded transition-all flex items-center justify-center gap-1.5 shrink-0"
          >
            {keySaved ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Tersimpan</span>
              </>
            ) : (
              <span>Simpan Kunci</span>
            )}
          </button>
        </div>
        <div className="text-[10px] text-slate-400 mt-1.5">
          Kunci disimpan di localStorage browser dan dikirim langsung ke Google API. Untuk produksi, gunakan proxy server.
        </div>
      </section>
    </div>
  );
};
