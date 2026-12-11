import React from 'react';
import {
  LayoutDashboard,
  Map as MapIcon,
  AlertTriangle,
  Wrench,
  BarChart3,
  Cpu,
  Layers,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { MenuView, AuthUser } from '../../types';

interface SideNavBarProps {
  currentView: MenuView;
  onSelectView: (view: MenuView) => void;
  unreadEventsCount?: number;
  currentUser?: AuthUser | null;
  onLogout?: () => void;
}

export const SideNavBar: React.FC<SideNavBarProps> = ({
  currentView,
  onSelectView,
  unreadEventsCount = 3,
  currentUser,
  onLogout,
}) => {
  const primaryRole = currentUser?.roles?.[0]?.name;

  // Filter navigation items strictly based on PRD Section 3 (RBAC)
  const navItems: { id: MenuView; label: string; icon: React.ComponentType<{ className?: string }>; roles?: string[] }[] = [
    { id: 'overview', label: primaryRole === 'field_officer' ? 'Tugas Lapangan' : 'Pusat Komando', icon: LayoutDashboard, roles: ['admin', 'supervisor', 'field_officer'] },
    { id: 'map', label: 'Peta Jalan (GIS)', icon: MapIcon, roles: ['admin', 'supervisor', 'field_officer'] },
    { id: 'events', label: 'Triage Insiden', icon: AlertTriangle, roles: ['admin', 'supervisor', 'field_officer'] },
    { id: 'maintenance', label: 'Surat Tugas (WO)', icon: Wrench, roles: ['admin', 'supervisor', 'maintenance_officer'] },
    { id: 'analytics', label: 'Analitik Wilayah', icon: BarChart3, roles: ['admin', 'supervisor', 'analyst'] },
    { id: 'ai-monitor', label: 'Kesehatan Sistem AI', icon: Cpu, roles: ['admin'] },
  ];

  const visibleNavItems = navItems.filter(item => {
    if (!item.roles) return true;
    if (!primaryRole) return true; // fallback
    return item.roles.includes(primaryRole);
  });

  return (
    <aside
      id="side-nav-bar"
      className="fixed left-0 top-0 h-screen w-64 bg-[#0F172A] text-[#94a3b8] border-r border-white/5 flex flex-col z-40 select-none"
    >
      {/* Brand */}
      <div
        className="px-5 py-5 border-b border-white/5 cursor-pointer"
        onClick={() => onSelectView('landing')}
      >
        <div className="flex items-center gap-2.5 group">
          <Layers className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <div className="text-[15px] font-bold text-white leading-tight group-hover:text-blue-200 transition-colors">
              SiLajur
            </div>
            <div className="text-[10px] text-[#475569] font-mono tracking-widest uppercase mt-0.5">
              Kota Surabaya
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => onSelectView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm font-medium transition-all duration-100 group ${
                isActive
                  ? 'bg-white/10 text-white'
                  : 'text-[#64748b] hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#475569] group-hover:text-[#94a3b8]'}`} />
                <span>{item.label}</span>
              </div>
              {item.id === 'events' && unreadEventsCount > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                  isActive ? 'bg-red-600 text-white' : 'bg-red-900/40 text-red-400'
                }`}>
                  {unreadEventsCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 pb-1 px-3">
          <div className="h-px bg-white/5" />
        </div>

        <button
          id="nav-item-landing"
          onClick={() => onSelectView('landing')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors ${
            currentView === 'landing'
              ? 'bg-white/10 text-white font-medium'
              : 'text-[#475569] hover:text-[#94a3b8] hover:bg-white/5'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Halaman Beranda Publik</span>
        </button>
      </nav>

      {/* Footer / User Profile & Logout */}
      <div className="px-3 py-3 border-t border-white/5 space-y-2">
        {currentUser && (
          <div className="px-2 py-1.5 rounded-lg bg-white/5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-300">
              <UserIcon className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-white truncate">{currentUser.name}</div>
              <div className="text-[10px] text-blue-400 uppercase tracking-wider font-mono">
                {currentUser.roles?.[0]?.label || 'Petugas'}
              </div>
            </div>
          </div>
        )}

        <button
          id="nav-item-logout"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium text-rose-400 hover:text-rose-200 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar Sesi</span>
        </button>
      </div>
    </aside>
  );
};
