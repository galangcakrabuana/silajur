import React, { useState } from 'react';
import { Bell, User, Menu, RotateCcw, CheckCircle2, Camera } from 'lucide-react';
import { MenuView } from '../../types';

interface TopHeaderProps {
  currentView: MenuView;
  onSelectView: (view: MenuView) => void;
  onToggleMobileMenu?: () => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onResetDemoData: () => void;
  onOpenUploadModal: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentView,
  onToggleMobileMenu,
  demoMode,
  onToggleDemoMode,
  onResetDemoData,
  onOpenUploadModal,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const getTitle = () => {
    switch (currentView) {
      case 'overview': return { main: 'Pusat Komando (Command Center)', sub: 'SiLajur - Pengawasan Infrastruktur Jalan Surabaya' };
      case 'map': return { main: 'Peta Geospasial Surabaya (GIS)', sub: 'SiLajur - Titik Anomali & Kerusakan Jalan Aktif' };
      case 'events': return { main: 'Investigasi & Triage Insiden', sub: 'SiLajur - Pemeriksaan Bukti & Prioritas Penanganan' };
      case 'maintenance': return { main: 'Daftar Surat Perintah Kerja (Work Order)', sub: 'SiLajur - Manajemen Penugasan Tim Reaksi Cepat PU' };
      case 'analytics': return { main: 'Analitik & Evaluasi Jalan', sub: 'SiLajur - Tren Kerusakan Berulang & SLA Penanganan' };
      case 'ai-monitor': return { main: 'Kesehatan Sistem & AI Worker', sub: 'SiLajur - Status Inferensi Model YOLO11 GPU' };
      case 'settings': return { main: 'Pengaturan Sistem', sub: 'SiLajur - Konfigurasi Ambang Batas & Hak Akses' };
      default: return { main: 'SiLajur Surabaya', sub: 'Sistem Informasi Layanan Jalan Kota Surabaya' };
    }
  };

  const { main, sub } = getTitle();

  return (
    <header
      id="top-app-bar"
      className="bg-white border-b border-[#E2E8F0] flex justify-between items-center w-full px-5 lg:px-7 h-14 sticky top-0 z-30 shrink-0"
    >
      {/* Left */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 rounded text-slate-500 hover:bg-slate-100 transition-colors"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#0F172A] tracking-tight leading-tight truncate">{main}</h2>
          <p className="text-[11px] text-[#64748b] hidden sm:block truncate">{sub}</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Upload Photo Button */}
        <button
          onClick={onOpenUploadModal}
          id="upload-photo-btn"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
          title="Upload foto kondisi jalan Surabaya"
        >
          <Camera className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Uji YOLO Foto</span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            id="notifications-btn"
            onClick={() => { setShowNotifications(!showNotifications); setShowProfileMenu(false); }}
            className="p-2 rounded text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-1 w-76 bg-white rounded border border-[#E2E8F0] shadow-lg z-50 overflow-hidden" style={{ width: '20rem' }}>
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A]">Surabaya System Notifications</span>
                <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-mono">3 New</span>
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-red-800">High Water Pooling</span>
                    <span className="text-[10px] text-slate-400">14:02 WIB</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">Jl. Raya Darmo is flooded up to 15cm near Taman Bungkul.</p>
                </div>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-800">Transportation Dept Sensor Offline</span>
                    <span className="text-[10px] text-slate-400">12:45 WIB</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">Pemuda & Yos Sudarso intersection lost optical radar signal.</p>
                </div>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">AI V4 Health Check</span>
                    <span className="text-[10px] text-slate-400">13:00 WIB</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">Model V4 operating at 94.2% accuracy in Surabaya.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            id="profile-btn"
            onClick={() => { setShowProfileMenu(!showProfileMenu); setShowNotifications(false); }}
            className="p-1.5 rounded hover:bg-slate-100 transition-colors text-slate-500"
            aria-label="User profile"
          >
            <User className="w-5 h-5" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-1 w-56 bg-white rounded border border-[#E2E8F0] shadow-lg z-50 p-3 text-xs">
              <div className="font-semibold text-[#0F172A]">Surabaya Operator #042</div>
              <div className="text-slate-500 text-[11px]">galanggt2230@gmail.com</div>
              <div className="flex items-center gap-1 mt-1 text-emerald-700 text-[10px] font-medium">
                <CheckCircle2 className="w-3 h-3" />
                <span>Active Shift — Surabaya Command</span>
              </div>
              <div className="h-px bg-slate-100 my-2" />
              <button onClick={() => setShowProfileMenu(false)} className="w-full text-left py-1 text-slate-600 hover:text-slate-900 transition-colors">
                Account Settings
              </button>
              <button onClick={() => setShowProfileMenu(false)} className="w-full text-left py-1 text-slate-600 hover:text-slate-900 transition-colors">
                Audit & Compliance Access Key
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
