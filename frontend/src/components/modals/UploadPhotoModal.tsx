import React, { useState, useRef } from 'react';
import { X, Upload, Camera, Check, ShieldCheck, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

interface UploadPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}

type UploadCategory = 'pothole' | 'water' | 'cracking' | 'guardrail' | 'debris' | 'other';

const LOCATIONS = [
  'Jl. Raya Darmo (Depan Taman Bungkul)',
  'Jl. Tunjungan (Depan Siola)',
  'Jl. Ahmad Yani (Frontage Road Waru)',
  'Jl. Mayjen Sungkono (Underpass)',
  'Jl. Pemuda (Alun-alun Surabaya)',
  'Jl. Embong Malang',
  'Jl. Basuki Rahmat',
  'Surabaya-Gempol KM 14',
];

interface AiPreview {
  className: string;
  confidence: number;
  severity: string;
  device: string;
  latencyMs: number;
  count: number;
}

export const UploadPhotoModal: React.FC<UploadPhotoModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiPreview, setAiPreview] = useState<AiPreview | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [location, setLocation] = useState(LOCATIONS[0]);
  const [category, setCategory] = useState<UploadCategory>('pothole');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Hooks are declared above this early return so the hook order is stable
  // across open/closed renders.
  if (!isOpen) return null;

  const runPreviewInference = async (file: File) => {
    setIsAnalyzing(true);
    setAiPreview(null);
    setAiError(null);

    const formData = new FormData();
    formData.append('file', file, file.name);
    const token = localStorage.getItem('auth_token');

    try {
      const res = await fetch('/api/v1/ai/preview', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : { Accept: 'application/json' },
        body: formData,
      });
      if (!res.ok) throw new Error(`AI service HTTP ${res.status}`);
      const data = await res.json();

      if (Array.isArray(data.detections) && data.detections.length > 0) {
        const primary = data.detections[0];
        setAiPreview({
          className: primary.class_name,
          confidence: Math.round(primary.confidence * 100),
          severity: primary.severity || 'UNKNOWN',
          device: data.device || '—',
          latencyMs: data.latency_ms,
          count: data.detections_count,
        });

        const detected = String(primary.class_name).toLowerCase();
        if (detected.includes('water')) setCategory('water');
        else if (detected.includes('debris')) setCategory('debris');
        else if (detected.includes('crack')) setCategory('cracking');
        else if (detected.includes('guardrail') || detected.includes('rail')) setCategory('guardrail');
        else setCategory('pothole');
      }
    } catch (err: any) {
      setAiError('Analisis pratinjau AI tidak tersedia. Laporan tetap dapat dikirim dan akan menunggu verifikasi manual.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    runPreviewInference(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedFile) {
      setSubmitError('Pilih foto kondisi jalan terlebih dahulu.');
      return;
    }
    if (!description.trim()) {
      setSubmitError('Deskripsi kondisi jalan wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const storedUser = localStorage.getItem('auth_user');
      const reporterName = storedUser ? JSON.parse(storedUser)?.name : null;

      const formData = new FormData();
      formData.append('location', location);
      formData.append('category', category);
      formData.append('description', description.trim());
      if (reporterName) formData.append('reporter_name', reporterName);
      formData.append('image', selectedFile);

      const res = await fetch('/api/v1/reports', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan laporan.');
      }

      await onSuccess();
      setSelectedFile(null);
      setPreviewUrl(null);
      setAiPreview(null);
      setDescription('');
      onClose();
    } catch (err: any) {
      setSubmitError(err.message || 'Gagal menyimpan laporan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Unggah Foto Kondisi Jalan</h3>
              <p className="text-xs text-slate-500">Foto akan disimpan sebagai laporan dan dianalisis YOLO11</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">

          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* File Upload Box */}
          <div>
            <label className="block font-semibold text-slate-800 mb-1.5">Foto Kerusakan *</label>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-all ${
                previewUrl ? 'border-blue-500 bg-blue-50/20' : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) handleFileSelect(e.target.files[0]);
                }}
              />

              {previewUrl ? (
                <div className="relative flex flex-col items-center">
                  <div className="relative w-full max-h-56 rounded-md overflow-hidden border border-slate-200 bg-black mb-2">
                    <img src={previewUrl} alt="Preview" className="w-full h-48 object-cover" />
                    {isAnalyzing && (
                      <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex flex-col items-center justify-center text-white">
                        <Loader2 className="w-6 h-6 text-blue-400 animate-spin mb-2" />
                        <span className="font-semibold text-xs">Menjalankan pratinjau YOLO11...</span>
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-blue-700 font-medium hover:underline">
                    Klik untuk memilih foto lain
                  </span>
                </div>
              ) : (
                <div className="py-4 flex flex-col items-center text-slate-500">
                  <Upload className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="font-semibold text-slate-800 text-xs mb-1">
                    Tarik foto ke sini atau <span className="text-blue-600">pilih dari komputer</span>
                  </span>
                  <span className="text-[11px] text-slate-400">JPG, PNG, WEBP (maks. 10MB)</span>
                </div>
              )}
            </div>
          </div>

          {/* AI preview (real result only) */}
          {isAnalyzing ? (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
              <span>Menjalankan pratinjau inferensi...</span>
            </div>
          ) : aiPreview ? (
            <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 space-y-1.5">
              <div className="font-bold text-blue-900 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Pratinjau Deteksi YOLO11</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Objek utama:</span>
                <span className="font-bold uppercase text-slate-900">{aiPreview.className}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Confidence:</span>
                <span className="font-mono text-emerald-700 font-semibold">{aiPreview.confidence}%</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Severity:</span>
                <span className="font-mono text-slate-900">{aiPreview.severity}</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                {aiPreview.count} objek · {aiPreview.latencyMs} ms · {aiPreview.device}
              </div>
            </div>
          ) : aiError ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-700 flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          ) : null}

          {/* Form details */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Lokasi di Surabaya *</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 mt-1">
                Tidak ada koordinat GPS pada unggahan ini, sehingga titik tidak ditampilkan di peta.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">Kategori Kerusakan</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as UploadCategory)}
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              >
                <option value="pothole">Lubang Jalan (Pothole)</option>
                <option value="water">Genangan Air / Drainase</option>
                <option value="cracking">Aspal Retak / Amblas</option>
                <option value="guardrail">Pembatas / Rambu Rusak</option>
                <option value="debris">Reruntuhan / Debris</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">Deskripsi Kondisi *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                required
                placeholder="Jelaskan kondisi fisik kerusakan..."
                className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!previewUrl || isSubmitting}
              className="px-5 py-2 bg-[#0F172A] hover:bg-[#1e293b] text-white font-semibold rounded shadow-xs flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Laporan'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
