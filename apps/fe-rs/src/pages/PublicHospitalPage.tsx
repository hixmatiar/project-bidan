import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { publicRsApi } from '../api/endpoints';
import { pesanErrorApi } from '../api/errors';
import type {
  DirektoriRumahSakitResponse,
  JadwalPublikItem,
  KontenPublikItem,
  LayananPublikItem
} from '../api/types';
import { BrandMark } from '../components/common/BrandMark';
import { ModalDialog } from '../components/common/ModalDialog';
import { StatePanel } from '../components/common/StatePanel';
import { TableSearch } from '../components/common/TableSearch';
import { barisCocok } from '../components/common/tableSearchUtils';
import {
  formatRupiah,
  formatTanggalId,
  getStaffInitials,
  getTodayIsoWib,
  sanitizeNikInput,
  sanitizePhoneInput,
  validateEmail,
  validateNik,
  validatePhone
} from '../utils/validators';

interface PublicHospitalPageProps {
  theme: string;
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  userRole: string | null;
  onOpenPortal: () => void;
  onOpenLogin: (initialTab?: 'login' | 'register') => void;
}

export const PublicHospitalPage: React.FC<PublicHospitalPageProps> = ({
  isAuthenticated,
  userRole,
  onOpenPortal,
  onOpenLogin
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live DB Data
  const [direktori, setDirektori] = useState<DirektoriRumahSakitResponse | null>(null);
  const [jadwalList, setJadwalList] = useState<JadwalPublikItem[]>([]);
  const [layananList, setLayananList] = useState<LayananPublikItem[]>([]);
  const [kontenList, setKontenList] = useState<KontenPublikItem[]>([]);
  const [antreanHariIni, setAntreanHariIni] = useState<Record<string, unknown>[]>([]);

  const [loadingMain, setLoadingMain] = useState(true);
  const [errorMain, setErrorMain] = useState<string | null>(null);

  // Hero Quick Finder Tabs
  const [finderTab, setFinderTab] = useState<'dokter' | 'cek'>('dokter');
  const [quickDoctorQuery, setQuickDoctorQuery] = useState('');
  const [quickUnitId, setQuickUnitId] = useState('');

  // Quick Patient & Queue Check
  const [cekInput, setCekInput] = useState('');
  const [cekMode, setCekMode] = useState<'nik' | 'no_rm'>('nik');
  const [cekLoading, setCekLoading] = useState(false);
  const [cekResult, setCekResult] = useState<Record<string, unknown> | null>(null);
  const [cekError, setCekError] = useState<string | null>(null);

  // Doctor & Bed Filters
  const [doctorSearch, setDoctorSearch] = useState('');
  const [doctorUnitFilter, setDoctorUnitFilter] = useState('');
  const [bedKelasFilter, setBedKelasFilter] = useState('');
  const [bedPubQuery, setBedPubQuery] = useState('');

  // Schedule & Online Reservation Form
  const [jadwalUnitFilter, setJadwalUnitFilter] = useState('');
  const [jadwalStafFilter, setJadwalStafFilter] = useState('');
  const [jadwalPubQuery, setJadwalPubQuery] = useState('');
  const [selectedJadwalId, setSelectedJadwalId] = useState('');
  const [selectedLayananId, setSelectedLayananId] = useState('');
  const [rsvNik, setRsvNik] = useState('');
  const [rsvNama, setRsvNama] = useState('');
  const [rsvJk, setRsvJk] = useState<'L' | 'P'>('L');
  const [rsvHp, setRsvHp] = useState('');
  const [rsvEmail, setRsvEmail] = useState('');
  const [rsvBayar, setRsvBayar] = useState<'MANDIRI' | 'BPJS' | 'ASURANSI'>('MANDIRI');
  const [rsvKeluhan, setRsvKeluhan] = useState('');
  const [rsvLoading, setRsvLoading] = useState(false);
  const [rsvError, setRsvError] = useState<string | null>(null);
  const [rsvSuccess, setRsvSuccess] = useState<Record<string, unknown> | null>(null);

  // Education Article Reader Modal
  const [activeArticle, setActiveArticle] = useState<KontenPublikItem | null>(null);

  const loadAllPublicData = useCallback(async () => {
    setLoadingMain(true);
    setErrorMain(null);
    try {
      const today = getTodayIsoWib();
      const [dirRes, jdwRes, layRes, konRes, antRes] = await Promise.all([
        publicRsApi.direktori(),
        publicRsApi.listJadwal(),
        publicRsApi.listLayanan(),
        publicRsApi.listKonten('EDUKASI'),
        publicRsApi.listAntrean(today)
      ]);
      setDirektori(dirRes.data.data);
      const jRows = jdwRes.data.data ?? [];
      const lRows = layRes.data.data ?? [];
      setJadwalList(jRows);
      setLayananList(lRows);
      setKontenList(konRes.data.data ?? []);
      setAntreanHariIni(antRes.data.data ?? []);

      if (jRows.length > 0 && !selectedJadwalId) {
        const firstJ = jRows[0];
        if (firstJ) {
          setSelectedJadwalId(firstJ.jadwal_id);
          const matchingLayanan = lRows.find((l) => l.unit_id === firstJ.unit_id) ?? lRows[0];
          if (matchingLayanan) setSelectedLayananId(matchingLayanan.layanan_id);
        }
      } else if (lRows.length > 0 && !selectedLayananId) {
        setSelectedLayananId(lRows[0]?.layanan_id ?? '');
      }
    } catch (err) {
      setErrorMain(pesanErrorApi(err, 'Gagal memuat data langsung dari server rumah sakit.'));
    } finally {
      setLoadingMain(false);
    }
  }, [selectedJadwalId, selectedLayananId]);

  useEffect(() => {
    void loadAllPublicData();
  }, [loadAllPublicData]);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDoctorSearch(quickDoctorQuery);
    setDoctorUnitFilter(quickUnitId);
    const el = document.getElementById('cari-dokter');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCekPasien = async (e: React.FormEvent) => {
    e.preventDefault();
    setCekError(null);
    setCekResult(null);
    const clean = cekInput.trim();
    if (!clean) {
      setCekError('Masukkan NIK 16 digit atau Nomor Rekam Medis terlebih dahulu.');
      return;
    }
    if (cekMode === 'nik') {
      const nikErr = validateNik(clean);
      if (nikErr) {
        setCekError(nikErr);
        return;
      }
    }
    setCekLoading(true);
    try {
      const res = await publicRsApi.cekPasien(
        cekMode === 'nik' ? { nik: clean } : { no_rm: clean }
      );
      setCekResult(res.data.data);
    } catch (err) {
      setCekError(pesanErrorApi(err, 'Gagal memeriksa status pasien.'));
    } finally {
      setCekLoading(false);
    }
  };

  const handlePrefillReservasi = (opts: { unitId?: string; stafId?: string; jadwalId?: string }) => {
    if (opts.unitId !== undefined) setJadwalUnitFilter(opts.unitId);
    if (opts.stafId !== undefined) setJadwalStafFilter(opts.stafId);
    if (opts.jadwalId) {
      setSelectedJadwalId(opts.jadwalId);
      const found = jadwalList.find((j) => j.jadwal_id === opts.jadwalId);
      if (found) {
        const matchService = layananList.find((l) => l.unit_id === found.unit_id);
        if (matchService) setSelectedLayananId(matchService.layanan_id);
      }
    } else if (opts.unitId) {
      const firstSession = jadwalList.find(
        (j) => j.unit_id === opts.unitId && (!opts.stafId || j.staf_id === opts.stafId) && j.sisa_kuota > 0
      );
      if (firstSession) setSelectedJadwalId(firstSession.jadwal_id);
      const matchService = layananList.find((l) => l.unit_id === opts.unitId);
      if (matchService) setSelectedLayananId(matchService.layanan_id);
    } else if (opts.stafId) {
      const firstSession = jadwalList.find((j) => j.staf_id === opts.stafId && j.sisa_kuota > 0);
      if (firstSession) {
        setSelectedJadwalId(firstSession.jadwal_id);
        const matchService = layananList.find((l) => l.unit_id === firstSession.unit_id);
        if (matchService) setSelectedLayananId(matchService.layanan_id);
      }
    }
    document.getElementById('jadwal-reservasi')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCekNikReservasi = async () => {
    const nikErr = validateNik(rsvNik);
    if (nikErr) {
      setRsvError(nikErr);
      return;
    }
    setRsvError(null);
    try {
      const res = await publicRsApi.cekPasien({ nik: rsvNik });
      const data = res.data.data;
      if (data.terdaftar) {
        if (typeof data.nama === 'string') setRsvNama(data.nama);
        if (data.jenis_kelamin === 'L' || data.jenis_kelamin === 'P') setRsvJk(data.jenis_kelamin);
        if (typeof data.no_telepon === 'string') setRsvHp(sanitizePhoneInput(data.no_telepon));
        if (typeof data.email === 'string') setRsvEmail(data.email);
      }
    } catch {
      // Abaikan bila belum terdaftar; formulir membuat profil ringkas baru secara otomatis
    }
  };

  const handleReservasiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvError(null);
    setRsvSuccess(null);

    if (!selectedJadwalId) {
      setRsvError('Pilih salah satu sesi jadwal praktik dokter pada daftar di samping.');
      return;
    }
    if (!selectedLayananId) {
      setRsvError('Pilih layanan pemeriksaan terlebih dahulu.');
      return;
    }
    const nikErr = validateNik(rsvNik);
    if (nikErr) {
      setRsvError(nikErr);
      return;
    }
    if (!rsvNama.trim()) {
      setRsvError('Nama lengkap pasien wajib diisi.');
      return;
    }
    const hpErr = validatePhone(rsvHp);
    if (hpErr) {
      setRsvError(hpErr);
      return;
    }
    const emErr = validateEmail(rsvEmail, false);
    if (emErr) {
      setRsvError(emErr);
      return;
    }

    setRsvLoading(true);
    try {
      const res = await publicRsApi.buatReservasi({
        jadwal_id: selectedJadwalId,
        layanan_id: selectedLayananId,
        metode_daftar: 'ONLINE',
        nik: rsvNik.trim(),
        nama: rsvNama.trim(),
        jenis_kelamin: rsvJk,
        no_hp: rsvHp.trim(),
        ...(rsvEmail.trim() ? { email: rsvEmail.trim().toLowerCase() } : {}),
        jenis_pembayaran: rsvBayar,
        ...(rsvKeluhan.trim() ? { keluhan: rsvKeluhan.trim() } : {})
      });
      setRsvSuccess(res.data.data);
      await loadAllPublicData();
    } catch (err) {
      setRsvError(pesanErrorApi(err, 'Gagal memproses reservasi rawat jalan.'));
    } finally {
      setRsvLoading(false);
    }
  };

  const filteredDoctors = useMemo(() => {
    const list = direktori?.dokter ?? [];
    const q = doctorSearch.trim().toLowerCase();
    return list.filter((d) => {
      if (doctorUnitFilter && d.unit_id !== doctorUnitFilter) return false;
      if (!q) return true;
      return (
        d.nama.toLowerCase().includes(q) ||
        (d.spesialisasi_nama ?? '').toLowerCase().includes(q) ||
        (d.jabatan ?? '').toLowerCase().includes(q) ||
        (d.unit_nama ?? '').toLowerCase().includes(q)
      );
    });
  }, [direktori?.dokter, doctorSearch, doctorUnitFilter]);

  const filteredKamar = useMemo(() => {
    const list = direktori?.ketersediaan_kamar ?? [];
    if (!bedKelasFilter) return list;
    return list.filter((k) => k.kelas_kode === bedKelasFilter);
  }, [direktori?.ketersediaan_kamar, bedKelasFilter]);

  const filteredJadwal = useMemo(() => {
    return jadwalList.filter((j) => {
      if (jadwalUnitFilter && j.unit_id !== jadwalUnitFilter) return false;
      if (jadwalStafFilter && j.staf_id !== jadwalStafFilter) return false;
      return true;
    });
  }, [jadwalList, jadwalUnitFilter, jadwalStafFilter]);

  const bedTampil = useMemo(
    () =>
      filteredKamar.filter((km) =>
        barisCocok(
          { ...km, status_okupansi: Number(km.bed_kosong ?? 0) > 0 ? 'TERSEDIA' : 'PENUH' },
          bedPubQuery,
          ['nama_ruangan', 'ruangan_kode', 'nama_gedung', 'nama_kelas', 'status_okupansi']
        )
      ),
    [filteredKamar, bedPubQuery]
  );

  const jadwalTampil = useMemo(
    () =>
      filteredJadwal.filter((jd) =>
        barisCocok(
          { ...jd },
          jadwalPubQuery,
          ['nama_staf', 'nama_unit', 'nama_ruangan', 'tanggal', 'jam_mulai', 'jam_selesai']
        )
      ),
    [filteredJadwal, jadwalPubQuery]
  );

  const selectedJadwalObj = useMemo(
    () => jadwalList.find((j) => j.jadwal_id === selectedJadwalId) ?? null,
    [jadwalList, selectedJadwalId]
  );

  const layananForSelectedUnit = useMemo(() => {
    if (!selectedJadwalObj?.unit_id) return layananList;
    const byUnit = layananList.filter((l) => l.unit_id === selectedJadwalObj.unit_id);
    return byUnit.length > 0 ? byUnit : layananList;
  }, [layananList, selectedJadwalObj]);

  const rsNama = direktori?.profil_rs?.nama ?? 'FTSD Medical Center (Rumah Sakit Umum FTSD)';
  const rsTelepon = direktori?.profil_rs?.telepon ?? '0271646994';
  const rsAlamat =
    direktori?.profil_rs?.alamat ??
    'Jl. Ir. Sutami No. 36A, Kecamatan Jebres, Kota Surakarta, Jawa Tengah 57126';

  return (
    <div>
      <a href="#konten-utama" className="skip-link">
        Lewati ke konten utama
      </a>

      {/* Emergency & Operational Readiness Top Bar */}
      <div className="emergency-strip">
        <div className="container-wide emergency-strip-inner">
          <div className="igd-signal">
            <span className="igd-dot" aria-hidden="true" />
            <span>
              IGD 24 Jam &amp; Triase Darurat:{' '}
              <a
                href={`tel:${rsTelepon}`}
                style={{ color: '#FFFFFF', textDecoration: 'underline' }}
              >
                {rsTelepon}
              </a>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            {direktori && (
              <span className="tabular-nums">
                Armada Ambulans Siaga: <strong>{direktori.ringkasan.ambulans_siap}</strong> unit
              </span>
            )}
            <span>{rsAlamat}</span>
          </div>
        </div>
      </div>

      {/* Main Header & Navigation (R-24: Every link points to a real section) */}
      <header className="site-header">
        <div className="container-wide site-header-inner">
          <a href="#beranda" className="brand-link">
            <BrandMark subtitle="Rumah Sakit Umum & Pusat Medis Akademik" />
          </a>

          <nav className="public-nav" aria-label="Navigasi utama rumah sakit">
            <a href="#poliklinik-unit" className="nav-link">
              Unit &amp; IGD
            </a>
            <a href="#cari-dokter" className="nav-link">
              Cari Dokter
            </a>
            <a href="#kamar-rawat-inap" className="nav-link">
              Info Kamar
            </a>
            <a href="#jadwal-reservasi" className="nav-link">
              Reservasi Poli
            </a>
            <a href="#edukasi-medis" className="nav-link">
              Edukasi Medis
            </a>
          </nav>

          <div className="header-actions">
            {isAuthenticated ? (
              <button type="button" className="btn btn-navy header-portal-cta" onClick={onOpenPortal}>
                {userRole === 'PASIEN' ? 'Buka Portal Pasien' : 'Buka Workspace SIMRS'}
              </button>
            ) : (
              <button type="button" className="btn btn-navy header-portal-cta" onClick={() => onOpenLogin('login')}>
                Masuk Portal &amp; SIMRS
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline mobile-nav-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? 'Tutup' : 'Menu'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav id="mobile-nav-drawer" className="mobile-drawer" aria-label="Navigasi seluler">
            <a href="#poliklinik-unit" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
              Unit Pelayanan &amp; IGD
            </a>
            <a href="#cari-dokter" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
              Cari Dokter Spesialis
            </a>
            <a href="#kamar-rawat-inap" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
              Ketersediaan Kamar Rawat Inap
            </a>
            <a href="#jadwal-reservasi" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
              Jadwal &amp; Reservasi Rawat Jalan
            </a>
            <a href="#edukasi-medis" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
              Edukasi Kesehatan
            </a>
            <div style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)', marginTop: '0.25rem' }}>
              {isAuthenticated ? (
                <button
                  type="button"
                  className="btn btn-navy"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPortal();
                  }}
                >
                  {userRole === 'PASIEN' ? 'Buka Portal Pasien' : 'Buka Workspace SIMRS'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-navy"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLogin('login');
                  }}
                >
                  Masuk Portal &amp; SIMRS
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="konten-utama">
        {/* Asymmetric Editorial Hero + Task-First Finder (UCSF Health Reference) */}
        <section id="beranda" className="hero-editorial">
          <div className="container-wide hero-grid">
            <div>
              <p className="hero-kicker">
                {direktori?.profil_rs
                  ? `${direktori.profil_rs.kode_rs} • Kelas ${direktori.profil_rs.kelas} • Izin ${direktori.profil_rs.no_izin}`
                  : 'Pusat Pelayanan Klinis & Akademik Terpadu'}
              </p>
              <h1 className="hero-headline">
                Pelayanan klinis multidisiplin berbasis data rekam medis terintegrasi.
              </h1>
              <p className="hero-lead">
                {rsNama} menghubungkan Instalasi Gawat Darurat 24 jam, poliklinik spesialis, perawatan intensif, laboratorium patologi klinik, radiologi, dan farmasi rumah sakit dalam satu sistem rekam medis elektronik yang transparan.
              </p>

              <div className="hero-actions">
                <a href="#jadwal-reservasi" className="btn btn-teal">
                  Daftar Rawat Jalan Online
                </a>
                <a
                  href="#kamar-rawat-inap"
                  className="btn btn-outline"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.35)' }}
                >
                  Cek Ketersediaan Tempat Tidur
                </a>
                {!isAuthenticated && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ background: 'transparent', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.35)' }}
                    onClick={() => onOpenLogin('register')}
                  >
                    Registrasi Akun Pasien
                  </button>
                )}
              </div>

              {/* 100% Real Live Counters from SQL Server MiniWorldRS (R-17) */}
              {direktori && (
                <div className="hero-live-facts" aria-label="Ringkasan kapasitas langsung dari basis data rumah sakit">
                  <div>
                    <div className="live-fact-num">{direktori.ringkasan.total_unit}</div>
                    <div className="live-fact-label">Unit Klinis &amp; Penunjang Aktif</div>
                  </div>
                  <div>
                    <div className="live-fact-num">{direktori.ringkasan.total_dokter}</div>
                    <div className="live-fact-label">Dokter &amp; Tenaga Medis</div>
                  </div>
                  <div>
                    <div className="live-fact-num">
                      {direktori.ringkasan.bed_kosong}/{direktori.ringkasan.total_bed}
                    </div>
                    <div className="live-fact-label">Tempat Tidur Tersedia</div>
                  </div>
                  <div>
                    <div className="live-fact-num">{jadwalList.length}</div>
                    <div className="live-fact-label">Sesi Poliklinik Terjadwal</div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: UCSF-style Task-First Patient Entry Panel */}
            <div className="hero-finder-panel">
              <div className="finder-tabs" role="tablist" aria-label="Akses cepat layanan pasien">
                <button
                  type="button"
                  role="tab"
                  className="finder-tab"
                  aria-selected={finderTab === 'dokter'}
                  onClick={() => setFinderTab('dokter')}
                >
                  Cari Dokter &amp; Poli
                </button>
                <button
                  type="button"
                  role="tab"
                  className="finder-tab"
                  aria-selected={finderTab === 'cek'}
                  onClick={() => setFinderTab('cek')}
                >
                  Cek RM &amp; Antrean
                </button>
              </div>

              {finderTab === 'dokter' ? (
                <form onSubmit={handleQuickSearchSubmit}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="hero-doc-search">
                      Nama Dokter atau Spesialisasi
                    </label>
                    <input
                      id="hero-doc-search"
                      type="text"
                      className="field-input"
                      placeholder="Contoh: Penyakit Dalam, Jantung, Anak, Bedah..."
                      value={quickDoctorQuery}
                      onChange={(e) => setQuickDoctorQuery(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="hero-unit-select">
                      Unit Poliklinik / Instalasi
                    </label>
                    <select
                      id="hero-unit-select"
                      className="field-select"
                      value={quickUnitId}
                      onChange={(e) => setQuickUnitId(e.target.value)}
                    >
                      <option value="">Semua Unit Pelayanan</option>
                      {(direktori?.unit_pelayanan ?? []).map((u) => (
                        <option key={u.unit_id} value={u.unit_id}>
                          {u.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-navy" style={{ width: '100%' }}>
                    Tampilkan Dokter &amp; Jadwal Praktik
                  </button>
                </form>
              ) : (
                <div>
                  <form onSubmit={handleCekPasien}>
                    <div className="field-group">
                      <label className="field-label" htmlFor="cek-mode-select">
                        Periksa Status Rekam Medis Pasien
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '0.5rem' }}>
                        <select
                          id="cek-mode-select"
                          aria-label="Metode pencarian pasien"
                          className="field-select"
                          value={cekMode}
                          onChange={(e) => {
                            setCekMode(e.target.value as 'nik' | 'no_rm');
                            setCekInput('');
                            setCekResult(null);
                            setCekError(null);
                          }}
                        >
                          <option value="nik">NIK (16 digit)</option>
                          <option value="no_rm">No. RM</option>
                        </select>
                        <input
                          type="text"
                          aria-label="Nomor identitas atau nomor rekam medis"
                          className="field-input"
                          placeholder={cekMode === 'nik' ? 'Masukkan 16 digit NIK' : 'Contoh: 000001'}
                          value={cekInput}
                          onChange={(e) =>
                            setCekInput(cekMode === 'nik' ? sanitizeNikInput(e.target.value) : e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={cekLoading}>
                      {cekLoading ? 'Memeriksa Basis Data...' : 'Periksa Status Pasien'}
                    </button>
                  </form>

                  {cekError && (
                    <div className="banner-alert banner-error" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
                      {cekError}
                    </div>
                  )}

                  {cekResult && (
                    <div
                      className={`banner-alert ${cekResult.terdaftar ? 'banner-ok' : 'banner-warn'}`}
                      style={{ marginTop: '0.85rem', marginBottom: 0 }}
                    >
                      {cekResult.terdaftar ? (
                        <div>
                          <strong>Terdaftar: {String(cekResult.nama ?? '')}</strong> (No. RM:{' '}
                          <span className="tabular-nums">{String(cekResult.no_rm ?? '-')}</span>)
                          <div style={{ marginTop: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() => {
                                if (typeof cekResult.nik === 'string') setRsvNik(cekResult.nik);
                                if (typeof cekResult.nama === 'string') setRsvNama(cekResult.nama);
                                if (typeof cekResult.no_telepon === 'string')
                                  setRsvHp(sanitizePhoneInput(cekResult.no_telepon));
                                document.getElementById('jadwal-reservasi')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                            >
                              Lanjut Daftar Poliklinik
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span>
                          Data belum ditemukan di rekam medis. Anda dapat langsung mendaftar sebagai pasien baru pada formulir reservasi di bawah.
                        </span>
                      )}
                    </div>
                  )}

                  <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    <strong>Antrean Rawat Jalan Hari Ini:</strong>{' '}
                    <span className="tabular-nums">{antreanHariIni.length}</span> pasien sedang menunggu panggilan poliklinik.
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {errorMain && (
          <div className="container-wide" style={{ paddingTop: '2rem' }}>
            <StatePanel
              kind="error"
              title="Koneksi ke Server Rumah Sakit Terkendala"
              description={errorMain}
              onRetry={loadAllPublicData}
            />
          </div>
        )}

        {/* Section 01: Clinical Units, Emergency & Diagnostic Centers */}
        <section id="poliklinik-unit" className="section-block">
          <div className="container-wide">
            <div className="section-header-split">
              <div className="meridian-rule">
                <span className="section-index">01 / Pusat Layanan Klinis</span>
                <h2 className="section-title">Instalasi Gawat Darurat, Poliklinik &amp; Penunjang</h2>
              </div>
              <p className="section-desc">
                Seluruh unit pelayanan di bawah ini ditarik secara langsung dari master fasilitas rumah sakit beserta ketersediaan ruangan dan cakupan tindakan medis aktif.
              </p>
            </div>

            {loadingMain ? (
              <StatePanel kind="loading" title="Memuat daftar unit pelayanan dan armada IGD..." />
            ) : !direktori || direktori.unit_pelayanan.length === 0 ? (
              <StatePanel kind="empty" title="Belum ada unit pelayanan aktif yang terdaftar." />
            ) : (
              <div className="departments-layout">
                {/* Left Spotlight: 24-Hour IGD & Ambulance Fleet */}
                <div className="igd-spotlight">
                  <div>
                    <span className="status-tag tag-warn">SIAGA 24 JAM</span>
                    <h3 className="serif-heading" style={{ fontSize: '1.45rem', marginTop: '0.75rem', marginBottom: '0.6rem' }}>
                      Instalasi Gawat Darurat &amp; Evakuasi Medis
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginBottom: '1.1rem' }}>
                      Penanganan kegawatdaruratan medis dengan protokol triase lima level prioritas (P1 Resusitasi hingga P5 Non-Darurat) terhubung langsung ke Kamar Operasi Mayor dan Ruang ICU.
                    </p>

                    <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem', marginBottom: '1rem' }}>
                      <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: '0.5rem' }}>
                        ARMADA AMBULANS TERDAFTAR DI DATABASE
                      </p>
                      {direktori.ambulans.length === 0 ? (
                        <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>Belum ada armada ambulans tercatat.</p>
                      ) : (
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          {direktori.ambulans.map((amb) => (
                            <li
                              key={amb.ambulans_id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: '0.84rem',
                                padding: '0.45rem 0.65rem',
                                background: 'var(--bg-subtle)',
                                borderRadius: '6px'
                              }}
                            >
                              <span>
                                <strong>{amb.plat_nomor}</strong> ({amb.jenis.replace(/_/g, ' ')})
                              </span>
                              <span className={`status-tag ${amb.status === 'SIAP' ? 'tag-ok' : 'tag-warn'}`}>
                                {amb.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <a href={`tel:${rsTelepon}`} className="btn btn-navy" style={{ width: '100%' }}>
                    Hubungi Siaga IGD ({rsTelepon})
                  </a>
                </div>

                {/* Right Grid: Active Hospital Units */}
                <div className="unit-ledger-grid">
                  {direktori.unit_pelayanan.map((u) => (
                    <div key={u.unit_id} className="unit-row-card">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                          <span className="status-tag tag-info">{u.jenis}</span>
                          <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }} className="tabular-nums">
                            Kode: {u.kode}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                          {u.nama}
                        </h3>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border-subtle)' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }} className="tabular-nums">
                          {Number(u.jumlah_ruangan ?? 0)} ruang • {Number(u.jumlah_layanan ?? 0)} layanan
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handlePrefillReservasi({ unitId: u.unit_id, stafId: '' })}
                        >
                          Jadwal Unit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 02: Specialist Doctors Directory */}
        <section id="cari-dokter" className="section-block section-block-alt">
          <div className="container-wide">
            <div className="section-header-split">
              <div className="meridian-rule">
                <span className="section-index">02 / Tenaga Medis</span>
                <h2 className="section-title">Direktori Dokter Spesialis &amp; Klinisi</h2>
              </div>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', width: '100%', maxWidth: '540px' }}>
                <div style={{ flex: '1 1 220px' }}>
                  <label htmlFor="filter-doc-q" className="field-label" style={{ display: 'block', marginBottom: '0.25rem' }}>
                    Cari Nama / Spesialisasi
                  </label>
                  <input
                    id="filter-doc-q"
                    type="text"
                    className="field-input"
                    placeholder="Ketik nama dokter atau poli..."
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                  />
                </div>
                <div style={{ flex: '1 1 200px' }}>
                  <label htmlFor="filter-doc-unit" className="field-label" style={{ display: 'block', marginBottom: '0.25rem' }}>
                    Filter Unit
                  </label>
                  <select
                    id="filter-doc-unit"
                    className="field-select"
                    value={doctorUnitFilter}
                    onChange={(e) => setDoctorUnitFilter(e.target.value)}
                  >
                    <option value="">Semua Unit</option>
                    {(direktori?.unit_pelayanan ?? []).map((u) => (
                      <option key={u.unit_id} value={u.unit_id}>
                        {u.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {loadingMain ? (
              <StatePanel kind="loading" title="Memuat direktori dokter rumah sakit..." />
            ) : filteredDoctors.length === 0 ? (
              <StatePanel
                kind="empty"
                title="Tidak ada dokter yang sesuai dengan filter pencarian"
                description="Ubah kata kunci pencarian atau pilih Semua Unit untuk melihat seluruh tenaga medis."
                actionLabel="Reset Filter Dokter"
                onAction={() => {
                  setDoctorSearch('');
                  setDoctorUnitFilter('');
                }}
              />
            ) : (
              <div className="doctor-directory-grid">
                {filteredDoctors.map((doc) => (
                  <article key={doc.staf_id} className="doctor-card">
                    <div className="avatar-initials" aria-hidden="true">
                      {getStaffInitials(doc.nama)}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                        {doc.nama}
                      </h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--brand-teal)', fontWeight: 600, marginTop: '0.15rem' }}>
                        {doc.spesialisasi_nama || doc.jabatan || doc.profesi_nama}
                      </p>
                      <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                        Unit: <strong>{doc.unit_nama ?? 'Pelayanan Medis Umum'}</strong>
                      </p>
                      {doc.no_sip && (
                        <p style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }} className="tabular-nums">
                          SIP: {doc.no_sip}
                        </p>
                      )}
                    </div>
                    <div className="doctor-card-cta" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                      <span className={`status-tag ${doc.jadwal_aktif_count > 0 ? 'tag-ok' : 'tag-neutral'}`}>
                        {doc.jadwal_aktif_count > 0 ? `${doc.jadwal_aktif_count} Sesi Aktif` : 'Jaga Instalasi'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handlePrefillReservasi({ unitId: doc.unit_id ?? '', stafId: doc.staf_id })}
                      >
                        Pilih Jadwal
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 03: Live Inpatient Bed Availability Board */}
        <section id="kamar-rawat-inap" className="section-block">
          <div className="container-wide">
            <div className="section-header-split">
              <div className="meridian-rule">
                <span className="section-index">03 / Kapasitas Rawat Inap</span>
                <h2 className="section-title">Ketersediaan Tempat Tidur Rawat Inap &amp; Intensif</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
                <div>
                  <label htmlFor="bed-class-filter" className="field-label" style={{ display: 'block', marginBottom: '0.25rem' }}>
                    Kelas Perawatan
                  </label>
                  <select
                    id="bed-class-filter"
                    className="field-select"
                    value={bedKelasFilter}
                    onChange={(e) => setBedKelasFilter(e.target.value)}
                  >
                    <option value="">Semua Kelas Perawatan</option>
                    <option value="VVIP">Paviliun VVIP</option>
                    <option value="VIP">Paviliun VIP</option>
                    <option value="KLS1">Kelas I</option>
                    <option value="KLS2">Kelas II</option>
                    <option value="KLS3">Kelas III</option>
                    <option value="ICU">Intensif ICU</option>
                  </select>
                </div>
                <button type="button" className="btn btn-outline" onClick={loadAllPublicData} disabled={loadingMain}>
                  Segarkan Status Kamar
                </button>
              </div>
            </div>

            {direktori && (
              <div className="bed-summary-strip">
                <div className="metric-tile">
                  <div className="metric-tile-label">Total Kapasitas Tempat Tidur</div>
                  <div className="metric-tile-value">{direktori.ringkasan.total_bed} Bed</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-tile-label">Tersedia Saat Ini (Siap Pakai)</div>
                  <div className="metric-tile-value" style={{ color: 'var(--status-ok)' }}>
                    {direktori.ringkasan.bed_kosong} Bed
                  </div>
                </div>
                <div className="metric-tile">
                  <div className="metric-tile-label">Sedang Terisi Pasien Rawat Inap</div>
                  <div className="metric-tile-value">{direktori.ringkasan.bed_terisi} Bed</div>
                </div>
              </div>
            )}

            {loadingMain ? (
              <StatePanel kind="loading" title="Menghitung okupansi tempat tidur dari basis data..." />
            ) : filteredKamar.length === 0 ? (
              <StatePanel kind="empty" title="Tidak ada data bangsal untuk kelas yang dipilih." />
            ) : (
              <div className="surface-card">
                <>
                  <div style={{ padding: '0.75rem 1.25rem 0' }}>
                    <TableSearch
                      value={bedPubQuery}
                      onChange={setBedPubQuery}
                      placeholder="Cari bangsal, ruangan, kelas, atau status..."
                      ariaLabel="Cari ketersediaan kamar rawat inap"
                    />
                  </div>
                  <div className="table-scroll">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Bangsal / Ruangan</th>
                          <th>Gedung &amp; Lantai</th>
                          <th>Kelas Perawatan</th>
                          <th>Total Bed</th>
                          <th>Tersedia</th>
                          <th>Terisi</th>
                          <th>Status Okupansi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bedTampil.length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center' }}>
                              Tidak ada data yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          bedTampil.map((km) => {
                            const kosong = Number(km.bed_kosong ?? 0);
                            return (
                              <tr key={`${km.ruangan_id}-${km.kelas_id}`}>
                                <td>
                                  <strong>{km.nama_ruangan}</strong>
                                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{km.ruangan_kode}</div>
                                </td>
                                <td>
                                  {km.nama_gedung ?? 'Gedung Utama'} (Lantai {km.lantai})
                                </td>
                                <td>{km.nama_kelas}</td>
                                <td className="tabular-nums">{km.total_bed}</td>
                                <td className="tabular-nums">
                                  <strong>{kosong}</strong>
                                </td>
                                <td className="tabular-nums">{km.bed_terisi}</td>
                                <td>
                                  <span className={`status-tag ${kosong > 0 ? 'tag-ok' : 'tag-danger'}`}>
                                    {kosong > 0 ? `TERSEDIA ${kosong} BED` : 'PENUH'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              </div>
            )}
          </div>
        </section>

        {/* Section 04: Outpatient Schedule & Real DB Online Reservation */}
        <section id="jadwal-reservasi" className="section-block section-block-alt">
          <div className="container-wide">
            <div className="section-header-split">
              <div className="meridian-rule">
                <span className="section-index">04 / Pendaftaran Rawat Jalan</span>
                <h2 className="section-title">Jadwal Praktik Poliklinik &amp; Reservasi Online</h2>
              </div>
              <p className="section-desc">
                Pilih sesi dokter poliklinik yang tersedia, lalu lengkapi identitas pasien untuk memperoleh nomor antrean resmi yang tercatat langsung ke sistem admisi dan rekam medis rumah sakit.
              </p>
            </div>

            <div className="reservation-split">
              {/* Left: Live Schedule Picker */}
              <div className="surface-card" style={{ marginBottom: 0 }}>
                <div className="surface-card-header">
                  <h3 style={{ fontSize: '1.05rem' }}>Daftar Sesi Praktik Aktif</h3>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <select
                      aria-label="Filter jadwal berdasarkan unit"
                      className="field-select"
                      style={{ width: 'auto', minHeight: '38px', padding: '0.35rem 0.65rem' }}
                      value={jadwalUnitFilter}
                      onChange={(e) => {
                        setJadwalUnitFilter(e.target.value);
                        setJadwalStafFilter('');
                      }}
                    >
                      <option value="">Semua Poliklinik</option>
                      {(direktori?.unit_pelayanan ?? []).map((u) => (
                        <option key={u.unit_id} value={u.unit_id}>
                          {u.nama}
                        </option>
                      ))}
                    </select>
                    {jadwalStafFilter && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setJadwalStafFilter('')}
                      >
                        Tampilkan Semua Dokter
                      </button>
                    )}
                  </div>
                </div>

                {loadingMain ? (
                  <div className="surface-card-body">
                    <StatePanel kind="loading" title="Memuat jadwal praktik poliklinik..." />
                  </div>
                ) : filteredJadwal.length === 0 ? (
                  <div className="surface-card-body">
                    <StatePanel
                      kind="empty"
                      title="Tidak ada sesi jadwal aktif pada filter ini"
                      actionLabel="Tampilkan Semua Jadwal"
                      onAction={() => {
                        setJadwalUnitFilter('');
                        setJadwalStafFilter('');
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <div style={{ padding: '0.75rem 1.25rem 0' }}>
                      <TableSearch
                        value={jadwalPubQuery}
                        onChange={setJadwalPubQuery}
                        placeholder="Cari dokter, poliklinik, ruangan, tanggal, atau jam..."
                        ariaLabel="Cari jadwal sesi praktik"
                      />
                    </div>
                    <div className="table-scroll" style={{ maxHeight: '540px', overflowY: 'auto' }}>
                      <table className="clinical-table">
                        <thead>
                          <tr>
                            <th>Tanggal &amp; Jam</th>
                            <th>Dokter &amp; Poliklinik</th>
                            <th>Sisa Kuota</th>
                            <th>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {jadwalTampil.length === 0 ? (
                            <tr>
                              <td colSpan={4} style={{ textAlign: 'center' }}>
                                Tidak ada data yang cocok dengan pencarian.
                              </td>
                            </tr>
                          ) : (
                            jadwalTampil.map((jd) => {
                              const isSelected = jd.jadwal_id === selectedJadwalId;
                              const penuh = Number(jd.sisa_kuota ?? 0) <= 0;
                              return (
                                <tr
                                  key={jd.jadwal_id}
                                  style={isSelected ? { background: 'var(--brand-teal-soft)' } : undefined}
                                >
                                  <td className="tabular-nums">
                                    <strong>{formatTanggalId(String(jd.tanggal))}</strong>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                                      {jd.jam_mulai} s/d {jd.jam_selesai} WIB
                                    </div>
                                  </td>
                                  <td>
                                    <strong>{jd.nama_staf ?? 'Dokter Poliklinik'}</strong>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                                      {jd.nama_unit ?? 'Poliklinik'} {jd.nama_ruangan ? `• ${jd.nama_ruangan}` : ''}
                                    </div>
                                  </td>
                                  <td className="tabular-nums">
                                    <span className={`status-tag ${penuh ? 'tag-danger' : 'tag-ok'}`}>
                                      {penuh ? 'KUOTA PENUH' : `${jd.sisa_kuota}/${jd.kuota_maks} Tersedia`}
                                    </span>
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className={`btn btn-sm ${isSelected ? 'btn-teal' : 'btn-outline'}`}
                                      disabled={penuh}
                                      onClick={() => {
                                        setSelectedJadwalId(jd.jadwal_id);
                                        const matchSvc =
                                          layananList.find((l) => l.unit_id === jd.unit_id) ?? layananList[0];
                                        if (matchSvc) setSelectedLayananId(matchSvc.layanan_id);
                                      }}
                                    >
                                      {isSelected ? 'Terpilih' : 'Pilih Sesi'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              {/* Right: Online Reservation Form */}
              <div className="surface-card" style={{ marginBottom: 0 }}>
                <div className="surface-card-header">
                  <h3 style={{ fontSize: '1.05rem' }}>Formulir Reservasi Pasien</h3>
                </div>
                <div className="surface-card-body">
                  {selectedJadwalObj && (
                    <div
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '6px',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                        marginBottom: '1rem',
                        fontSize: '0.85rem'
                      }}
                    >
                      <div>
                        <strong>Sesi Dipilih:</strong> {selectedJadwalObj.nama_staf ?? 'Dokter Poliklinik'} (
                        {selectedJadwalObj.nama_unit ?? 'Poliklinik'})
                      </div>
                      <div className="tabular-nums" style={{ color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                        {formatTanggalId(String(selectedJadwalObj.tanggal))} • {selectedJadwalObj.jam_mulai} s/d{' '}
                        {selectedJadwalObj.jam_selesai} WIB
                      </div>
                    </div>
                  )}

                  {rsvError && <div className="banner-alert banner-error">{rsvError}</div>}

                  {rsvSuccess && (
                    <div className="banner-alert banner-ok" role="status">
                      <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: '0.25rem' }}>
                        Reservasi Berhasil Tercatat di Sistem Rumah Sakit
                      </div>
                      <div className="tabular-nums">
                        Nomor Antrean: <strong>#{String(rsvSuccess.nomor_antrean ?? '-')}</strong> • Estimasi Pukul{' '}
                        <strong>{String(rsvSuccess.estimasi_jam ?? '-')} WIB</strong> • Tanggal{' '}
                        <strong>{formatTanggalId(String(rsvSuccess.tanggal_antrean ?? ''))}</strong>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleReservasiSubmit}>
                    <div className="field-group">
                      <label className="field-label" htmlFor="rsv-layanan">
                        Jenis Layanan Pemeriksaan *
                      </label>
                      <select
                        id="rsv-layanan"
                        className="field-select"
                        value={selectedLayananId}
                        onChange={(e) => setSelectedLayananId(e.target.value)}
                        required
                      >
                        <option value="">Pilih layanan medis</option>
                        {layananForSelectedUnit.map((l) => (
                          <option key={l.layanan_id} value={l.layanan_id}>
                            {l.nama} ({formatRupiah(l.harga)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="rsv-nik">
                        NIK Pasien (16 digit) *
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                          id="rsv-nik"
                          type="text"
                          inputMode="numeric"
                          className="field-input"
                          placeholder="16 digit NIK sesuai KTP/KK"
                          value={rsvNik}
                          onChange={(e) => setRsvNik(sanitizeNikInput(e.target.value))}
                          required
                        />
                        <button type="button" className="btn btn-outline btn-sm" onClick={handleCekNikReservasi}>
                          Temukan Data
                        </button>
                      </div>
                      <span className="field-hint">
                        Klik Temukan Data bila pernah berobat sebelumnya.
                      </span>
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="rsv-nama">
                          Nama Lengkap Pasien *
                        </label>
                        <input
                          id="rsv-nama"
                          type="text"
                          className="field-input"
                          placeholder="Nama sesuai identitas"
                          value={rsvNama}
                          onChange={(e) => setRsvNama(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label" htmlFor="rsv-jk">
                          Jenis Kelamin *
                        </label>
                        <select
                          id="rsv-jk"
                          className="field-select"
                          value={rsvJk}
                          onChange={(e) => setRsvJk(e.target.value as 'L' | 'P')}
                        >
                          <option value="L">Laki-laki</option>
                          <option value="P">Perempuan</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group">
                        <label className="field-label" htmlFor="rsv-hp">
                          Nomor Telepon Aktif *
                        </label>
                        <input
                          id="rsv-hp"
                          type="tel"
                          inputMode="numeric"
                          className="field-input"
                          placeholder="0812xxxxxxxx"
                          value={rsvHp}
                          onChange={(e) => setRsvHp(sanitizePhoneInput(e.target.value))}
                          required
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label" htmlFor="rsv-bayar">
                          Penjamin Biaya *
                        </label>
                        <select
                          id="rsv-bayar"
                          className="field-select"
                          value={rsvBayar}
                          onChange={(e) => setRsvBayar(e.target.value as 'MANDIRI' | 'BPJS' | 'ASURANSI')}
                        >
                          <option value="MANDIRI">Umum / Mandiri</option>
                          <option value="BPJS">BPJS Kesehatan</option>
                          <option value="ASURANSI">Asuransi Rekanan</option>
                        </select>
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="rsv-email">
                        Email Pengingat Antrean (opsional)
                      </label>
                      <input
                        id="rsv-email"
                        type="email"
                        className="field-input"
                        placeholder="pasien@email.com"
                        value={rsvEmail}
                        onChange={(e) => setRsvEmail(e.target.value)}
                      />
                    </div>

                    <div className="field-group">
                      <label className="field-label" htmlFor="rsv-keluhan">
                        Keluhan Utama Singkat (opsional)
                      </label>
                      <input
                        id="rsv-keluhan"
                        type="text"
                        className="field-input"
                        placeholder="Contoh: Kontrol tekanan darah atau nyeri ulu hati"
                        value={rsvKeluhan}
                        onChange={(e) => setRsvKeluhan(e.target.value)}
                      />
                    </div>

                    <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={rsvLoading}>
                      {rsvLoading ? 'Mendaftarkan Antrean...' : 'Konfirmasi Reservasi Rawat Jalan'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 05: Medical Education Articles from Konten_Publik (Zero Fake Testimonials per R-18) */}
        <section id="edukasi-medis" className="section-block">
          <div className="container-wide">
            <div className="section-header-split">
              <div className="meridian-rule">
                <span className="section-index">05 / Literasi Klinis</span>
                <h2 className="section-title">Panduan &amp; Edukasi Kesehatan Pasien</h2>
              </div>
              <p className="section-desc">
                Informasi persiapan pemeriksaan diagnostik, panduan triase kegawatdaruratan, dan edukasi kesehatan resmi yang dikelola oleh tim medis rumah sakit.
              </p>
            </div>

            {loadingMain ? (
              <StatePanel kind="loading" title="Memuat publikasi edukasi kesehatan..." />
            ) : kontenList.length === 0 ? (
              <StatePanel
                kind="empty"
                title="Belum ada artikel edukasi kesehatan yang diterbitkan"
                description="Artikel edukasi baru dapat diterbitkan oleh administrator rumah sakit melalui modul Konten Publik di SIMRS."
              />
            ) : (
              <div className="articles-ledger">
                {kontenList.map((item) => (
                  <article key={item.konten_id} className="article-entry">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                      <span className="status-tag tag-info">{item.tipe}</span>
                      {item.updated_at && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {formatTanggalId(item.updated_at)}
                        </span>
                      )}
                    </div>
                    <h3 className="serif-heading" style={{ fontSize: '1.3rem', marginBottom: '0.65rem', color: 'var(--ink-primary)' }}>
                      {item.judul}
                    </h3>
                    <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', marginBottom: '1.1rem', lineHeight: 1.6 }}>
                      {item.isi.length > 220 ? `${item.isi.slice(0, 220)}...` : item.isi}
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setActiveArticle(item)}
                    >
                      Baca Panduan Lengkap
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Editorial Campus Footer (3 asymmetric functional blocks per R-05 & R-24) */}
      <footer className="site-footer">
        <div className="container-wide">
          <div className="footer-campus-grid">
            <div>
              <BrandMark subtitle="Rumah Sakit Umum & Pusat Medis Akademik" onDark />
              <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--ink-on-dark-muted)', maxWidth: '46ch' }}>
                {rsAlamat}
              </p>
              <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#FFFFFF' }} className="tabular-nums">
                Sentral Informasi &amp; IGD 24 Jam:{' '}
                <a href={`tel:${rsTelepon}`} style={{ color: '#5EEAD4' }}>
                  {rsTelepon}
                </a>
              </p>
              {direktori?.profil_rs?.nama_direktur && (
                <p style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--ink-on-dark-muted)' }}>
                  Direktur Rumah Sakit: {direktori.profil_rs.nama_direktur}
                </p>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: '1.05rem', color: '#FFFFFF', marginBottom: '0.75rem' }}>
                Gedung &amp; Fasilitas Kampus Medis
              </h2>
              {(direktori?.gedung ?? []).length > 0 ? (
                <ul className="footer-link-list">
                  {(direktori?.gedung ?? []).map((g) => (
                    <li key={g.gedung_id} style={{ fontSize: '0.88rem', color: 'var(--ink-on-dark-muted)', padding: '0.2rem 0' }}>
                      <strong style={{ color: '#FFFFFF' }}>{g.nama}</strong> ({g.jumlah_lantai} Lantai)
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: '0.85rem', color: 'var(--ink-on-dark-muted)' }}>
                  Data gedung dimuat dari master fasilitas rumah sakit.
                </p>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: '1.05rem', color: '#FFFFFF', marginBottom: '0.75rem' }}>
                Akses Layanan Cepat
              </h2>
              <ul className="footer-link-list">
                <li>
                  <a href="#poliklinik-unit">Instalasi Gawat Darurat &amp; Unit</a>
                </li>
                <li>
                  <a href="#cari-dokter">Direktori Dokter Spesialis</a>
                </li>
                <li>
                  <a href="#kamar-rawat-inap">Ketersediaan Tempat Tidur</a>
                </li>
                <li>
                  <a href="#jadwal-reservasi">Reservasi Poliklinik Online</a>
                </li>
                <li>
                  <a href="#edukasi-medis">Panduan Edukasi Pasien</a>
                </li>
              </ul>
            </div>
          </div>

          <div
            style={{
              paddingTop: '1.4rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
              fontSize: '0.82rem',
              color: 'var(--ink-on-dark-muted)'
            }}
          >
            <span>&copy; {new Date().getFullYear()} {rsNama}. Seluruh data terhubung langsung ke basis data SIMRS.</span>
            <button
              type="button"
              className="btn btn-teal btn-sm"
              onClick={() => (isAuthenticated ? onOpenPortal() : onOpenLogin('login'))}
            >
              {isAuthenticated ? 'Masuk ke Portal Aktif' : 'Portal Staf & Pasien'}
            </button>
          </div>
        </div>
      </footer>

      <ModalDialog
        open={activeArticle !== null}
        title={activeArticle?.judul ?? 'Panduan Edukasi Kesehatan'}
        subtitle={activeArticle?.updated_at ? `Diperbarui ${formatTanggalId(activeArticle.updated_at)}` : 'Publikasi Edukasi Medis'}
        onClose={() => setActiveArticle(null)}
      >
        <p style={{ fontSize: '0.96rem', lineHeight: 1.75, color: 'var(--ink-primary)', whiteSpace: 'pre-line' }}>
          {activeArticle?.isi}
        </p>
      </ModalDialog>
    </div>
  );
};
