import React, { useState } from 'react';
import { 
  Send, 
  MapPin, 
  Camera, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ArrowLeft, 
  ShieldCheck,
  Navigation,
  Loader2
} from 'lucide-react';

interface PublicReportViewProps {
  onBackToLanding: () => void;
}

export const PublicReportView: React.FC<PublicReportViewProps> = ({ onBackToLanding }) => {
  const [activeTab, setActiveTab] = useState<'create' | 'track'>('create');
  
  // Create report form
  const [location, setLocation] = useState('');
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locatingError, setLocatingError] = useState<string | null>(null);

  const [category, setCategory] = useState('pothole');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  
  // Mandatory Photo State & File Input Ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedAiResult, setSubmittedAiResult] = useState<any | null>(null);

  // Ambil lokasi GPS riil dari perangkat pelapor
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocatingError('Browser Anda tidak mendukung deteksi lokasi GPS.');
      return;
    }

    setIsLocating(true);
    setLocatingError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setCoordinates({ lat: latitude, lng: longitude });

        try {
          // Reverse geocoding via OpenStreetMap Nominatim
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            const road = addr.road || addr.pedestrian || addr.highway || addr.suburb || '';
            const suburb = addr.village || addr.suburb || addr.city_district || '';
            const city = addr.city || addr.town || addr.county || '';
            
            const formatted = [road, suburb, city].filter(Boolean).join(', ');
            setLocation(formatted || data.display_name);
          } else if (data && data.display_name) {
            setLocation(data.display_name);
          } else {
            setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          }
        } catch {
          setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocatingError('Izin akses lokasi ditolak oleh browser. Silakan aktifkan izin lokasi di address bar browser, atau ketik lokasi secara manual.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocatingError('Sinyal GPS / lokasi tidak tersedia dari perangkat Anda. Silakan ketik lokasi secara manual.');
        } else if (err.code === err.TIMEOUT) {
          setLocatingError('Waktu pencarian sinyal GPS habis. Silakan klik ulang atau ketik manual.');
        } else {
          setLocatingError(`Gagal mengambil lokasi: ${err.message}`);
        }
      },
      { 
        enableHighAccuracy: true, 
        timeout: 15000, 
        maximumAge: 0 
      }
    );
  };

  // Track report
  const [trackingCodeInput, setTrackingCodeInput] = useState('');
  const [trackedReport, setTrackedReport] = useState<{
    code: string;
    location: string;
    status: string;
    timestamp: string;
    notes: string;
  } | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const loc = location.trim();
    const desc = description.trim();
    
    if (!loc || !desc) {
      alert('Mohon isi lokasi dan deskripsi kerusakan.');
      return;
    }

    if (!selectedPhotoFile) {
      alert('Foto bukti kondisi jalan WAJIB diunggah agar dapat diuji oleh sistem AI pendeteksi bahaya jalan.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('location', loc);
      if (coordinates?.lat) formData.append('latitude', String(coordinates.lat));
      if (coordinates?.lng) formData.append('longitude', String(coordinates.lng));
      formData.append('category', category);
      formData.append('description', desc);
      if (reporterName) formData.append('reporter_name', reporterName);
      formData.append('image', selectedPhotoFile);

      const res = await fetch('/api/v1/reports', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan laporan.');
      }

      setSubmittedCode(data.data.tracking_code);
      setSubmittedAiResult(data.data);
    } catch (err: any) {
      alert(`Error saat mengirim laporan: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    const q = trackingCodeInput.trim().toUpperCase();

    if (!q) return;

    try {
      const res = await fetch(`/api/v1/reports/${encodeURIComponent(q)}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || `Kode tiket ${q} tidak ditemukan di database.`);
      }

      const rep = data.data;
      setTrackedReport({
        code: rep.tracking_code,
        location: rep.location,
        status: rep.status,
        timestamp: rep.created_at,
        notes: rep.admin_notes || 'Menunggu verifikasi lapangan dari dinas terkait.',
      });
    } catch (err: any) {
      setTrackError(err.message);
      setTrackedReport(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-['Inter',sans-serif] flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToLanding}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
            title="Kembali ke Beranda"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">SiLajur - Pengaduan Jalan Warga</div>
            <div className="text-[11px] text-slate-500">Layanan Aspirasi & Laporan Kerusakan Jalan Kota Surabaya</div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeTab === 'create' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Buat Laporan Baru
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeTab === 'track' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cek Status Laporan
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-6">
        {activeTab === 'create' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6">
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">Formulir Laporan Kerusakan Jalan</h1>
              <p className="text-xs text-slate-500 mt-1">
                Laporan Anda akan dianalisis oleh sistem dan diverifikasi oleh pengawas dinas terkait sebelum ditindaklanjuti.
              </p>
            </div>

            {submittedCode ? (
              <div className="p-5 rounded-lg bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h3 className="text-sm font-bold text-emerald-900">Laporan Berhasil Terkirim & Dianalisis AI!</h3>
                <p className="text-xs text-emerald-700 max-w-md mx-auto">
                  Model YOLO11 telah mengekstrak bukti kerusakan dari foto Anda. Simpan kode pelacakan berikut:
                </p>
                <div className="font-mono text-base font-bold text-emerald-950 bg-white border border-emerald-300 py-2 px-4 rounded-lg inline-block shadow-2xs">
                  {submittedCode}
                </div>

                {submittedAiResult && (
                  <div className="max-w-md mx-auto bg-white p-3 rounded-lg border border-emerald-200 text-left text-xs space-y-1.5 mt-2">
                    <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider text-emerald-700">
                      Hasil Deteksi Otomatis AI (YOLO11 GPU):
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Objek Terdeteksi:</span>
                      <span className="font-bold text-slate-900 uppercase">{submittedAiResult.ai_predicted_class || submittedAiResult.category}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Tingkat Keparahan:</span>
                      <span className="font-semibold text-red-600 font-mono">{submittedAiResult.severity} ({submittedAiResult.severity_score}/100)</span>
                    </div>
                    {submittedAiResult.ai_confidence && (
                      <div className="flex justify-between text-slate-600">
                        <span>Akurasi Model:</span>
                        <span className="font-mono text-emerald-600 font-semibold">{Math.round(submittedAiResult.ai_confidence * 100)}%</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setTrackingCodeInput(submittedCode);
                      setActiveTab('track');
                      setSubmittedCode(null);
                      setSubmittedAiResult(null);
                    }}
                    className="text-xs text-emerald-800 font-semibold hover:underline"
                  >
                    Lacak Status Laporan Ini Sekarang →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-4 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">
                      Lokasi Titik Kerusakan Jalan <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={isLocating}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold border border-blue-200 transition-colors"
                    >
                      {isLocating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          <span>Mendeteksi GPS...</span>
                        </>
                      ) : (
                        <>
                          <Navigation className="w-3.5 h-3.5 text-blue-600" />
                          <span>Ambil Lokasi Saya Sekarang (GPS)</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Klik 'Ambil Lokasi Saya' atau ketik nama jalan (Contoh: Jl. Raya Darmo)"
                      required
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {locatingError && (
                    <div className="text-[10px] text-amber-600 mt-1">
                      {locatingError}
                    </div>
                  )}

                  {coordinates && (
                    <div className="text-[10px] text-emerald-700 font-mono mt-1 flex items-center justify-between bg-emerald-50 p-2 rounded border border-emerald-200">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Koordinat: {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}</span>
                      </div>
                      <a
                        href={`https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-0.5 text-[10px]"
                      >
                        Buka di Google Maps ↗
                      </a>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kategori Masalah</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white"
                    >
                      <option value="pothole">Lubang Jalan (Pothole)</option>
                      <option value="water">Genangan Air Parah</option>
                      <option value="cracking">Aspal Amblas / Retak</option>
                      <option value="guardrail">Pembatas / Rambu Rusak</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Pelapor (Opsional)</label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="Boleh dikosongkan (Anonim)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Foto Bukti Kondisi Jalan <span className="text-rose-500">* (Wajib untuk Analisis AI YOLO)</span>
                  </label>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    required
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setSelectedPhotoFile(file);
                        setPhotoPreviewUrl(URL.createObjectURL(file));
                      }
                    }}
                  />

                  {photoPreviewUrl ? (
                    <div className="relative border border-slate-300 rounded-lg overflow-hidden p-2 bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={photoPreviewUrl} alt="Preview" className="w-14 h-14 object-cover rounded border border-slate-200" />
                        <div>
                          <div className="font-semibold text-slate-800 text-xs">{selectedPhotoFile?.name}</div>
                          <div className="text-[10px] text-emerald-600 font-medium">Foto siap dianalisis oleh YOLO11 GPU</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs text-blue-600 hover:underline font-semibold px-2 py-1"
                      >
                        Ganti Foto
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg p-5 text-center cursor-pointer bg-slate-50/60 hover:bg-blue-50/20 transition-colors"
                    >
                      <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                      <span className="text-xs font-semibold text-slate-700 block">
                        Klik untuk memilih berkas foto kondisi jalan
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">
                        Format JPG, PNG (Model AI otomatis mendeteksi objek lubang, genangan, & keparahan)
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Deskripsi Masalah & Bahaya <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Contoh: Lubang cukup dalam di lajur kiri, membahayakan pengendara motor saat malam hari..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-2 shadow-2xs"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Menganalisis dengan Model AI YOLO & Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim Laporan Pengaduan & Uji AI</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* Track Report Tab */
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6">
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">Pelacakan Status Pengaduan</h1>
              <p className="text-xs text-slate-500 mt-1">
                Masukkan kode pelacakan tiket pengaduan yang Anda peroleh saat mengirim laporan.
              </p>
            </div>

            <form onSubmit={handleTrackReport} className="flex gap-2 text-xs">
              <input
                type="text"
                value={trackingCodeInput}
                onChange={(e) => setTrackingCodeInput(e.target.value)}
                placeholder="Contoh: SBY-2026-9812"
                required
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 uppercase font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Cek</span>
              </button>
            </form>

            {trackError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{trackError}</span>
              </div>
            )}

            {trackedReport && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Tiket Pengaduan</div>
                    <div className="font-mono text-sm font-bold text-slate-900">{trackedReport.code}</div>
                  </div>
                  <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full">
                    {trackedReport.status}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <div className="text-slate-400 text-[10px] uppercase font-bold">Lokasi</div>
                    <div className="text-slate-800 font-medium">{trackedReport.location}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] uppercase font-bold">Waktu Laporan Diterima</div>
                    <div className="text-slate-600">{trackedReport.timestamp}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] uppercase font-bold">Catatan Penanganan</div>
                    <div className="text-slate-700 leading-relaxed bg-white p-2.5 rounded border border-slate-200">
                      {trackedReport.notes}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
