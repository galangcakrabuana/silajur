import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer
      id="app-footer"
      className="border-t border-[#E2E8F0] px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center text-xs text-[#64748b] mt-auto shrink-0 gap-2 bg-white"
    >
      <p className="text-center sm:text-left">
        AI mendukung keputusan. Verifikasi manusia tetap menjadi penentu akhir.
      </p>
      <div className="flex items-center gap-5">
        <a
          href="#legal"
          onClick={(e) => { e.preventDefault(); alert('Semua rekomendasi algoritmik wajib diverifikasi operator sebelum work order diterbitkan.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Legal
        </a>
        <a
          href="#privacy"
          onClick={(e) => { e.preventDefault(); alert('Sistem hanya menyimpan laporan, foto bukti, dan hasil deteksi AI yang diunggah pengguna. Tidak ada klaim anonymization otomatis.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Privasi
        </a>
        <a
          href="#terms"
          onClick={(e) => { e.preventDefault(); alert('Target SLA ditetapkan oleh dinas terkait dan tidak dihitung otomatis oleh aplikasi ini.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Ketentuan
        </a>
      </div>
    </footer>
  );
};
