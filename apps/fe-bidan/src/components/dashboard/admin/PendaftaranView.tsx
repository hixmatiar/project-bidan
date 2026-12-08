import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { normalizeEmail, sanitizePhoneInput, validateEmail, validatePhone } from '../../../utils/validators';
import { GUID_CLIENT_REGEX, MasterLayananRow, NotifyFn } from '../helpers';

interface PendaftaranViewProps {
  notify: NotifyFn;
  onNavigateAntrean: () => void;
}

interface ExistingPasienMatch {
  pasien_id: string;
  no_rm?: string;
  nik: string;
  nama: string;
  jenis_kelamin?: 'L' | 'P' | string;
  tgl_lahir?: string;
  tempat_lahir?: string;
  alamat?: string;
  no_telepon?: string;
  email?: string;
  jenis_pembayaran?: string;
}

export const PendaftaranView: React.FC<PendaftaranViewProps> = ({ notify, onNavigateAntrean }) => {
  const [masterLayananList, setMasterLayananList] = useState<MasterLayananRow[]>([]);
  const [sesiList, setSesiList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<ExistingPasienMatch[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [selectedPasien, setSelectedPasien] = useState<ExistingPasienMatch | null>(null);

  const [walkinForm, setWalkinForm] = useState({
    nik: '',
    nama: '',
    jenis_kelamin: 'P' as 'L' | 'P',
    tgl_lahir: '',
    tempat_lahir: '',
    alamat: '',
    no_telepon: '',
    layanan_id: ''
  });
  const [walkinSesiId, setWalkinSesiId] = useState<string>('');
  const [walkinEmail, setWalkinEmail] = useState<string>('');
  const [phoneError, setPhoneError] = useState<string>('');
  const [emailError, setEmailError] = useState<string>('');
  const [kirimEmailNotif, setKirimEmailNotif] = useState<boolean>(true);
  const [walkinSubmitting, setWalkinSubmitting] = useState<boolean>(false);
  const [walkinError, setWalkinError] = useState<string>('');

  useEffect(() => {
    apiClient
      .post('/layanan/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setMasterLayananList(
            res.data.data
              .filter((l: any) => l.aktif !== false)
              .map((l: any) => ({
                layanan_id: String(l.layanan_id || '').trim(),
                nama: String(l.nama_layanan || l.nama || 'Layanan'),
                harga: Number(l.harga || 0)
              }))
          );
        }
      })
      .catch(() => {});
    apiClient
      .post('/public/sesi/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) setSesiList(res.data.data);
      })
      .catch(() => {});
  }, []);

  const applySelectedPasien = (p: ExistingPasienMatch) => {
    setSelectedPasien(p);
    setSearchResults([]);
    setSearchQuery('');
    setPhoneError('');
    setEmailError('');
    setWalkinForm((prev) => ({
      ...prev,
      nik: String(p.nik || ''),
      nama: String(p.nama || ''),
      jenis_kelamin: String(p.jenis_kelamin || 'P').toUpperCase().startsWith('L') ? 'L' : 'P',
      tgl_lahir: p.tgl_lahir ? (String(p.tgl_lahir).split('T')[0] ?? '') : '',
      tempat_lahir: String(p.tempat_lahir || '-'),
      alamat: String(p.alamat || ''),
      no_telepon: String(p.no_telepon || '')
    }));
    setWalkinEmail(String(p.email || ''));
  };

  const resetSelectedPasien = () => {
    setSelectedPasien(null);
    setPhoneError('');
    setEmailError('');
    setWalkinForm((prev) => ({
      nik: '',
      nama: '',
      jenis_kelamin: 'P',
      tgl_lahir: '',
      tempat_lahir: '',
      alamat: '',
      no_telepon: '',
      layanan_id: prev.layanan_id
    }));
    setWalkinEmail('');
  };

  const handleSearchPasien = async (term: string) => {
    setSearchQuery(term);
    if (term.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      const res = await apiClient.post('/pasien/identitas/list', { q: term.trim(), limit: 8 });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      setSearchResults(rows);
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleNikChange = async (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 16);
    setWalkinForm((prev) => ({ ...prev, nik: clean }));
    if (clean.length === 16 && !selectedPasien) {
      try {
        const res = await apiClient.post('/pasien/identitas/list', { q: clean, limit: 3 });
        const rows: ExistingPasienMatch[] = Array.isArray(res.data?.data) ? res.data.data : [];
        const exact = rows.find((r) => String(r.nik || '').trim() === clean);
        if (exact) {
          applySelectedPasien(exact);
          notify(`Pasien "${exact.nama}" ditemukan.`, 'success');
        }
      } catch {
        // Abaikan error lookup otomatis
      }
    }
  };

  const isLocked = Boolean(selectedPasien);

  return (
    <div className="dash-card" style={{ width: '100%' }}>
      <div style={{ marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
          Formulir Pendaftaran Pasien Loket (Walk-In)
        </h3>
      </div>

      {/* Pencarian Pasien Terdaftar */}
      <div style={{ marginBottom: '1.25rem', padding: '1rem', background: '#f8fafc', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <label className="dash-label" style={{ margin: 0 }}>
            Cari Pasien Terdaftar (NIK / Nama / No. RM)
          </label>
          {selectedPasien && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
              onClick={resetSelectedPasien}
            >
              Reset / Pasien Baru
            </button>
          )}
        </div>

        {selectedPasien ? (
          <div style={{ padding: '0.85rem 1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '0.6rem', color: '#065f46', fontSize: '0.84rem', display: 'grid', gap: '0.3rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px minmax(0, 1fr)', alignItems: 'baseline' }}>
              <strong>Nama</strong>
              <span>:</span>
              <span style={{ fontWeight: 600 }}>{selectedPasien.nama}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px minmax(0, 1fr)', alignItems: 'baseline' }}>
              <strong>NIK</strong>
              <span>:</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedPasien.nik}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px minmax(0, 1fr)', alignItems: 'baseline' }}>
              <strong>No. RM</strong>
              <span>:</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedPasien.no_rm || '-'}</span>
            </div>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="dash-input"
              placeholder="Ketik minimal 3 karakter NIK, nama, atau No. RM..."
              value={searchQuery}
              onChange={(e) => handleSearchPasien(e.target.value)}
            />
            {searchLoading && (
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
                Mencari data pasien...
              </div>
            )}
            {searchResults.length > 0 && (
              <div style={{ marginTop: '0.4rem', border: '1px solid #cbd5e1', borderRadius: '0.6rem', background: '#ffffff', maxHeight: '220px', overflowY: 'auto' }}>
                {searchResults.map((p) => (
                  <button
                    key={p.pasien_id}
                    type="button"
                    onClick={() => applySelectedPasien(p)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.6rem 0.85rem',
                      border: 'none',
                      borderBottom: '1px solid #f1f5f9',
                      background: 'transparent',
                      cursor: 'pointer',
                      fontSize: '0.83rem'
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      NIK: <span style={{ fontFamily: 'monospace' }}>{p.nik}</span> &bull; No. RM: <span style={{ fontFamily: 'monospace' }}>{p.no_rm || '-'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (walkinForm.nik.trim().length !== 16) {
            notify('NIK wajib berjumlah 16 digit angka.', 'error');
            return;
          }
          if (!isLocked) {
            const pErr = validatePhone(walkinForm.no_telepon, true);
            const eErr = walkinEmail.trim() ? validateEmail(walkinEmail, false) : null;
            setPhoneError(pErr || '');
            setEmailError(eErr || '');
            if (pErr) {
              notify(pErr, 'error');
              return;
            }
            if (eErr) {
              notify(eErr, 'error');
              return;
            }
          }

          setWalkinError('');
          setWalkinSubmitting(true);
          try {
            const unitRes = await apiClient.post('/unit-pelayanan/list', {});
            const units: any[] = unitRes.data?.data ?? [];
            const unit = units.find((u) => String(u.nama ?? '').toLowerCase().includes('kia')) ?? units[0];
            if (!unit?.unit_id) {
              notify('Unit pelayanan belum tersedia.', 'error');
              setWalkinSubmitting(false);
              return;
            }

            const payload: Record<string, unknown> = {
              pasien_id: selectedPasien?.pasien_id,
              nik: walkinForm.nik.trim(),
              nama: walkinForm.nama.trim(),
              jenis_kelamin: walkinForm.jenis_kelamin,
              tgl_lahir: walkinForm.tgl_lahir,
              tempat_lahir: walkinForm.tempat_lahir.trim() || '-',
              alamat: walkinForm.alamat.trim(),
              no_telepon: walkinForm.no_telepon.trim(),
              gol_darah: 'O',
              status_pernikahan: 'MENIKAH',
              pekerjaan: 'Lainnya',
              email: kirimEmailNotif && walkinEmail.trim() ? normalizeEmail(walkinEmail) : undefined,
              unit_id: unit.unit_id,
              layanan_id: walkinForm.layanan_id && GUID_CLIENT_REGEX.test(walkinForm.layanan_id) ? walkinForm.layanan_id : undefined,
              jadwal_id: walkinSesiId && GUID_CLIENT_REGEX.test(walkinSesiId) ? walkinSesiId : undefined,
              jenis_kunjungan: 'RAWAT_JALAN'
            };

            const res = await apiClient.post('/pasien/walk-in', payload);

            const noUrut = res.data?.data?.nomor_antrean;
            const labelNo = noUrut ? `A${String(noUrut).padStart(3, '0')}` : 'Baru';
            notify(`Pendaftaran layanan ${walkinForm.nama} berhasil (${labelNo}). Tagihan layanan awal otomatis tercatat.`, 'success');

            setWalkinError('');
            resetSelectedPasien();
            onNavigateAntrean();
          } catch (err) {
            let errMsg = pesanErrorApi(err, 'Gagal mendaftarkan pasien walk-in.');
            const details = (err as { response?: { data?: { error?: { details?: { existing_reservasi?: any } } } } })
              ?.response?.data?.error?.details;
            const existing = details?.existing_reservasi;
            if (existing) {
              const noAnt = existing.nomor_antrean ? `A${String(existing.nomor_antrean).padStart(3, '0')}` : '-';
              errMsg = `${errMsg} (Antrean terdaftar: ${noAnt} | ${existing.tanggal_antrean || '-'} | ${existing.jam_mulai || '-'} - ${existing.jam_selesai || '-'} | Status: ${existing.status || 'MENUNGGU'})`;
            }
            setWalkinError(errMsg);
            notify(errMsg, 'error');
          } finally {
            setWalkinSubmitting(false);
          }
        }}
      >
        {walkinError && (
          <div
            role="alert"
            style={{
              marginBottom: '1rem',
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              fontSize: '0.82rem',
              fontWeight: 600
            }}
          >
            {walkinError}
          </div>
        )}
        <div className="dash-grid-3" style={{ marginBottom: '1rem' }}>
          <div>
            <label className="dash-label">Nomor Induk Kependudukan (NIK) *</label>
            <input
              type="text"
              required
              maxLength={16}
              readOnly={isLocked}
              className="dash-input"
              style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
              placeholder="16 digit NIK sesuai KTP"
              value={walkinForm.nik}
              onChange={(e) => handleNikChange(e.target.value)}
            />
          </div>
          <div>
            <label className="dash-label">Nama Lengkap Pasien *</label>
            <input
              type="text"
              required
              readOnly={isLocked}
              className="dash-input"
              style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
              placeholder="Contoh: Ny. Dewi Lestari"
              value={walkinForm.nama}
              onChange={(e) => setWalkinForm({ ...walkinForm, nama: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">Jenis Kelamin *</label>
            <select
              required
              disabled={isLocked}
              className="dash-select"
              style={isLocked ? { backgroundColor: '#f1f5f9', color: '#475569' } : undefined}
              value={walkinForm.jenis_kelamin}
              onChange={(e) => setWalkinForm({ ...walkinForm, jenis_kelamin: e.target.value as 'L' | 'P' })}
            >
              <option value="P">Perempuan (P)</option>
              <option value="L">Laki-laki (L)</option>
            </select>
          </div>
        </div>

        <div className="dash-grid-3" style={{ marginBottom: '1rem' }}>
          <div>
            <label className="dash-label">Tanggal Lahir *</label>
            <input
              type="date"
              required
              readOnly={isLocked}
              className="dash-input"
              style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
              value={walkinForm.tgl_lahir}
              onChange={(e) => setWalkinForm({ ...walkinForm, tgl_lahir: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">Tempat Lahir</label>
            <input
              type="text"
              readOnly={isLocked}
              className="dash-input"
              style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
              placeholder="Contoh: Jambi"
              value={walkinForm.tempat_lahir}
              onChange={(e) => setWalkinForm({ ...walkinForm, tempat_lahir: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">Nomor Telepon / WhatsApp *</label>
            <input
              type="tel"
              required
              readOnly={isLocked}
              maxLength={13}
              className="dash-input"
              style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
              placeholder="08xxxxxxxxxx (10-13 digit)"
              value={walkinForm.no_telepon}
              onChange={(e) => {
                const sanitized = sanitizePhoneInput(e.target.value);
                setWalkinForm({ ...walkinForm, no_telepon: sanitized });
                setPhoneError(sanitized ? validatePhone(sanitized, true) || '' : '');
              }}
            />
            {phoneError && !isLocked && (
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.73rem', color: '#dc2626', fontWeight: 600 }}>{phoneError}</p>
            )}
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="dash-label">Alamat Domisili *</label>
          <input
            type="text"
            required
            readOnly={isLocked}
            className="dash-input"
            style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
            placeholder="Alamat tempat tinggal saat ini"
            value={walkinForm.alamat}
            onChange={(e) => setWalkinForm({ ...walkinForm, alamat: e.target.value })}
          />
        </div>

        <div className="dash-grid-2" style={{ marginBottom: '1rem' }}>
          <div>
            <label className="dash-label">Pilih Jadwal Sesi Praktik *</label>
            <select
              className="dash-select"
              value={walkinSesiId}
              onChange={(e) => setWalkinSesiId(e.target.value)}
            >
              <option value="">-- Pilih Jadwal Sesi --</option>
              {sesiList.map((s, idx) => {
                const kuotaMaks = Number(s.kuota_maks) || 15;
                const sisa = typeof s.sisa_kuota === 'number' ? s.sisa_kuota : kuotaMaks;
                return (
                  <option key={s.jadwal_id || s.sesi_id || idx} value={s.jadwal_id || s.sesi_id}>
                    {s.tanggal ? `${String(s.tanggal).split('T')[0]} ` : ''}({s.jam_mulai ? String(s.jam_mulai).slice(0, 5) : '08:00'} - {s.jam_selesai ? String(s.jam_selesai).slice(0, 5) : '12:00'} WIB) — Sisa {sisa} kuota
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="dash-label">Layanan Pemeriksaan yang Dituju *</label>
            <select
              required
              className="dash-select"
              value={walkinForm.layanan_id}
              onChange={(e) => setWalkinForm({ ...walkinForm, layanan_id: e.target.value })}
            >
              <option value="">-- Pilih Layanan Medis --</option>
              {masterLayananList.map((l) => (
                <option key={l.layanan_id} value={l.layanan_id}>
                  {l.nama}{l.harga > 0 ? ` — Rp ${l.harga.toLocaleString('id-ID')}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="dash-label">Alamat Email Pasien (Opsional)</label>
          <input
            type="email"
            readOnly={isLocked}
            className="dash-input"
            style={isLocked ? { background: '#f1f5f9', color: '#475569' } : undefined}
            placeholder="Contoh: pasien@email.com / mahasiswa@kampus.ac.id"
            value={walkinEmail}
            onChange={(e) => {
              const val = e.target.value;
              setWalkinEmail(val);
              setEmailError(val.trim() ? validateEmail(val, false) || '' : '');
            }}
          />
          {emailError && !isLocked && (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.73rem', color: '#dc2626', fontWeight: 600 }}>{emailError}</p>
          )}
        </div>

        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            id="kirimEmailNotif"
            checked={kirimEmailNotif}
            onChange={(e) => setKirimEmailNotif(e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
          />
          <label htmlFor="kirimEmailNotif" style={{ fontSize: '0.8125rem', color: '#475569', cursor: 'pointer' }}>
            Simpan email pasien untuk pengingat jadwal kontrol (H-1)
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={walkinSubmitting}
            className="btn btn-primary"
            style={{ padding: '0.75rem 1.75rem', fontWeight: 700 }}
          >
            {walkinSubmitting ? 'Memproses Pendaftaran...' : selectedPasien ? 'Daftarkan Layanan & Terbitkan Antrean' : 'Daftarkan Pasien & Terbitkan Antrean'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PendaftaranView;
