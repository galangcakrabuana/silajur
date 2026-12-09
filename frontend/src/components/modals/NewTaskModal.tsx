import React, { useState } from 'react';
import { X, Plus, Camera, Upload } from 'lucide-react';
import { MaintenanceTask, Priority, EventStatus } from '../../types';

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (task: MaintenanceTask) => void;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;

  const [issue, setIssue] = useState('');
  const [location, setLocation] = useState('Jl. Raya Darmo');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [assignedTeam, setAssignedTeam] = useState('Surabaya Road Task Force');
  const [category, setCategory] = useState('Pavement');
  const [status, setStatus] = useState<EventStatus>('Scheduled');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue.trim()) return;

    const newTask: MaintenanceTask = {
      id: `TASK-${Math.floor(1000 + Math.random() * 9000)}`,
      issue: issue.trim(),
      priority,
      assignedTeam,
      status,
      lastUpdate: 'Just now',
      category,
      location: location.trim() || 'Surabaya Sector',
    };

    onSubmit(newTask);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Add Road Repair (Surabaya)</h3>
              <p className="text-xs text-slate-500">Create dispatch assignment directly to the operational queue</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Issue Description *</label>
            <input
              type="text"
              required
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              placeholder="e.g. Street Light Failure at Basuki Rahmat"
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Location in Surabaya *</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Jl. Raya Darmo No. 45"
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Optional Photo Attachment */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Location Photo Attachment (Optional)</label>
            <div className="flex items-center gap-2">
              <label className="flex-1 border border-slate-300 border-dashed rounded p-2 text-center cursor-pointer hover:bg-slate-50 transition-colors">
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                <span className="flex items-center justify-center gap-1.5 text-slate-600 text-[11px] font-medium">
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  <span>{photoUrl ? 'Photo Selected' : 'Upload Field Photo'}</span>
                </span>
              </label>
              {photoUrl && (
                <img src={photoUrl} alt="Preview" className="w-9 h-9 rounded object-cover border border-slate-300" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="Drainage">Drainage</option>
                <option value="Pavement">Pavement</option>
                <option value="Safety">Safety</option>
                <option value="Signage">Signage</option>
                <option value="Lighting">Street Lighting</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Surabaya Crew / Team</label>
              <select
                value={assignedTeam}
                onChange={(e) => setAssignedTeam(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="Water Resources & Public Works Dept">Water Resources & Public Works Dept</option>
                <option value="Surabaya Road Task Force">Surabaya Road Task Force</option>
                <option value="Road Safety Team">Road Safety Team</option>
                <option value="Street Light Technicians">Street Light Technicians</option>
                <option value="Surabaya Transportation Agency">Surabaya Transportation Agency</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="In progress">In progress</option>
                <option value="Awaiting Review">Awaiting Review</option>
              </select>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0F172A] hover:bg-[#1e293b] text-white font-semibold rounded shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Task</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
