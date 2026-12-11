import React, { useEffect, useState } from 'react';
import { X, Wrench, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { RoadEvent, Priority } from '../../types';

interface CreateWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: RoadEvent | null;
  onSubmit: () => void | Promise<void>;
}

const TEAMS = [
  'Tim Reaksi Cepat PU',
  'Tim Pemeliharaan Jalan',
  'Tim Drainase & Sumber Daya Air',
  'Tim Keselamatan Jalan',
];

export const CreateWorkOrderModal: React.FC<CreateWorkOrderModalProps> = ({
  isOpen,
  onClose,
  event,
  onSubmit,
}) => {
  const [assignedTeam, setAssignedTeam] = useState(TEAMS[0]);
  const [priority, setPriority] = useState<Priority>(event?.priority ?? 'MEDIUM');
  const [notes, setNotes] = useState(event?.recommendedAction ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset the form whenever a different incident opens the modal. Hooks must
  // run unconditionally, so this effect lives above the early return.
  useEffect(() => {
    if (isOpen && event) {
      setAssignedTeam(TEAMS[0]);
      setPriority(event.priority);
      setNotes(event.recommendedAction);
      setError(null);
    }
  }, [isOpen, event]);

  if (!isOpen || !event) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!event.reportId) {
      setError('Tiket ini tidak terhubung ke laporan database, sehingga work order tidak dapat dibuat.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('auth_token');

    try {
      const res = await fetch('/api/v1/maintenance/work-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          citizen_report_id: event.reportId,
          assigned_team: assignedTeam,
          priority,
          notes,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menerbitkan work order.');
      }

      await onSubmit();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Gagal menerbitkan work order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasAi = event.confidence > 0;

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
              <h3 className="text-sm font-bold text-[#0F172A]">Terbitkan Work Order (SPK)</h3>
              <p className="text-xs text-slate-500">Delegasikan perbaikan ke regu pemeliharaan</p>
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
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Incident Summary Pill */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-800">{event.title}</span>
              <span className="font-mono text-slate-500 text-[11px]">{event.id}</span>
            </div>
            <div className="text-slate-600">{event.location}, {event.city}</div>
            <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{hasAi ? `AI Confidence ${event.confidence}%` : 'Belum ada analisis AI (verifikasi manual)'}</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Regu Penanggung Jawab</label>
            <select
              value={assignedTeam}
              onChange={(e) => setAssignedTeam(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            >
              {TEAMS.map((team) => (
                <option key={team} value={team}>{team}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tingkat Prioritas</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
            >
              <option value="HIGH">HIGH (Urgent Response)</option>
              <option value="MEDIUM">MEDIUM (Standard Queue)</option>
              <option value="LOW">LOW (Routine Patrol)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Instruksi Lapangan</label>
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
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-[#0F172A] hover:bg-[#1e293b] text-white font-semibold rounded shadow-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
              <span>{isSubmitting ? 'Mengirim...' : 'Terbitkan Work Order'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
