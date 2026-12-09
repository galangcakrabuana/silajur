import React, { useState } from 'react';
import { 
  ClipboardList, 
  Upload, 
  MapPin, 
  Camera, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  FileText 
} from 'lucide-react';
import { RoadEvent, AuthUser } from '../../types';

interface FieldDashboardProps {
  events: RoadEvent[];
  currentUser: AuthUser | null;
  onNewObservation: (event: Partial<RoadEvent>) => void;
}

export const FieldDashboard: React.FC<FieldDashboardProps> = ({
  events,
  currentUser,
  onNewObservation,
}) => {
  const [selectedLocation, setSelectedLocation] = useState('Jl. Raya Darmo');
  const [category, setCategory] = useState<'pothole' | 'water' | 'debris' | 'guardrail'>('pothole');
  const [severity, setSeverity] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [description, setDescription] = useState('');
  const [photoSelected, setPhotoSelected] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Field tasks: filtered from unverified or high priority incidents
  const pendingInspections = events.filter((e) => e.status !== 'Resolved');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitSuccess(true);
      onNewObservation({
        title: `Laporan Lapangan: ${category.toUpperCase()} di ${selectedLocation}`,
        location: selectedLocation,
        category,
        priority: severity,
        description,
        status: 'Awaiting Review',
      });
      setDescription('');
      setPhotoSelected(null);
      setTimeout(() => setSubmitSuccess(false), 4000);
    }, 600);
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
            Petugas: <span className="font-semibold text-slate-800">{currentUser?.name || 'Rahmat Hidayat'}</span> | Wilayah: Surabaya Pusat & Selatan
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
            )))}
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
                <span>Observasi berhasil dicatat dan masuk ke antrean verifikasi supervisor.</span>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori Kerusakan</label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-900 bg-white"
                  >
                    <option value="pothole">Lubang Jalan (Pothole)</option>
                    <option value="water">Genangan Air</option>
                    <option value="debris">Reruntuhan / Debris</option>
                    <option value="guardrail">Pembatas Rusak</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tingkat Urgensi</label>
                  <select
                    value={severity}
                    onChange={(e: any) => setSeverity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-900 bg-white"
                  >
                    <option value="HIGH">Tinggi (High Hazard)</option>
                    <option value="MEDIUM">Sedang (Medium)</option>
                    <option value="LOW">Rendah (Low)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lampiran Foto Bukti</label>
                <div 
                  onClick={() => setPhotoSelected('foto_kerusakan_lapangan.jpg')}
                  className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:border-slate-300 bg-slate-50 transition-colors"
                >
                  <Camera className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                  <span className="text-[11px] text-slate-600">
                    {photoSelected ? photoSelected : 'Klik untuk memilih berkas foto inspeksi'}
                  </span>
                </div>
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
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded text-xs transition-colors flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Mengunggah Data...' : 'Kirim Laporan Observasi'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
