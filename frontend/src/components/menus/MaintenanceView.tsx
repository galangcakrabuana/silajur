import React, { useState } from 'react';
import {
  Search,
  Plus,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { MaintenanceTask, EventStatus, Priority } from '../../types';

interface MaintenanceViewProps {
  tasks: MaintenanceTask[];
  onOpenNewTaskModal: () => void;
  onUpdateTaskStatus: (taskId: string, newStatus: EventStatus) => void;
  onDeleteTask?: (taskId: string) => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  tasks,
  onOpenNewTaskModal,
  onUpdateTaskStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [activeMenuTaskId, setActiveMenuTaskId] = useState<string | null>(null);

  const filteredTasks = tasks.filter((t) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.issue.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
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
      case 'Scheduled': return 'bg-amber-50 text-amber-700 border border-amber-200';
      case 'Awaiting Review': return 'bg-purple-50 text-purple-700 border border-purple-200';
      case 'Resolved': return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      default: return 'bg-slate-50 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div id="maintenance-queue-view" className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Maintenance Queue</h1>
          <p className="text-sm text-[#64748b] mt-0.5">Real-time task dispatch, lifecycle management, and field assignment tracking.</p>
        </div>
        <button
          id="new-task-btn"
          onClick={onOpenNewTaskModal}
          className="bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-medium px-4 py-2 rounded transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New task</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
        <div className="relative w-full md:max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, issue, location or team..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#CBD5E1] rounded text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm bg-white border border-[#CBD5E1] rounded px-3 py-2 text-slate-700 focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="In progress">In progress</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Awaiting Review">Awaiting review</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-sm bg-white border border-[#CBD5E1] rounded px-3 py-2 text-slate-700 focus:outline-none"
          >
            <option value="ALL">All categories</option>
            <option value="Drainage">Drainage</option>
            <option value="Pavement">Pavement</option>
            <option value="Safety">Safety</option>
            <option value="Signage">Signage</option>
            <option value="Lighting">Lighting</option>
          </select>
        </div>
      </div>

      {/* Task Table */}
      <div className="border border-[#E2E8F0] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748b] uppercase font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-4">Task ID</th>
                <th className="py-3 px-4">Issue</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Assigned team</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last update</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-600 text-[11px]">{task.id}</td>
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
                  <td className="py-3 px-4 text-right relative">
                    <div className="flex items-center justify-end gap-1">
                      {task.status !== 'Resolved' ? (
                        <button
                          onClick={() => onUpdateTaskStatus(task.id, 'Resolved')}
                          className="px-2 py-1 text-emerald-700 hover:bg-emerald-50 rounded text-[11px] font-medium transition-colors"
                        >
                          Resolve
                        </button>
                      ) : (
                        <button
                          onClick={() => onUpdateTaskStatus(task.id, 'In progress')}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 rounded text-[11px] font-medium transition-colors"
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        onClick={() => setActiveMenuTaskId(activeMenuTaskId === task.id ? null : task.id)}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>

                    {activeMenuTaskId === task.id && (
                      <div className="absolute right-4 mt-1 w-44 bg-white rounded border border-[#E2E8F0] shadow-lg py-1 z-30 text-left">
                        {(['In progress', 'Scheduled', 'Awaiting Review', 'Resolved'] as EventStatus[]).map((s) => (
                          <button
                            key={s}
                            onClick={() => { onUpdateTaskStatus(task.id, s); setActiveMenuTaskId(null); }}
                            className={`w-full px-3 py-1.5 text-xs text-left transition-colors ${
                              s === 'Resolved'
                                ? 'text-emerald-700 hover:bg-emerald-50'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            Set: {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {filteredTasks.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                    No tasks match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748b]">
          <span>Showing {filteredTasks.length} of {tasks.length} tasks</span>
          <div className="flex items-center gap-2">
            <button className="p-1 rounded border border-[#E2E8F0] text-slate-400 hover:bg-white disabled:opacity-40" disabled>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-medium text-slate-700">Page 1 of 1</span>
            <button className="p-1 rounded border border-[#E2E8F0] text-slate-400 hover:bg-white disabled:opacity-40" disabled>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
