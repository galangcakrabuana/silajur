import React from 'react';
import { 
  Users, 
  Shield, 
  Cpu, 
  Activity, 
  Terminal, 
  Key, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';
import { AuthUser } from '../../types';

interface AdminDashboardProps {
  currentUser: AuthUser | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const usersList = [
    { id: 1, username: 'admin', name: 'System Administrator', role: 'Administrator', status: 'Active' },
    { id: 2, username: 'supervisor', name: 'Bambang Supriyadi', role: 'Infrastructure Supervisor', status: 'Active' },
    { id: 3, username: 'field', name: 'Rahmat Hidayat', role: 'Field Officer', status: 'Active' },
    { id: 4, username: 'maintenance', name: 'Tim Reaksi Cepat PU', role: 'Maintenance Officer', status: 'Active' },
    { id: 5, username: 'analyst', name: 'Dewi Lestari', role: 'Analyst', status: 'Active' },
  ];

  const systemServices = [
    { name: 'Laravel API Backend', port: '8000', status: 'Healthy', version: 'v12.72.0' },
    { name: 'Sanctum Token Auth', port: 'Internal', status: 'Active', version: 'RBAC V1' },
    { name: 'PostgreSQL Database', port: '5432 / SQLite', status: 'Connected', version: 'Active' },
    { name: 'YOLO Inference Worker', port: 'Internal Queue', status: 'Standby', version: 'Ready' },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-rose-600 mb-1">
          Konsol Administrator Sistem (PRD Bab 3.1)
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Manajemen Akses & Konfigurasi Sistem
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Login sebagai: <span className="font-semibold text-slate-800">{currentUser?.name || 'Administrator'}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: User Provisioning Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-700" />
              <span>Daftar Akun Pengguna Terdaftar</span>
            </h2>
            <span className="text-xs text-slate-500">{usersList.length} akun terkonfigurasi</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Pengguna</th>
                  <th className="py-2.5 px-4">Role Akses</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">@{u.username}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-medium border border-slate-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 text-[11px] font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                        Edit Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Service Status */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-slate-700" />
            <span>Kesehatan Service & Backend</span>
          </h2>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3">
            {systemServices.map((srv, idx) => (
              <div key={idx} className="flex items-center justify-between border-b border-slate-100 last:border-0 pb-2.5 last:pb-0">
                <div>
                  <div className="text-xs font-semibold text-slate-800">{srv.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">Port: {srv.port}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {srv.status}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-0.5">{srv.version}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
