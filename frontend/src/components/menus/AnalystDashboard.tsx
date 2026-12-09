import React, { useState } from 'react';
import { 
  TrendingUp, 
  MapPin, 
  FileSpreadsheet, 
  Layers, 
  Calendar, 
  BarChart2, 
  AlertOctagon 
} from 'lucide-react';
import { AuthUser } from '../../types';

interface AnalystDashboardProps {
  currentUser: AuthUser | null;
}

export const AnalystDashboard: React.FC<AnalystDashboardProps> = ({ currentUser }) => {
  const [selectedCorridor, setSelectedCorridor] = useState('ALL');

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
            Analis: <span className="font-semibold text-slate-800">{currentUser?.name || 'Dewi Lestari'}</span> | Wilayah: Kota Surabaya
          </p>
        </div>

        <button
          onClick={() => alert('Mengekspor laporan ringkasan data analitik ke CSV...')}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors shadow-2xs self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span>Export Laporan Analitik</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Total Aduan Warga Masuk</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">Real-time</div>
          <div className="text-[11px] text-slate-400 mt-1">Tersinkronisasi database SQLite</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Status Verifikasi Lapangan</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">Aktif</div>
          <div className="text-[11px] text-emerald-600 mt-1">Pengawasan supervisor</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Siklus Pemeliharaan (WO)</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">Disposisi PU</div>
          <div className="text-[11px] text-slate-400 mt-1">Berdasarkan urgensi laporan warga</div>
        </div>
      </div>

      {/* Empty State Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3 shadow-2xs">
        <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 mx-auto">
          <BarChart2 className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900">Analitik Menunggu Akumulasi Laporan Warga</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Semua metrik dan grafik analitik koridor kini dikosongkan dari angka fiktif. Metrik akan terisi secara dinamis seiring bertambahnya aduan dan riwayat perbaikan fisik dari warga.
        </p>
      </div>
    </div>
  );
};
