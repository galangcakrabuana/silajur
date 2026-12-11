import React, { useState } from 'react';
import {
  Wrench,
  MapPin,
  CheckCircle2,
  Clock,
  AlertCircle,
  Check,
  Loader2,
} from 'lucide-react';
import { MaintenanceTask, EventStatus, AuthUser } from '../../types';

interface MaintenanceDashboardProps {
  tasks: MaintenanceTask[];
  currentUser: AuthUser | null;
  onUpdateStatus: (taskId: string, status: EventStatus) => void | Promise<void>;
}

export const MaintenanceDashboard: React.FC<MaintenanceDashboardProps> = ({
  tasks,
  currentUser,
  onUpdateStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'ALL' | 'IN_PROGRESS' | 'RESOLVED'>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleUpdate = async (task: MaintenanceTask, status: EventStatus) => {
    setUpdatingId(task.id);
    try {
      await onUpdateStatus(task.id, status);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (activeTab === 'IN_PROGRESS') return t.status === 'In progress';
    if (activeTab === 'RESOLVED') return t.status === 'Resolved';
    return true;
  });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-600 mb-1">
            Modul Tim Pemeliharaan Jalan (Maintenance)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Surat Perintah Kerja (Work Orders)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unit: <span className="font-semibold text-slate-800">{currentUser?.name || 'Tim Pemeliharaan'}</span> | Kota Surabaya
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              activeTab === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({tasks.length})
          </button>
          <button
            onClick={() => setActiveTab('IN_PROGRESS')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              activeTab === 'IN_PROGRESS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dikerjakan ({tasks.filter((t) => t.status === 'In progress').length})
          </button>
          <button
            onClick={() => setActiveTab('RESOLVED')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              activeTab === 'RESOLVED' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Selesai ({tasks.filter((t) => t.status === 'Resolved').length})
          </button>
        </div>
      </div>

      {/* Task Grid */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
              <Wrench className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Belum Ada Surat Perintah Kerja (Work Order)</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Daftar penugasan perbaikan jalan kosong. Surat perintah kerja akan otomatis terbit setelah supervisor menyetujui pengaduan kerusakan dari warga.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isUpdating = updatingId === task.id;
            return (
              <div
                key={task.id}
                className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {task.workOrderCode || task.id}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        task.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-700'
                      }`}>
                        Prioritas {task.priority}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        task.status === 'Resolved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : task.status === 'Verification Pending'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : task.status === 'Rejected'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {task.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{task.issue}</h3>

                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{task.location}</span>
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>Regu: {task.assignedTeam}</span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isUpdating ? (
                      <span className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Memproses...
                      </span>
                    ) : (
                      <>
                        {task.status === 'Pending' && (
                          <button
                            onClick={() => handleUpdate(task, 'In progress')}
                            className="text-xs px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors"
                          >
                            Mulai Pengerjaan Lapangan
                          </button>
                        )}

                        {task.status === 'In progress' && (
                          <button
                            onClick={() => handleUpdate(task, 'Verification Pending')}
                            className="text-xs px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-medium transition-colors flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Ajukan Verifikasi Selesai</span>
                          </button>
                        )}

                        {task.status === 'Verification Pending' && (
                          <div className="text-xs text-purple-700 flex items-center gap-1.5 font-medium bg-purple-50 px-3 py-1.5 rounded border border-purple-200">
                            <Clock className="w-4 h-4 text-purple-600" />
                            <span>Menunggu Inspeksi Supervisor</span>
                          </div>
                        )}

                        {task.status === 'Resolved' && (
                          <div className="text-xs text-emerald-700 flex items-center gap-1.5 font-medium bg-emerald-50 px-3 py-1.5 rounded border border-emerald-200">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Perbaikan Selesai Ditangani</span>
                          </div>
                        )}

                        {task.status === 'Rejected' && (
                          <div className="text-xs text-red-700 flex items-center gap-1.5 font-medium bg-red-50 px-3 py-1.5 rounded border border-red-200">
                            <AlertCircle className="w-4 h-4 text-red-600" />
                            <span>Ditolak — hubungi supervisor</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
