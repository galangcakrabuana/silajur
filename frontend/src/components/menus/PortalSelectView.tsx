import React from 'react';
import { 
  Users, 
  ShieldCheck, 
  ArrowRight, 
  Layers, 
  MapPin, 
  Lock, 
  FileText, 
  ArrowLeft 
} from 'lucide-react';

interface PortalSelectViewProps {
  onSelectCitizen: () => void;
  onSelectInternal: () => void;
  onBackToPresentation: () => void;
}

export const PortalSelectView: React.FC<PortalSelectViewProps> = ({
  onSelectCitizen,
  onSelectInternal,
  onBackToPresentation,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-['Inter',sans-serif]">
      {/* Brand Header */}
      <div className="max-w-md mx-auto text-center mb-8">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 shadow-2xs mb-4">
          <div className="w-6 h-6 rounded bg-[#0F172A] flex items-center justify-center text-white">
            <Layers className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <span className="font-bold text-[#0F172A] text-sm tracking-tight">SiLajur Surabaya</span>
        </div>
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Pilih Akses Layanan</h1>
        <p className="mt-1.5 text-xs text-slate-500 max-w-sm mx-auto">
          Silakan tentukan jenis portal yang ingin Anda gunakan untuk memantau atau mengelola jalan Kota Surabaya.
        </p>
      </div>

      {/* Two Portal Cards */}
      <div className="max-w-3xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. Citizen Portal Card */}
        <div 
          onClick={onSelectCitizen}
          className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-xl p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6" />
            </div>

            <div>
              <div className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 mb-1.5">
                Masyarakat Umum
              </div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Lapor Jalan & Cek Status
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Kirim pengaduan lubang, genangan, atau kerusakan jalan Surabaya secara langsung, serta lacak progres penanganannya menggunakan kode tiket.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 pt-1">
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>Pelaporan titik lokasi & bukti foto</span>
              </li>
              <li className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Tanpa kewajiban login / registrasi akun</span>
              </li>
            </ul>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between text-xs font-semibold text-blue-600">
            <span>Buka Portal Pengaduan</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 2. Internal Staff Card */}
        <div 
          onClick={onSelectInternal}
          className="bg-white border border-slate-200 hover:border-slate-400 hover:shadow-md rounded-xl p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 group-hover:scale-105 transition-transform">
              <Lock className="w-6 h-6 text-[#0F172A]" />
            </div>

            <div>
              <div className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 mb-1.5">
                Petugas Dinas / Kedinasan
              </div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-slate-800 transition-colors">
                Portal Internal Kedinasan
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Login akun resmi untuk Supervisor Infrastruktur, Petugas Inspeksi Lapangan, Tim Pemeliharaan (PU), Analis, dan Administrator Sistem.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 pt-1">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>Akses aman berbasis RBAC & Token</span>
              </li>
              <li className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Command Center, GIS Map & Work Order</span>
              </li>
            </ul>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between text-xs font-semibold text-slate-900">
            <span>Masuk ke Akun Petugas</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Back to Public Landing */}
      <div className="text-center mt-8">
        <button
          onClick={onBackToPresentation}
          className="text-xs text-slate-500 hover:text-slate-800 font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Halaman Beranda Publik</span>
        </button>
      </div>
    </div>
  );
};
