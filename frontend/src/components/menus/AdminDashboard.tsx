import React, { useEffect, useState } from 'react';
import {
  Users,
  Cpu,
  Activity,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { AuthUser } from '../../types';

interface AdminUser {
  id: number;
  username: string;
  name: string;
  email: string | null;
  is_active: boolean;
  roles: { name: string; label: string }[];
}

interface AdminSummary {
  total_users: number;
  active_users: number;
  total_reports: number;
  total_work_orders: number;
  database_driver: string;
  ai_service: {
    status: string;
    url: string;
    device?: string;
    models?: Record<string, { task?: string; classes?: Record<string, string> }>;
    error?: string;
  };
}

interface HealthData {
  database: { status: string; driver: string; error?: string };
  ai_service: AdminSummary['ai_service'];
}

interface AdminDashboardProps {
  currentUser: AuthUser | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const headers = {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [summaryRes, usersRes, healthRes] = await Promise.all([
          fetch('/api/v1/dashboard/admin', { headers }),
          fetch('/api/v1/admin/users', { headers }),
          fetch('/api/v1/admin/health', { headers }),
        ]);

        const summaryJson = await summaryRes.json().catch(() => ({}));
        const usersJson = await usersRes.json().catch(() => ({}));
        const healthJson = await healthRes.json().catch(() => ({}));

        if (!summaryRes.ok || !summaryJson.success) {
          throw new Error(summaryJson.message || `HTTP ${summaryRes.status}`);
        }

        setSummary(summaryJson.summary as AdminSummary);
        if (usersRes.ok && Array.isArray(usersJson.data)) {
          setUsers(usersJson.data as AdminUser[]);
        }
        if (healthRes.ok && healthJson.success) {
          setHealth(healthJson.data as HealthData);
        }
      } catch (err: any) {
        setError(err.message || 'Gagal memuat data administrator.');
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  const aiStatus = health?.ai_service.status || summary?.ai_service.status || 'offline';
  const dbStatus = health?.database.status || 'unknown';
  const dbDriver = health?.database.driver || summary?.database_driver || '—';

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

      {isLoading ? (
        <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Memuat data sistem...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Pengguna Aktif</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {summary?.active_users ?? 0}
                <span className="text-sm text-slate-400 font-normal"> / {summary?.total_users ?? 0}</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Total Laporan Warga</div>
              <div className="text-2xl font-bold text-purple-600 mt-1">{summary?.total_reports ?? 0}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Total Work Order</div>
              <div className="text-2xl font-bold text-blue-600 mt-1">{summary?.total_work_orders ?? 0}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">Layanan AI</div>
              <div className={`text-2xl font-bold mt-1 ${aiStatus === 'online' ? 'text-emerald-600' : 'text-red-600'}`}>
                {aiStatus === 'online' ? 'Online' : 'Offline'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                {health?.ai_service.device || summary?.ai_service.device || '—'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* User Provisioning Table */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-700" />
                  <span>Daftar Akun Pengguna Terdaftar</span>
                </h2>
                <span className="text-xs text-slate-500">{users.length} akun</span>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Pengguna</th>
                      <th className="py-2.5 px-4">Role Akses</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{u.name}</div>
                          <div className="text-[11px] font-mono text-slate-400">@{u.username}</div>
                          {u.email && <div className="text-[10px] text-slate-400">{u.email}</div>}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {u.roles.map((role) => (
                              <span key={role.name} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-medium border border-slate-200">
                                {role.label}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${u.is_active ? 'text-emerald-700' : 'text-red-700'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {u.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Service Status */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-700" />
                <span>Kesehatan Layanan</span>
              </h2>

              <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-800">Laravel API</div>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Online
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-1">Port 8000 · Sanctum</div>
                </div>

                <div className="border-b border-slate-100 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-800">Database</div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      dbStatus === 'online'
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-red-700 bg-red-50 border-red-200'
                    }`}>
                      {dbStatus}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-1">{dbDriver}</div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-slate-500" />
                      AI Inference (YOLO11)
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      aiStatus === 'online'
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-red-700 bg-red-50 border-red-200'
                    }`}>
                      {aiStatus}
                    </span>
                  </div>
                  {aiStatus === 'online' ? (
                    <div className="text-[10px] text-slate-500 mt-1 space-y-0.5">
                      <div>Device: <span className="font-mono">{health?.ai_service.device || summary?.ai_service.device || '—'}</span></div>
                      <div className="flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Model hazard + severity termuat</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-red-600 mt-1 break-words">
                      {health?.ai_service.error || 'Tidak dapat menjangkau layanan AI.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
