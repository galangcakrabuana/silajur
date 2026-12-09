import React from 'react';
import { ArrowRight, Layers, ShieldCheck } from 'lucide-react';
import { MenuView } from '../../types';
import { ASSETS } from '../../data/mockData';

interface LandingViewProps {
  onEnterCommandCenter: () => void;
  onSelectView: (view: MenuView) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onEnterCommandCenter,
  onSelectView,
}) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // 5 Tahapan Utama berdasarkan PRD Bab 1.3 & Bab 23.5
  const steps = [
    { n: '01', title: 'Observasi (Observe)', body: 'Pengumpulan data kondisi jalan dari laporan inspeksi lapangan, pengaduan warga, dan rekaman visual jaringan jalan.' },
    { n: '02', title: 'Pahami (Understand)', body: 'Kontekstualisasi anomali jalan melalui deteksi cerdas computer vision dan pemeriksaan bukti pendukung.' },
    { n: '03', title: 'Prioritaskan (Prioritize)', body: 'Penetapan rekomendasi prioritas perbaikan secara terukur berdasarkan tingkat keparahan, persistensi, dan paparan lalu lintas.' },
    { n: '04', title: 'Tindakan (Act)', body: 'Penerbitan Surat Perintah Kerja (Work Order) dan penugasan regu pemeliharaan lapangan secara transparan.' },
    { n: '05', title: 'Verifikasi (Verify)', body: 'Konfirmasi hasil perbaikan fisik pasca-pengerjaan oleh pengawas sebelum penutupan status tiket.' },
  ];

  const capabilities = [
    { label: 'Triage Kerusakan Jalan Otomatis', body: 'Identifikasi potensi lubang aspal, genangan air berulang, dan deformasi pembatas jalan secara sistematis.' },
    { label: 'Penilaian Prioritas Transparan', body: 'Setiap indikasi bahaya dinilai berdasarkan faktor riil: tingkat keparahan, riwayat lokasi berulang, dan kepadatan lalu lintas.' },
    { label: 'Manajemen Surat Perintah Kerja', body: 'Pendelegasian tugas pemeliharaan langsung ke tim reaksi cepat PU lengkap dengan koordinat titik dan pelacakan SLA.' },
  ];

  return (
    <div id="landing-page-view" className="w-full flex flex-col min-h-screen bg-white font-['Inter',sans-serif]">

      {/* Top Nav */}
      <header className="bg-white border-b border-[#e2e8f0] px-6 lg:px-12 h-14 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-[#131b2e]" />
          <span className="font-bold text-[#111c2d] text-base tracking-tight">SiLajur Surabaya</span>
        </div>
        <div className="flex items-center gap-5">
          <button
            onClick={() => onSelectView('portal-select')}
            className="text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1e293b] px-4 py-1.5 rounded transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <span>Pilih Portal Akses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="w-full max-w-5xl mx-auto px-6 pt-20 pb-16">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#505f76] bg-[#F1F5F9] px-3 py-1 rounded-full mb-8 border border-[#E2E8F0]">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          Infrastruktur Jalan Cerdas Kota Surabaya
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0F172A] tracking-tight leading-tight mb-6 max-w-3xl">
          Jalan yang lebih aman berawal dari informasi yang andal.
        </h1>

        <p className="text-lg text-[#505f76] max-w-xl mb-10 leading-relaxed">
          SiLajur membantu dinas dan pemangku kebijakan mengidentifikasi, memvalidasi, memprioritaskan, dan memantau kondisi infrastruktur jalan Kota Surabaya secara terpadu.
        </p>

        <div className="flex flex-col sm:flex-row items-start gap-3">
          <button
            id="hero-explore-btn"
            onClick={() => onSelectView('portal-select')}
            className="bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-semibold px-5 py-2.5 rounded transition-colors flex items-center gap-2 group shadow-2xs"
          >
            <span>Masuk ke Layanan Jalan Surabaya</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            id="hero-see-works-btn"
            onClick={() => scrollToSection('how-it-works-section')}
            className="text-sm font-medium text-[#0F172A] hover:text-blue-700 px-5 py-2.5 rounded border border-[#CBD5E1] hover:border-blue-300 transition-colors bg-white shadow-2xs"
          >
            Lihat Alur Kerja
          </button>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="w-full max-w-5xl mx-auto px-6 pb-20">
        <div className="rounded-lg border border-[#CBD5E1] shadow-md overflow-hidden">
          <div className="h-10 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center px-4 gap-2">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
            </div>
            <div className="flex-1 flex justify-center">
              <div className="text-[11px] font-mono text-slate-400 bg-white px-3 py-0.5 rounded border border-slate-200">
                road-intelligence.surabaya.go.id/portal
              </div>
            </div>
            <div className="flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="w-3 h-3" />
              <span className="text-[10px] font-medium">Terverifikasi</span>
            </div>
          </div>
          <div
            onClick={onEnterCommandCenter}
            className="relative cursor-pointer group bg-cover bg-center min-h-[360px] sm:min-h-[480px]"
            style={{ backgroundImage: `url(${ASSETS.heroDashboard})` }}
          >
            <div className="absolute inset-0 bg-slate-900/5 group-hover:bg-slate-900/0 transition-all flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 bg-[#0F172A]/90 text-white text-sm font-semibold px-4 py-2 rounded transition-all shadow-lg flex items-center gap-2 translate-y-1 group-hover:translate-y-0">
                <span>Buka Portal Operasional</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="w-full border-t border-[#E2E8F0] py-16 bg-[#F8FAFC]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="mb-10">
            <h2 className="text-sm font-semibold text-[#64748b] uppercase tracking-wider mb-2">Kemampuan Sistem</h2>
            <p className="text-2xl font-bold text-[#0F172A]">Dirancang untuk efektivitas operasional nyata.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {capabilities.map((c) => (
              <div key={c.label}>
                <div className="text-sm font-bold text-[#0F172A] mb-2">{c.label}</div>
                <p className="text-sm text-[#505f76] leading-relaxed">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works-section" className="w-full border-t border-[#E2E8F0] py-16 bg-white">
        <div className="max-w-5xl mx-auto px-6">
          <div className="mb-10">
            <h2 className="text-sm font-semibold text-[#64748b] uppercase tracking-wider mb-2">Alur Kerja (Core Workflow)</h2>
            <p className="text-2xl font-bold text-[#0F172A]">Dari deteksi data hingga verifikasi tuntas.</p>
            <p className="text-sm text-[#505f76] mt-2">Siklus pengawasan terstruktur dari pengumpulan bukti hingga validasi perbaikan fisik.</p>
          </div>

          <div className="space-y-0 border border-[#E2E8F0] rounded overflow-hidden divide-y divide-[#E2E8F0]">
            {steps.map((step) => (
              <div key={step.n} className="flex items-start gap-6 px-6 py-5 bg-white hover:bg-[#F8FAFC] transition-colors">
                <span className="text-[11px] font-mono font-bold text-[#94a3b8] shrink-0 pt-0.5">{step.n}</span>
                <div>
                  <div className="text-sm font-bold text-[#0F172A] mb-1">{step.title}</div>
                  <p className="text-sm text-[#505f76] leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <button
              onClick={onEnterCommandCenter}
              className="bg-[#0F172A] text-white text-sm font-semibold px-5 py-2.5 rounded hover:bg-[#1e293b] transition-colors inline-flex items-center gap-2 shadow-2xs"
            >
              <span>Akses Portal Layanan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
