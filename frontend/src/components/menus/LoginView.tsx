import React, { useState } from 'react';
import { Layers, ShieldCheck, Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import { AuthUser } from '../../types';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser, token: string) => void;
  onBackToLanding: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, onBackToLanding }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick Account Picker based on PRD Section 4.2
  const demoAccounts = [
    { username: 'supervisor', label: 'Supervisor', desc: 'Command Center & Verifikasi' },
    { username: 'field', label: 'Field Officer', desc: 'Inspeksi & Upload Bukti' },
    { username: 'maintenance', label: 'Maintenance', desc: 'Work Order & Perbaikan' },
    { username: 'admin', label: 'Admin', desc: 'Sistem & Konfigurasi' },
    { username: 'analyst', label: 'Analyst', desc: 'Analitik & Tren' },
  ];

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Username dan password wajib diisi.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.message || resData.errors?.username?.[0] || 'Gagal melakukan autentikasi.');
      }

      const { user, token } = resData.data;
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(user));
      onLoginSuccess(user, token);
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan koneksi ke server backend.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickAccount = (pickedUsername: string) => {
    setUsername(pickedUsername);
    setPassword('password');
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-['Inter',sans-serif]">
      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div 
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer mb-3"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-white shadow-sm">
            <Layers className="w-4 h-4 text-blue-400" />
          </div>
          <span className="font-bold text-[#0F172A] text-lg tracking-tight">SiLajur Surabaya</span>
        </div>
        <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">Masuk ke Portal Operasional</h2>
        <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
          Sistem Informasi Layanan Jalan & Infrastruktur Kota Surabaya
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-xl sm:px-10">
          {errorMessage && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Username
              </label>
              <div className="relative rounded-lg shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: supervisor"
                  required
                  className="block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative rounded-lg shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-900 transition-all shadow-sm disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-blue-400" />
                    <span>Autentikasi Akun</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Demo Switcher (PRD Section 4.2 Provisioning) */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
              Akun Default (Klik untuk mengisi):
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => handlePickAccount(acc.username)}
                  className={`text-left p-2 rounded-lg border text-xs transition-all ${
                    username === acc.username
                      ? 'border-blue-500 bg-blue-50/50 text-blue-900 font-medium'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="font-semibold">{acc.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">{acc.username}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-xs text-slate-500 hover:text-slate-900 font-medium transition-colors"
          >
            ← Kembali ke Public Landing Page
          </button>
        </div>
      </div>
    </div>
  );
};
