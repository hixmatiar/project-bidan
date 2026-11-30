import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { GUID_CLIENT_REGEX, MasterLayananRow, NotifyFn } from '../helpers';

interface PendaftaranViewProps {
  notify: NotifyFn;
  onNavigateAntrean: () => void;
}

export const PendaftaranView: React.FC<PendaftaranViewProps> = ({ notify, onNavigateAntrean }) => {
  const [masterLayananList, setMasterLayananList] = useState<MasterLayananRow[]>([]);
  const [sesiList, setSesiList] = useState<any[]>([]);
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
  const [kirimEmailNotif, setKirimEmailNotif] = useState<boolean>(true);
  const [walkinSubmitting, setWalkinSubmitting] = useState<boolean>(false);

  useEffect(() => {
    apiClient
      .post('/layanan/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setMasterLayananList(
            res.data.data.map((l: any) => ({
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

  return (
    <div className="dash-card" style={{ width: '100%' }}>
      <div style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
          Formulir Pendaftaran Pasien Loket (Walk-In)
        </h3>
        <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
          Masukkan identitas pasien dan pilih layanan yang dituju
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (walkinForm.nik.trim().length !== 16) {
            notify('NIK wajib berjumlah 16 digit angka.', 'error');
            return;
          }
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
            const res = await apiClient.post('/pasien/walk-in', {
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
              email: kirimEmailNotif && walkinEmail.trim() ? walkinEmail.trim() : undefined,
              unit_id: unit.unit_id,
              layanan_id: walkinForm.layanan_id && GUID_CLIENT_REGEX.test(walkinForm.layanan_id) ? walkinForm.layanan_id : undefined,
              jadwal_id: walkinSesiId && GUID_CLIENT_REGEX.test(walkinSesiId) ? walkinSesiId : undefined,
              jenis_kunjungan: 'RAWAT_JALAN'
            });

            const noUrut = res.data?.data?.nomor_antrean;
            const labelNo = noUrut ? `A-${String(noUrut).padStart(3, '0')}` : 'Baru';
            notify(`Pendaftaran pasien ${walkinForm.nama} berhasil (${labelNo}). Tagihan layanan awal otomatis tercatat.`, 'success');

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
            onNavigateAntrean();
          } catch (err) {
            notify(pesanErrorApi(err, 'Gagal mendaftarkan pasien walk-in.'), 'error');
          } finally {
            setWalkinSubmitting(false);
          }
        }}
      >
        <div className="dash-grid-3" style={{ marginBottom: '1rem' }}>
          <div>
            <label className="dash-label">Nomor Induk Kependudukan (NIK) *</label>
            <input
              type="text"
              required
              maxLength={16}
              className="dash-input"
              placeholder="16 digit NIK sesuai KTP"
              value={walkinForm.nik}
              onChange={(e) => setWalkinForm({ ...walkinForm, nik: e.target.value.replace(/\D/g, '') })}
            />
          </div>
          <div>
            <label className="dash-label">Nama Lengkap Pasien *</label>
            <input
              type="text"
              required
              className="dash-input"
              placeholder="Contoh: Ny. Dewi Lestari"
              value={walkinForm.nama}
              onChange={(e) => setWalkinForm({ ...walkinForm, nama: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">Jenis Kelamin *</label>
            <select
              required
              className="dash-select"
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
              className="dash-input"
              value={walkinForm.tgl_lahir}
              onChange={(e) => setWalkinForm({ ...walkinForm, tgl_lahir: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">Tempat Lahir</label>
            <input
              type="text"
              className="dash-input"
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
              className="dash-input"
              placeholder="08xxxxxxxxxx"
              value={walkinForm.no_telepon}
              onChange={(e) => setWalkinForm({ ...walkinForm, no_telepon: e.target.value })}
            />
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="dash-label">Alamat Domisili *</label>
          <input
            type="text"
            required
            className="dash-input"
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
            className="dash-input"
            placeholder="Contoh: pasien@email.com"
            value={walkinEmail}
            onChange={(e) => setWalkinEmail(e.target.value)}
          />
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
            {walkinSubmitting ? 'Memproses Pendaftaran...' : 'Daftarkan Pasien & Terbitkan Antrean'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PendaftaranView;
