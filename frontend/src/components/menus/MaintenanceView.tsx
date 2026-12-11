import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { MaintenanceTask, EventStatus, Priority } from '../../types';

interface MaintenanceViewProps {
  tasks: MaintenanceTask[];
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({ tasks }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const filteredTasks = tasks.filter((t) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.issue.toLowerCase().includes(q) ||
      (t.workOrderCode || t.id).toLowerCase().includes(q) ||
      t.assignedTeam.toLowerCase().includes(q) ||
      t.location.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesCategory = categoryFilter === 'ALL' || t.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const getPriorityStyle = (priority: Priority) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-50 text-red-700 border border-red-200';
      case 'MEDIUM': return 'bg-amber-50 text-amber-700 border border-amber-200';
      case 'LOW': return 'bg-blue-50 text-blue-700 border border-blue-200';
      default: return 'bg-slate-50 text-slate-600 border border-slate-200';
    }
  };

  const getStatusStyle = (status: EventStatus) => {
    switch (status) {
      case 'In progress': return 'bg-blue-50 text-blue-700 border border-blue-200';
      case 'Pending': return 'bg-amber-50 text-amber-700 border border-amber-200';
      case 'Verification Pending': return 'bg-purple-50 text-purple-700 border border-purple-200';
      case 'Rejected': return 'bg-red-50 text-red-700 border border-red-200';
      case 'Resolved': return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      default: return 'bg-slate-50 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div id="maintenance-queue-view" className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="border-b border-[#E2E8F0] pb-5">
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Maintenance Queue</h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          Daftar Surat Perintah Kerja (work order) yang tersimpan di database. Perubahan status dilakukan dari dashboard supervisor/maintenance.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
        <div className="relative w-full md:max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode WO, lokasi, atau tim..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#CBD5E1] rounded text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm bg-white border border-[#CBD5E1] rounded px-3 py-2 text-slate-700 focus:outline-none"
          >
            <option value="ALL">Semua status</option>
            <option value="Pending">Pending</option>
            <option value="In progress">In progress</option>
            <option value="Verification Pending">Verification Pending</option>
            <option value="Resolved">Resolved</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-sm bg-white border border-[#CBD5E1] rounded px-3 py-2 text-slate-700 focus:outline-none"
          >
            <option value="ALL">Semua kategori</option>
            <option value="pothole">Pothole</option>
            <option value="water">Genangan Air</option>
            <option value="cracking">Retak / Amblas</option>
            <option value="debris">Debris</option>
            <option value="guardrail">Pembatas</option>
            <option value="other">Lainnya</option>
          </select>
        </div>
      </div>

      {/* Task Table */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">Kode WO</th>
                <th className="py-3 px-4">Pekerjaan</th>
                <th className="py-3 px-4">Prioritas</th>
                <th className="py-3 px-4">Tim</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Dibuat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-600 text-[11px]">
                    {task.workOrderCode || task.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#0F172A]">{task.issue}</div>
                    <div className="text-[11px] text-slate-500 truncate max-w-xs">{task.location}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded font-mono ${getPriorityStyle(task.priority)}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{task.assignedTeam}</td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${getStatusStyle(task.status)}`}>
                      {task.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500 font-mono text-[10px]">{task.lastUpdate}</td>
                </tr>
              ))}

              {filteredTasks.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                    Tidak ada work order yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748b]">
          <span>Menampilkan {filteredTasks.length} dari {tasks.length} work order</span>
        </div>
      </div>
    </div>
  );
};
