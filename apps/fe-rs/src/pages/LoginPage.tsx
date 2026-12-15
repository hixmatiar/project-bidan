import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { session } from '../api/client';
import { authApi } from '../api/endpoints';
import { pesanErrorApi } from '../api/errors';
import { AddressInput, EMPTY_ADDRESS, type StructuredAddressValue } from '../components/common/AddressInput';
import { BrandMark } from '../components/common/BrandMark';
import {
  getMinBirthDateIsoWib,
  getTodayIsoWib,
  sanitizeNikInput,
  sanitizePhoneInput,
  validateBirthdate,
  validateEmail,
  validateNik,
  validateNoRegionDuplicationClient,
  validatePhone
} from '../utils/validators';

interface LoginPageProps {
  initialTab?: 'login' | 'register';
  theme: string;
  onToggleTheme: () => void;
  onBackToPublic: () => void;
  onLoginSuccess: (role: string, subRole: string | null) => void;
}

interface LockDetails {
  sisa_detik?: number;
  terkunci_sampai?: string;
}

interface LoginErrorBody {
  error?: {
    errorId?: string;
    details?: LockDetails;
  };
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialTab = 'login',
  onBackToPublic,
  onLoginSuccess
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset-req' | 'reset-ver'>(initialTab);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Password Reset OTP
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Account Lockout Timer
  const [lockUntil, setLockUntil] = useState<number | null>(null);
  const [lockRemaining, setLockRemaining] = useState(0);

  // Patient Registration Form
  const [regNik, setRegNik] = useState('');
  const [regNama, setRegNama] = useState('');
  const [regJk, setRegJk] = useState<'L' | 'P'>('L');
  const [regTglLahir, setRegTglLahir] = useState('');
  const [regTempatLahir, setRegTempatLahir] = useState('');
  const [regHp, setRegHp] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAddress, setRegAddress] = useState<StructuredAddressValue>({ ...EMPTY_ADDRESS });

  useEffect(() => {
    setAuthTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!lockUntil) return;
    const tick = () => {
      const sisa = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));
      setLockRemaining(sisa);
      if (sisa === 0) setLockUntil(null);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [lockUntil]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const response = await authApi.login(username.trim(), password);
      if (response.data.success) {
        const { token, peran, subPeran } = response.data.data;
        session.simpanToken(token);
        localStorage.setItem('rs_user_role', peran);
        if (subPeran) {
          localStorage.setItem('rs_user_subrole', subPeran);
        } else {
          localStorage.removeItem('rs_user_subrole');
        }
        onLoginSuccess(peran, subPeran ?? null);
      }
    } catch (err: unknown) {
      const apiError = axios.isAxiosError(err)
        ? (err.response?.data as LoginErrorBody | undefined)?.error
        : undefined;

      if (apiError?.errorId === 'ERR-LOCK-01') {
        const sisaDetik = Number(apiError.details?.sisa_detik);
        const dariServer = apiError.details?.terkunci_sampai
          ? new Date(apiError.details.terkunci_sampai).getTime()
          : Number.NaN;
        const until =
          Number.isFinite(sisaDetik) && sisaDetik > 0
            ? Date.now() + sisaDetik * 1000
            : Number.isFinite(dariServer) && dariServer > Date.now()
              ? dariServer
              : Date.now() + 15 * 60 * 1000;
        setLockRemaining(Math.max(1, Math.ceil((until - Date.now()) / 1000)));
        setLockUntil(until);
        setError(null);
      } else {
        setError(pesanErrorApi(err, 'Gagal masuk. Periksa kembali username dan kata sandi Anda.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPasien = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const nikErr = validateNik(regNik);
    if (nikErr) {
      setError(nikErr);
      return;
    }
    if (!regNama.trim()) {
      setError('Nama lengkap pasien wajib diisi.');
      return;
    }
    const dobErr = validateBirthdate(regTglLahir, true);
    if (dobErr) {
      setError(dobErr);
      return;
    }
    const hpErr = validatePhone(regHp);
    if (hpErr) {
      setError(hpErr);
      return;
    }
    const emErr = validateEmail(regEmail, true);
    if (emErr) {
      setError(emErr);
      return;
    }
    if (!regAddress.province_id || !regAddress.regency_id || !regAddress.district_id || !regAddress.village_id) {
      setError('Pilih wilayah Provinsi, Kabupaten/Kota, Kecamatan, dan Kelurahan/Desa secara lengkap.');
      return;
    }
    if (!regAddress.street_address.trim() || !regAddress.rt.trim() || !regAddress.rw.trim()) {
      setError('Nama jalan, RT, dan RW wajib diisi.');
      return;
    }
    const dupWarnings = validateNoRegionDuplicationClient(regAddress.street_address, regAddress.house_number, {
      provinceName: regAddress.province_name,
      regencyName: regAddress.regency_name,
      districtName: regAddress.district_name,
      villageName: regAddress.village_name
    });
    if (dupWarnings.length > 0) {
      setError(dupWarnings[0] ?? 'Perbaiki duplikasi wilayah pada alamat.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }

    setLoading(true);
    try {
      const regRes = await authApi.registerPasien({
        nik: regNik.trim(),
        nama: regNama.trim(),
        jenis_kelamin: regJk,
        tgl_lahir: regTglLahir,
        no_hp: regHp.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        province_id: regAddress.province_id,
        regency_id: regAddress.regency_id,
        district_id: regAddress.district_id,
        village_id: regAddress.village_id,
        street_address: regAddress.street_address.trim(),
        ...(regAddress.house_number.trim() ? { house_number: regAddress.house_number.trim() } : {}),
        rt: regAddress.rt.trim(),
        rw: regAddress.rw.trim(),
        ...(regAddress.postal_code.trim() ? { postal_code: regAddress.postal_code.trim() } : {})
      });
      const noRm = regRes.data?.data?.no_rm ? ` (No. RM: ${String(regRes.data.data.no_rm)})` : '';
      setNotice(`Registrasi akun pasien berhasil${noRm}. Silakan masuk menggunakan NIK atau email dan kata sandi baru Anda.`);
      setUsername(regNik.trim());
      setPassword('');
      setAuthTab('login');
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal mendaftarkan akun pasien baru.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const emErr = validateEmail(resetEmail, true);
    if (emErr) {
      setError(emErr);
      return;
    }
    setLoading(true);
    try {
      const response = await authApi.requestReset(resetEmail.trim().toLowerCase());
      setNotice(response.data.data.message);
      setAuthTab('reset-ver');
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal mengirim kode OTP pemulihan.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const response = await authApi.verifyReset(resetEmail.trim().toLowerCase(), otp.trim(), newPassword);
      setNotice(response.data.data.message);
      setAuthTab('login');
      setOtp('');
      setNewPassword('');
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal memverifikasi kode OTP.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)' }}>
      <header className="site-header">
        <div className="container-wide site-header-inner">
          <button
            type="button"
            onClick={onBackToPublic}
            style={{ background: 'none', border: 'none', textAlign: 'left', padding: 0 }}
          >
            <BrandMark subtitle="Portal Pasien & Workspace SIMRS" />
          </button>
          <div className="header-actions">
            <button type="button" className="btn btn-outline" onClick={onBackToPublic}>
              Kembali ke Beranda Publik
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: '2.5rem 1rem 4rem' }}>
        <div
          className="surface-card"
          style={{
            maxWidth: authTab === 'register' ? '820px' : '480px',
            margin: '0 auto',
            boxShadow: 'var(--shadow-elevated)'
          }}
        >
          <div className="surface-card-header" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <span className="section-index">Akses Terautentikasi</span>
            <h1 style={{ fontSize: '1.55rem' }}>
              {authTab === 'login' && 'Masuk ke Portal Pasien & SIMRS'}
              {authTab === 'register' && 'Registrasi Akun Rekam Medis Pasien'}
              {(authTab === 'reset-req' || authTab === 'reset-ver') && 'Pemulihan Kata Sandi Akun'}
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Gunakan kredensial staf rumah sakit untuk mengakses workspace klinis/manajemen, atau akun pasien untuk melihat riwayat kunjungan dan hasil penunjang.
            </p>
          </div>

          <div className="surface-card-body">
            {(authTab === 'login' || authTab === 'register') && (
              <div className="finder-tabs" role="tablist" aria-label="Pilih mode autentikasi">
                <button
                  type="button"
                  role="tab"
                  className="finder-tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => {
                    setAuthTab('login');
                    setError(null);
                  }}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  role="tab"
                  className="finder-tab"
                  aria-selected={authTab === 'register'}
                  onClick={() => {
                    setAuthTab('register');
                    setError(null);
                  }}
                >
                  Daftar Pasien Baru
                </button>
              </div>
            )}

            {lockUntil !== null && lockRemaining > 0 && (
              <div className="banner-alert banner-error" role="alert">
                Akun dikunci sementara setelah 5 percobaan gagal. Silakan coba kembali dalam{' '}
                {Math.floor(lockRemaining / 60)} menit {lockRemaining % 60} detik.
              </div>
            )}

            {error && (
              <div className="banner-alert banner-error" role="alert">
                {error}
              </div>
            )}

            {notice && (
              <div className="banner-alert banner-ok" role="status">
                {notice}
              </div>
            )}

            {authTab === 'login' && (
              <form onSubmit={handleLogin}>
                <div className="field-group">
                  <label className="field-label" htmlFor="login-username">
                    Username atau Email
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    className="field-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username staf atau pasien"
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="login-password">
                    Kata Sandi
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    className="field-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(username.includes('@') ? username : '');
                      setError(null);
                      setNotice(null);
                      setAuthTab('reset-req');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--brand-teal)',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      padding: '0.25rem 0'
                    }}
                  >
                    Lupa kata sandi?
                  </button>
                </div>

                <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Memverifikasi Kredensial...' : 'Masuk ke Sistem'}
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleRegisterPasien}>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-nik">
                      NIK (16 digit) *
                    </label>
                    <input
                      id="reg-nik"
                      type="text"
                      inputMode="numeric"
                      className="field-input"
                      placeholder="16 digit NIK"
                      value={regNik}
                      onChange={(e) => setRegNik(sanitizeNikInput(e.target.value))}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-nama">
                      Nama Lengkap Sesuai Identitas *
                    </label>
                    <input
                      id="reg-nama"
                      type="text"
                      className="field-input"
                      placeholder="Nama lengkap pasien"
                      value={regNama}
                      onChange={(e) => setRegNama(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-jk">
                      Jenis Kelamin *
                    </label>
                    <select
                      id="reg-jk"
                      className="field-select"
                      value={regJk}
                      onChange={(e) => setRegJk(e.target.value as 'L' | 'P')}
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-dob">
                      Tanggal Lahir (Maks. 130 Tahun) *
                    </label>
                    <input
                      id="reg-dob"
                      type="date"
                      className="field-input"
                      min={getMinBirthDateIsoWib()}
                      max={getTodayIsoWib()}
                      value={regTglLahir}
                      onChange={(e) => setRegTglLahir(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-pob">
                      Tempat Lahir
                    </label>
                    <input
                      id="reg-pob"
                      type="text"
                      className="field-input"
                      placeholder="Contoh: Surakarta"
                      value={regTempatLahir}
                      onChange={(e) => setRegTempatLahir(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-hp">
                      Nomor Telepon Aktif *
                    </label>
                    <input
                      id="reg-hp"
                      type="tel"
                      inputMode="numeric"
                      className="field-input"
                      placeholder="0812xxxxxxxx"
                      value={regHp}
                      onChange={(e) => setRegHp(sanitizePhoneInput(e.target.value))}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="reg-email">
                      Alamat Email *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      className="field-input"
                      placeholder="nama@email.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <AddressInput value={regAddress} onChange={setRegAddress} required />

                <div className="field-group">
                  <label className="field-label" htmlFor="reg-pass">
                    Kata Sandi Portal Pasien *
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    className="field-input"
                    placeholder="Minimal 8 karakter"
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                  <div className="field-hint">
                    Setelah mendaftar, Anda dapat masuk ke Portal Pasien menggunakan <strong>NIK (16 digit)</strong> atau <strong>Email</strong> dan kata sandi ini.
                  </div>
                </div>

                <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Menyimpan Profil & Akun Pasien...' : 'Daftarkan Akun Pasien'}
                </button>
              </form>
            )}

            {authTab === 'reset-req' && (
              <form onSubmit={handleResetRequest}>
                <div className="field-group">
                  <label className="field-label" htmlFor="reset-email-input">
                    Email Terdaftar
                  </label>
                  <input
                    id="reset-email-input"
                    type="email"
                    className="field-input"
                    placeholder="nama@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Mengirim Kode OTP...' : 'Kirim Kode OTP 6 Digit'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%', marginTop: '0.65rem' }}
                  onClick={() => setAuthTab('login')}
                >
                  Kembali ke Masuk Akun
                </button>
              </form>
            )}

            {authTab === 'reset-ver' && (
              <form onSubmit={handleResetVerify}>
                <div className="field-group">
                  <label className="field-label" htmlFor="otp-code-input">
                    Kode OTP 6 Digit (dikirim ke {resetEmail})
                  </label>
                  <input
                    id="otp-code-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="field-input tabular-nums"
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="new-pass-input">
                    Kata Sandi Baru (minimal 8 karakter)
                  </label>
                  <input
                    id="new-pass-input"
                    type="password"
                    minLength={8}
                    className="field-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Menyimpan Kata Sandi...' : 'Simpan Kata Sandi Baru'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%', marginTop: '0.65rem' }}
                  onClick={() => setAuthTab('login')}
                >
                  Batal
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
