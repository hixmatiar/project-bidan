import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { apiClient, session } from '../api/client';
import { authApi } from '../api/endpoints';
import { pesanErrorApi } from '../api/errors';
import type { ApiSuccess, LoginResponse } from '../api/types';
import {
  formatLiveTitleCaseName,
  formatTitleCaseName,
  normalizeEmail,
  sanitizePhoneInput,
  validateEmail,
  validatePhone
} from '../utils/validators';

interface LoginPageProps {
  onLoginSuccess: (role: 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN') => void;
  onBackToHome: () => void;
  initialRole?: 'superadmin' | 'admin' | 'bidan' | 'pasien';
}

type JenisPembayaran = 'MANDIRI' | 'BPJS' | 'ASURANSI';

const formatCountdown = (totalSeconds: number) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onBackToHome }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'request_otp' | 'verify_otp'>('login');

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [secret, setSecret] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register State (tanpa username untuk pasien; login pakai NIK)
  const [regForm, setRegForm] = useState({
    nama: '',
    nik: '',
    email: '',
    password: '',
    no_hp: '',
    jenis_kelamin: 'P',
    tgl_lahir: '',
    alamat: '',
    jenis_pembayaran: 'MANDIRI' as JenisPembayaran,
    no_bpjs: '',
    no_asuransi: '',
    nama_asuransi: ''
  });
  const [regEmailError, setRegEmailError] = useState<string>('');
  const [regPhoneError, setRegPhoneError] = useState<string>('');
  const [regTglLahirError, setRegTglLahirError] = useState<string>('');
  const todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  // Reset OTP State
  const [resetEmail, setResetEmail] = useState('');
  const [resetEmailError, setResetEmailError] = useState<string>('');
  const [unregisteredEmailCta, setUnregisteredEmailCta] = useState<boolean>(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [remainingResends, setRemainingResends] = useState<number | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [otpExpiresSeconds, setOtpExpiresSeconds] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0 && otpExpiresSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setOtpExpiresSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds, otpExpiresSeconds]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.post<ApiSuccess<LoginResponse>>('/auth/login', {
        username: identifier.trim(),
        password: secret,
      });

      if (response.data && response.data.success) {
        const resData = response.data.data as any;
        const { token, peran } = resData;
        const displayName = resData.nama || identifier.trim();
        session.simpanToken(token);

        let roleType: 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN' = 'ADMIN_LOKAL';
        if (peran === 'SUPERADMIN') roleType = 'SUPERADMIN';
        else if (peran === 'DOKTER') roleType = 'DOKTER';
        else if (peran === 'PASIEN') roleType = 'PASIEN';
        else roleType = 'ADMIN_LOKAL';

        localStorage.setItem('bidan_user_role', roleType);
        localStorage.setItem('bidan_user_identifier', identifier.trim());
        localStorage.setItem('bidan_user_nama', displayName);
        localStorage.setItem('bidan_pasien_nama', displayName);
        if (resData.pasien_id) localStorage.setItem('bidan_user_pasien_id', resData.pasien_id);
        if (resData.nik) localStorage.setItem('bidan_user_nik', resData.nik);
        setLoading(false);
        onLoginSuccess(roleType);
        return;
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 429) {
        setError(pesanErrorApi(err, 'Terlalu banyak permintaan, coba lagi nanti.'));
      } else {
        setError('Kata sandi atau NIK/identitas akun salah.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleJenisPembayaranChange = (val: JenisPembayaran) => {
    if (val === 'MANDIRI') {
      setRegForm((prev) => ({
        ...prev,
        jenis_pembayaran: 'MANDIRI',
        no_bpjs: '',
        no_asuransi: '',
        nama_asuransi: ''
      }));
    } else if (val === 'BPJS') {
      setRegForm((prev) => ({
        ...prev,
        jenis_pembayaran: 'BPJS',
        no_asuransi: '',
        nama_asuransi: ''
      }));
    } else {
      setRegForm((prev) => ({
        ...prev,
        jenis_pembayaran: 'ASURANSI',
        no_bpjs: ''
      }));
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (regForm.nik.trim().length !== 16) {
      setError('NIK harus terdiri dari 16 digit angka.');
      return;
    }

    const emailErr = validateEmail(regForm.email, true);
    const phoneErr = validatePhone(regForm.no_hp, true);
    setRegEmailError(emailErr || '');
    setRegPhoneError(phoneErr || '');
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    if (!regForm.tgl_lahir) {
      setRegTglLahirError('Tanggal lahir wajib diisi.');
      setError('Tanggal lahir wajib diisi.');
      return;
    }
    if (regForm.tgl_lahir > todayIso) {
      const msg = 'Tanggal lahir tidak boleh melebihi tanggal hari ini.';
      setRegTglLahirError(msg);
      setError(msg);
      return;
    }
    if (!regForm.alamat.trim()) {
      setError('Alamat lengkap wajib diisi.');
      return;
    }
    if (regForm.password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (regForm.jenis_pembayaran === 'BPJS' && !/^\d{13}$/.test(regForm.no_bpjs.trim())) {
      setError('Nomor BPJS Kesehatan wajib terdiri dari 13 digit angka.');
      return;
    }
    if (regForm.jenis_pembayaran === 'ASURANSI') {
      if (!regForm.nama_asuransi.trim()) {
        setError('Nama perusahaan asuransi wajib diisi.');
        return;
      }
      if (regForm.no_asuransi.trim().length < 5) {
        setError('Nomor polis/kartu asuransi wajib diisi minimal 5 karakter.');
        return;
      }
    }

    setLoading(true);
    try {
      const normalizedEmail = normalizeEmail(regForm.email);
      const formattedNama = formatTitleCaseName(regForm.nama);
      const payload: Record<string, unknown> = {
        nama: formattedNama,
        nik: regForm.nik.trim(),
        email: normalizedEmail,
        password: regForm.password,
        no_hp: regForm.no_hp.trim(),
        jenis_kelamin: regForm.jenis_kelamin,
        tgl_lahir: regForm.tgl_lahir,
        alamat: regForm.alamat.trim(),
        jenis_pembayaran: regForm.jenis_pembayaran,
        no_bpjs: regForm.jenis_pembayaran === 'BPJS' ? regForm.no_bpjs.trim() : undefined,
        no_asuransi: regForm.jenis_pembayaran === 'ASURANSI' ? regForm.no_asuransi.trim() : undefined,
        nama_asuransi: regForm.jenis_pembayaran === 'ASURANSI' ? regForm.nama_asuransi.trim() : undefined
      };

      const res = await apiClient.post<ApiSuccess<{ token: string; peran: string; nama?: string }>>('/auth/register-pasien', payload);

      if (res.data && res.data.success) {
        const savedNama = formatTitleCaseName(res.data.data?.nama || formattedNama);
        localStorage.setItem('bidan_user_identifier', regForm.nik.trim());
        localStorage.setItem('bidan_user_nama', savedNama);
        localStorage.setItem('bidan_pasien_nama', savedNama);
        localStorage.setItem('bidan_user_nik', regForm.nik.trim());
        localStorage.setItem('bidan_user_email', normalizedEmail);
        localStorage.setItem('bidan_user_no_hp', regForm.no_hp.trim());
        localStorage.setItem('bidan_user_alamat', regForm.alamat.trim());

        setAuthMode('login');
        setIdentifier(regForm.nik.trim());
        setSecret('');
        setNotice(`Akun ${savedNama} berhasil dibuat! Silakan masuk menggunakan NIK (${regForm.nik.trim()}) dan kata sandi Anda.`);
        setRegForm({
          nama: '',
          nik: '',
          email: '',
          password: '',
          no_hp: '',
          jenis_kelamin: 'P',
          tgl_lahir: '',
          alamat: '',
          jenis_pembayaran: 'MANDIRI',
          no_bpjs: '',
          no_asuransi: '',
          nama_asuransi: ''
        });
        setRegEmailError('');
        setRegPhoneError('');
        setRegTglLahirError('');
      }
    } catch (err: unknown) {
      setError(pesanErrorApi(err, 'Gagal membuat akun pasien. Pastikan NIK dan email belum terdaftar.'));
    } finally {
      setLoading(false);
    }
  };

  const applyOtpResponseMeta = (data: any) => {
    if (typeof data?.remaining_resends === 'number') {
      setRemainingResends(data.remaining_resends);
    }
    if (typeof data?.expires_in_seconds === 'number') {
      setOtpExpiresSeconds(data.expires_in_seconds);
    } else {
      setOtpExpiresSeconds(600);
    }
  };

  const parseCooldownFromError = (err: any) => {
    const details = err?.response?.data?.error?.details;
    const secs = Number(details?.cooldown_seconds || details?.retry_after_seconds || 0);
    if (secs > 0) {
      setCooldownSeconds(secs);
      setRemainingResends(0);
    } else if (err?.response?.status === 429) {
      setCooldownSeconds(15 * 60);
      setRemainingResends(0);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setUnregisteredEmailCta(false);

    const emailErr = validateEmail(resetEmail, true);
    setResetEmailError(emailErr || '');
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setLoading(true);
    try {
      const normalized = normalizeEmail(resetEmail);
      setResetEmail(normalized);
      const response = await authApi.requestReset(normalized);
      applyOtpResponseMeta(response.data.data);
      setCooldownSeconds(0);
      setNotice(response.data.data.message || 'Kode OTP telah dikirim ke email Anda.');
      setAuthMode('verify_otp');
    } catch (err: any) {
      const status = err?.response?.status;
      parseCooldownFromError(err);
      if (status === 404) {
        setUnregisteredEmailCta(true);
      }
      setError(pesanErrorApi(err, 'Gagal mengirim kode OTP. Periksa kembali email Anda.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || loading) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const normalized = normalizeEmail(resetEmail);
      const response = await authApi.requestReset(normalized);
      applyOtpResponseMeta(response.data.data);
      setOtp('');
      setNotice(response.data.data.message || 'Kode OTP baru telah dikirim ke email Anda.');
    } catch (err: any) {
      parseCooldownFromError(err);
      setError(pesanErrorApi(err, 'Gagal mengirim ulang kode OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Kode OTP wajib terdiri dari 6 digit angka.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.verifyReset(normalizeEmail(resetEmail), otp.trim(), newPassword);
      setNotice(response.data.data.message || 'Kata sandi berhasil diperbarui. Silakan login kembali.');
      setAuthMode('login');
      setIdentifier(normalizeEmail(resetEmail));
      setSecret('');
      setOtp('');
      setNewPassword('');
      setRemainingResends(null);
      setCooldownSeconds(0);
      setOtpExpiresSeconds(0);
    } catch (err: unknown) {
      setError(pesanErrorApi(err, 'Kode OTP yang Anda masukkan tidak sesuai. Silakan periksa kembali.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at 50% 10%, #f4e8ff 0%, #fbf9fd 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: '520px', background: '#ffffff', borderRadius: '24px', border: '1px solid var(--border-medium)', boxShadow: '0 25px 50px -12px rgba(78, 32, 112, 0.15)', padding: '2.25rem 2rem' }}>

        {/* Header Portal */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <img
            src="/logo-bidan.png"
            alt="Logo Bidan Ria"
            style={{ width: '70px', height: '70px', objectFit: 'contain', margin: '0 auto 0.75rem auto', display: 'block' }}
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.src.includes('public/logo-bidan.png')) {
                target.src = './public/logo-bidan.png';
              }
            }}
          />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-primary-dark)', lineHeight: 1.2 }}>
            Portal Layanan Kesehatan
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-slate-500)', marginTop: '0.25rem' }}>
            Praktik Mandiri Bidan Ria Indrasti J., S.Keb. — Kota Jambi
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem 1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', color: '#991b1b', fontSize: '0.875rem', fontWeight: 600 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
            {unregisteredEmailCta && (
              <div style={{ marginTop: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setRegForm((prev) => ({ ...prev, email: normalizeEmail(resetEmail) }));
                    setUnregisteredEmailCta(false);
                    setError(null);
                    setNotice(null);
                    setAuthMode('register');
                  }}
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', fontWeight: 700 }}
                >
                  Buat Akun Pasien Baru
                </button>
              </div>
            )}
          </div>
        )}

        {/* Notice Alert */}
        {notice && (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem 1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', color: '#166534', fontSize: '0.875rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ flexShrink: 0 }}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <span>{notice}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        {authMode === 'login' && (
          <form onSubmit={handleFormSubmit}>
            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                NIK (Pasien) / Identitas Akun
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan 16 digit NIK / Email / Username staf"
                style={{
                  width: '100%',
                  padding: '0.75rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-medium)',
                  fontSize: '0.9375rem',
                  outline: 'none',
                  color: 'var(--color-slate-800)'
                }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                Kata Sandi
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  style={{
                    width: '100%',
                    padding: '0.75rem 2.75rem 0.75rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-medium)',
                    fontSize: '0.9375rem',
                    outline: 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    right: '0.5rem',
                    transform: 'translateY(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'none',
                    border: 'none',
                    padding: '0.25rem',
                    cursor: 'pointer',
                    color: 'var(--color-slate-500)'
                  }}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              <div style={{ marginTop: '0.5rem', textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('request_otp');
                    setError(null);
                    setNotice(null);
                    setUnregisteredEmailCta(false);
                    setResetEmail(identifier.includes('@') ? identifier : '');
                    setResetEmailError('');
                  }}
                  style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.8125rem', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Lupa kata sandi?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', fontSize: '0.9375rem', fontWeight: 700 }}
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>

            <div style={{ marginTop: '1.25rem', textAlign: 'center', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-slate-600)', margin: '0 0 0.5rem 0' }}>
                Pasien baru dan ingin reservasi online?
              </p>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError(null);
                  setNotice(null);
                }}
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.65rem', fontSize: '0.85rem', fontWeight: 700 }}
              >
                Daftar Akun Pasien Baru
              </button>
            </div>
          </form>
        )}

        {/* REGISTRASI AKUN PASIEN BARU (Tanpa Username, Pakai NIK + Penjamin) */}
        {authMode === 'register' && (
          <form onSubmit={handleRegisterSubmit}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-slate-900)', margin: '0 0 0.25rem 0' }}>
                Registrasi Akun Pasien Baru
              </h3>
              {/* <p style={{ fontSize: '0.8125rem', color: 'var(--color-slate-500)', margin: 0 }}>
                Setelah mendaftar, Anda dapat masuk ke portal menggunakan <strong>NIK (16 digit)</strong> dan kata sandi.
              </p> */}
            </div>

            <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Nama Lengkap Pasien *</label>
                <input
                  type="text"
                  required
                  value={regForm.nama}
                  onChange={(e) => setRegForm({ ...regForm, nama: formatLiveTitleCaseName(e.target.value) })}
                  onBlur={() => setRegForm((prev) => ({ ...prev, nama: formatTitleCaseName(prev.nama) }))}
                  placeholder="cth: Ghazy Hikmatiar"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>NIK (16 Digit) *</label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  value={regForm.nik}
                  onChange={(e) => setRegForm({ ...regForm, nik: e.target.value.replace(/\D/g, '') })}
                  placeholder="1571xxxxxxxxxxxx"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem', fontFamily: 'monospace' }}
                />
              </div>
            </div>

            <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Email *</label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRegForm({ ...regForm, email: val });
                    setRegEmailError(val.trim() ? validateEmail(val, true) || '' : '');
                  }}
                  placeholder="pasien@gmail.com / nama@kampus.ac.id"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                />
                {regEmailError && (
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.72rem', color: '#dc2626', fontWeight: 600 }}>{regEmailError}</p>
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Jenis Kelamin *</label>
                <select
                  required
                  value={regForm.jenis_kelamin}
                  onChange={(e) => setRegForm({ ...regForm, jenis_kelamin: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 2.25rem 0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
                >
                  <option value="P">Perempuan (P)</option>
                  <option value="L">Laki-laki (L)</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Kata Sandi (Min 8 Karakter) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  placeholder="Minimal 8 karakter"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>No WhatsApp / HP *</label>
                <input
                  type="tel"
                  required
                  maxLength={13}
                  value={regForm.no_hp}
                  onChange={(e) => {
                    const sanitized = sanitizePhoneInput(e.target.value);
                    setRegForm({ ...regForm, no_hp: sanitized });
                    setRegPhoneError(sanitized ? validatePhone(sanitized, true) || '' : '');
                  }}
                  placeholder="08xxxxxxxxxx (10-13 digit)"
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                />
                {regPhoneError && (
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.72rem', color: '#dc2626', fontWeight: 600 }}>{regPhoneError}</p>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Tanggal Lahir *</label>
              <input
                type="date"
                required
                max={todayIso}
                value={regForm.tgl_lahir}
                onChange={(e) => {
                  const val = e.target.value;
                  setRegForm({ ...regForm, tgl_lahir: val });
                  if (val && val > todayIso) {
                    setRegTglLahirError('Tanggal lahir tidak boleh melebihi tanggal hari ini.');
                  } else {
                    setRegTglLahirError('');
                  }
                }}
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
              />
              {regTglLahirError && (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.72rem', color: '#dc2626', fontWeight: 600 }}>{regTglLahirError}</p>
              )}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>Alamat Domisili *</label>
              <input
                type="text"
                required
                maxLength={255}
                value={regForm.alamat}
                onChange={(e) => setRegForm({ ...regForm, alamat: e.target.value })}
                placeholder="cth: Jl. Pattimura No. 12, Simpang Rimbo, Kota Jambi"
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
              />
            </div>

            {/* Jenis Pembayaran & Penjamin Kondisional */}
            <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                Jenis Pembayaran / Penjamin *
              </label>
              <select
                value={regForm.jenis_pembayaran}
                onChange={(e) => handleJenisPembayaranChange(e.target.value as JenisPembayaran)}
                style={{ width: '100%', padding: '0.65rem 2.25rem 0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem', backgroundColor: '#ffffff' }}
              >
                <option value="MANDIRI">Mandiri / Umum (Bayar Langsung)</option>
                <option value="BPJS">BPJS Kesehatan</option>
                <option value="ASURANSI">Asuransi Swasta</option>
              </select>

              {regForm.jenis_pembayaran === 'BPJS' && (
                <div style={{ marginTop: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                    Nomor Kartu BPJS Kesehatan (13 Digit) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={13}
                    value={regForm.no_bpjs}
                    onChange={(e) => setRegForm({ ...regForm, no_bpjs: e.target.value.replace(/\D/g, '').slice(0, 13) })}
                    placeholder="0001234567890"
                    style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem', fontFamily: 'monospace' }}
                  />
                </div>
              )}

              {regForm.jenis_pembayaran === 'ASURANSI' && (
                <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                      Nama Asuransi *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.nama_asuransi}
                      onChange={(e) => setRegForm({ ...regForm, nama_asuransi: e.target.value })}
                      placeholder="cth: Prudential / Allianz"
                      style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                      Nomor Polis / Kartu Asuransi *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.no_asuransi}
                      onChange={(e) => setRegForm({ ...regForm, no_asuransi: e.target.value })}
                      placeholder="cth: POL-99887766"
                      style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-medium)', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', fontSize: '0.9375rem', fontWeight: 700 }}
            >
              {loading ? 'Mendaftarkan Akun...' : 'Daftar Akun'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError(null);
                setNotice(null);
              }}
              style={{ width: '100%', marginTop: '0.85rem', color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              &larr; Sudah punya akun? Masuk di sini
            </button>
          </form>
        )}

        {/* LUPA KATA SANDI — KIRIM KODE OTP */}
        {authMode === 'request_otp' && (
          <form onSubmit={handleResetRequest}>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-600)', marginBottom: '1.15rem', lineHeight: 1.6 }}>
              Masukkan email akun Anda. Sistem akan memvalidasi format email dan memastikan akun terdaftar sebelum mengirim kode OTP 6 digit.
            </p>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                Email Terdaftar
              </label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => {
                  const val = e.target.value;
                  setResetEmail(val);
                  setResetEmailError(val.trim() ? validateEmail(val, true) || '' : '');
                  setUnregisteredEmailCta(false);
                }}
                placeholder="nama@email.com / mahasiswa@kampus.ac.id"
                style={{ width: '100%', padding: '0.75rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-medium)', fontSize: '0.9375rem', outline: 'none' }}
              />
              {resetEmailError && (
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.75rem', color: '#dc2626', fontWeight: 600 }}>{resetEmailError}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || cooldownSeconds > 0}
              className="btn btn-primary btn-shimmer"
              style={{ width: '100%', padding: '0.85rem', fontSize: '0.9375rem', fontWeight: 700 }}
            >
              {cooldownSeconds > 0
                ? `Tunggu ${formatCountdown(cooldownSeconds)}`
                : loading
                  ? 'Mengirim kode OTP...'
                  : 'Kirim Kode OTP'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError(null);
                setNotice(null);
                setUnregisteredEmailCta(false);
              }}
              style={{ width: '100%', marginTop: '0.85rem', color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Kembali ke Halaman Masuk
            </button>
          </form>
        )}

        {/* VERIFIKASI OTP & KATA SANDI BARU */}
        {authMode === 'verify_otp' && (
          <form onSubmit={handleResetVerify}>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-600)', marginBottom: '0.75rem', lineHeight: 1.6 }}>
              Kode OTP telah dikirim ke <strong>{resetEmail}</strong>. Masukkan kode tersebut beserta kata sandi baru Anda.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.76rem', color: '#475569', background: '#f8fafc', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <span>
                Masa berlaku OTP:{' '}
                <strong>{otpExpiresSeconds > 0 ? formatCountdown(otpExpiresSeconds) : 'Kedaluwarsa'}</strong>
              </span>
              {remainingResends !== null && (
                <span>
                  Sisa kirim ulang: <strong>{remainingResends}x</strong>
                </span>
              )}
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                Kode OTP (6 digit)
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                style={{ width: '100%', padding: '0.75rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-medium)', fontSize: '1.1rem', letterSpacing: '0.35rem', textAlign: 'center', outline: 'none' }}
              />
            </div>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                Kata Sandi Baru (minimal 8 karakter)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan kata sandi baru"
                style={{ width: '100%', padding: '0.75rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border-medium)', fontSize: '0.9375rem', outline: 'none' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-shimmer"
              style={{ width: '100%', padding: '0.85rem', fontSize: '0.9375rem', fontWeight: 700 }}
            >
              {loading ? 'Menyimpan kata sandi...' : 'Simpan Kata Sandi Baru'}
            </button>

            <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={loading || cooldownSeconds > 0}
                onClick={handleResendOtp}
                className="btn btn-secondary"
                style={{
                  padding: '0.45rem 0.85rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  opacity: cooldownSeconds > 0 ? 0.65 : 1,
                  cursor: cooldownSeconds > 0 ? 'not-allowed' : 'pointer'
                }}
              >
                {cooldownSeconds > 0
                  ? `Kirim Ulang OTP (${formatCountdown(cooldownSeconds)})`
                  : 'Kirim Ulang OTP'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setError(null);
                  setNotice(null);
                }}
                style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.82rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Kembali ke Halaman Masuk
              </button>
            </div>
          </form>
        )}

        {/* Back to Home Link */}
        <div style={{ marginTop: '1.75rem', textAlign: 'center', paddingTop: '1.15rem', borderTop: '1px solid var(--border-light)' }}>
          <button
            type="button"
            onClick={onBackToHome}
            style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"/>
              <polyline points="12 19 5 12 12 5"/>
            </svg>
            <span>Kembali ke Halaman Utama</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;
