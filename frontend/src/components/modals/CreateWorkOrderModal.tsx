import React, { useState } from 'react';
import { X, Wrench, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { RoadEvent, MaintenanceTask } from '../../types';

interface CreateWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: RoadEvent | null;
  onSubmit: (newTask: MaintenanceTask) => void;
}

export const CreateWorkOrderModal: React.FC<CreateWorkOrderModalProps> = ({
  isOpen,
  onClose,
  event,
  onSubmit,
}) => {
  if (!isOpen || !event) return null;

  const [assignedTeam, setAssignedTeam] = useState(event.assignedTeam || 'Drainage Division');
  const [priority, setPriority] = useState(event.priority);
  const [notes, setNotes] = useState(event.recommendedAction);
  const [eta, setEta] = useState('Within 2 Hours');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask: MaintenanceTask = {
      id: `TASK-${Math.floor(1000 + Math.random() * 9000)}`,
      issue: event.title,
      priority: priority,
      assignedTeam: assignedTeam,
      status: 'In progress',
      lastUpdate: 'Just now',
      category: event.category === 'water' ? 'Drainage' : event.category === 'pothole' ? 'Pavement' : 'Safety',
      location: `${event.location}, ${event.city}`,
    };
    onSubmit(newTask);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Create Work Order</h3>
              <p className="text-xs text-slate-500">Dispatch municipal crew based on AI incident telemetry</p>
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Incident Summary Pill */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-800">{event.title}</span>
              <span className="font-mono text-slate-500 text-[11px]">{event.id}</span>
            </div>
            <div className="text-slate-600">{event.location}, {event.city}</div>
            <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>AI Verified ({event.confidence}% confidence)</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Assigned Division</label>
            <select
              value={assignedTeam}
              onChange={(e) => setAssignedTeam(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            >
              <option value="Drainage Division">Drainage & Stormwater Division</option>
              <option value="Pavement Team">Pavement Operations Team</option>
              <option value="Safety Ops">Highway Safety & Clear Crew</option>
              <option value="Electrical Crew">Signal & Electrical Crew</option>
              <option value="Structural Team">Bridge & Structural Safety</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="HIGH">HIGH (Urgent Response)</option>
                <option value="MEDIUM">MEDIUM (Standard Queue)</option>
                <option value="LOW">LOW (Routine Patrol)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Response SLA</label>
              <select
                value={eta}
                onChange={(e) => setEta(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="Within 1 Hour">Within 1 Hour (Emergency)</option>
                <option value="Within 2 Hours">Within 2 Hours (Urgent)</option>
                <option value="Within 4 Hours">Within 4 Hours (Standard)</option>
                <option value="Next Shift">Next Maintenance Shift</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Field Instructions & Blueprint</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            />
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
              <Wrench className="w-3.5 h-3.5" />
              <span>Dispatch Work Order</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
