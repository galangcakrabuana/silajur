import React, { useState } from 'react';
import {
  ClipboardList,
  Upload,
  MapPin,
  Camera,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { RoadEvent, AuthUser } from '../../types';

interface FieldDashboardProps {
  events: RoadEvent[];
  currentUser: AuthUser | null;
  onSubmitted: () => void | Promise<void>;
}

type FieldCategory = 'pothole' | 'water' | 'cracking' | 'guardrail' | 'debris' | 'other';

export const FieldDashboard: React.FC<FieldDashboardProps> = ({
  events,
  currentUser,
  onSubmitted,
}) => {
  const [selectedLocation, setSelectedLocation] = useState('Jl. Raya Darmo');
  const [category, setCategory] = useState<FieldCategory>('pothole');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingInspections = events.filter((e) => e.status !== 'Resolved');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPhoto(e.target.files[0]);
      setPhotoPreview(URL.createObjectURL(e.target.files[0]));
      setError(null);
    }
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError('Catatan lapangan wajib diisi.');
      return;
    }
    if (!photo) {
      setError('Foto bukti lapangan wajib dilampirkan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('location', selectedLocation.trim());
      formData.append('category', category);
      formData.append('description', description.trim());
      if (currentUser?.name) formData.append('reporter_name', currentUser.name);
      formData.append('image', photo);

      const res = await fetch('/api/v1/reports', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal mengirim laporan observasi.');
      }

      setSubmitSuccess(true);
      setDescription('');
      clearPhoto();
      await onSubmitted();
      setTimeout(() => setSubmitSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || 'Gagal mengirim laporan observasi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-['Inter',sans-serif]">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Modul Petugas Lapangan (Field Officer)
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Inspeksi Jalan & Bukti Lapangan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Petugas: <span className="font-semibold text-slate-800">{currentUser?.name || 'Petugas Lapangan'}</span> | Kota Surabaya
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pending Inspections List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-slate-700" />
              <span>Daftar Titik Perlu Verifikasi Lapangan</span>
            </h2>
            <span className="text-xs text-slate-500">{pendingInspections.length} lokasi aktif</span>
          </div>

          <div className="space-y-3">
            {pendingInspections.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3 shadow-2xs">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Tidak Ada Tugas Inspeksi Tertunda</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Semua titik kerusakan jalan yang dilaporkan warga telah tertangani atau belum ada disposisi baru dari supervisor.
                </p>
              </div>
            ) : (
              pendingInspections.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500">{item.id}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                          item.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.priority}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.location}</span>
                      </div>
                      <p className="text-xs text-slate-500 pt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedLocation(item.location);
                        setDescription(`Verifikasi lapangan untuk ${item.id}: kondisi kerusakan terkonfirmasi.`);
                      }}
                      className="shrink-0 text-xs font-medium px-3 py-1.5 rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      Tangani
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Upload Observation Form */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>Kirim Hasil Observasi / Bukti Foto</span>
            </h2>

            {submitSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Observasi tersimpan dan masuk ke antrean verifikasi supervisor.</span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lokasi Titik Jalan</label>
                <input
                  type="text"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  placeholder="Contoh: Jl. Raya Darmo (Depan Taman Bungkul)"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kategori Kerusakan</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FieldCategory)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-900 bg-white"
                >
                  <option value="pothole">Lubang Jalan (Pothole)</option>
                  <option value="water">Genangan Air</option>
                  <option value="cracking">Aspal Retak / Amblas</option>
                  <option value="debris">Reruntuhan / Debris</option>
                  <option value="guardrail">Pembatas Rusak</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lampiran Foto Bukti *</label>
                <input
                  id="field-photo-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                {photoPreview ? (
                  <div className="relative border border-slate-300 rounded-lg overflow-hidden p-2 bg-slate-50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={photoPreview} alt="Preview" className="w-14 h-14 object-cover rounded border border-slate-200" />
                      <div>
                        <div className="font-semibold text-slate-800 text-xs">{photo?.name}</div>
                        <div className="text-[10px] text-emerald-600 font-medium">Foto siap diunggah</div>
                      </div>
                    </div>
                    <button type="button" onClick={clearPhoto} className="p-1 text-slate-400 hover:text-red-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="field-photo-input"
                    className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:border-slate-300 bg-slate-50 transition-colors block"
                  >
                    <Camera className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                    <span className="text-[11px] text-slate-600">Klik untuk memilih berkas foto inspeksi</span>
                  </label>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan Lapangan & Rekomendasi</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsikan dimensi lubang, kedalaman air, atau dampak terhadap laju kendaraan..."
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <span>Kirim Laporan Observasi</span>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
