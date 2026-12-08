import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { formatSesiJam, formatSesiTanggal, NotifyFn } from '../helpers';
import { EditSesiModal } from './EditSesiModal';
import { HapusSesiModal } from './HapusSesiModal';
import { Pagination } from '../../common/Pagination';

interface SesiViewProps {
  notify: NotifyFn;
}

const toLocalDateStr = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface SesiErrors {
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
}

const sesiErrorsKosong = (): SesiErrors => ({ tanggal: '', jamMulai: '', jamSelesai: '' });

const tinggiKontrol: React.CSSProperties = { height: '2.6rem' };

const gayaError: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  top: '100%',
  marginTop: '0.25rem',
  color: '#dc2626',
  fontSize: '0.72rem',
  lineHeight: 1.2,
  whiteSpace: 'nowrap'
};

const jamKeMenit = (jam: string): number => {
  const [h, m] = jam.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const validasiSesi = (tanggal: string, jamMulai: string, jamSelesai: string): SesiErrors => {
  const errors = sesiErrorsKosong();
  const hariIni = toLocalDateStr();

  if (!tanggal || tanggal < hariIni) {
    errors.tanggal = 'Data tanggal sesi tidak valid';
    return errors;
  }

  if (tanggal === hariIni) {
    const sekarang = new Date();
    const menitSekarang = sekarang.getHours() * 60 + sekarang.getMinutes();
    if (!jamMulai || jamKeMenit(jamMulai) < menitSekarang) {
      errors.jamMulai = 'Jam mulai sesi tidak valid';
    }
    if (!jamSelesai || jamKeMenit(jamSelesai) < menitSekarang) {
      errors.jamSelesai = 'Jam selesai sesi tidak valid';
    }
  }

  return errors;
};

export const SesiView: React.FC<SesiViewProps> = ({ notify }) => {
  const [sesiList, setSesiList] = useState<any[]>([]);
  const [sesiPage, setSesiPage] = useState<number>(1);
  const [newSesiForm, setNewSesiForm] = useState({
    tanggal: toLocalDateStr(),
    jam_mulai: '08:00',
    jam_selesai: '12:00',
    kuota_maks: 15,
    durasi_per_pasien: 20
  });
  const [sesiErrors, setSesiErrors] = useState<SesiErrors>(sesiErrorsKosong());
  const [isSavingSesi, setIsSavingSesi] = useState(false);
  const [editSesi, setEditSesi] = useState<any | null>(null);
  const [sesiToDelete, setSesiToDelete] = useState<any | null>(null);
  const [isDeletingSesi, setIsDeletingSesi] = useState(false);

  const refreshSesiList = async () => {
    const res = await apiClient.post('/public/sesi/list', {});
    if (res.data?.data && Array.isArray(res.data.data)) {
      setSesiList(res.data.data);
    }
  };

  useEffect(() => {
    refreshSesiList().catch(() => {});
  }, []);

  const handleCreateSesi = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validasiSesi(newSesiForm.tanggal, newSesiForm.jam_mulai, newSesiForm.jam_selesai);
    if (errors.tanggal || errors.jamMulai || errors.jamSelesai) {
      setSesiErrors(errors);
      return;
    }
    setSesiErrors(sesiErrorsKosong());
    setIsSavingSesi(true);
    try {
      let stafId = sesiList[0]?.staf_id;
      let unitId = sesiList[0]?.unit_id;
      let ruanganId = sesiList[0]?.ruangan_id;

      if (!stafId || !unitId || !ruanganId) {
        const sesiRes = await apiClient.post('/public/sesi/list', { limit: 10 });
        if (sesiRes.data?.data && sesiRes.data.data.length > 0) {
          const first = sesiRes.data.data[0];
          stafId = stafId || first.staf_id;
          unitId = unitId || first.unit_id;
          ruanganId = ruanganId || first.ruangan_id;
        }
      }
      if (!unitId) {
        const unitRes = await apiClient.post('/public/layanan/list', {});
        unitId = unitRes.data?.data?.[0]?.unit_id;
      }

      await apiClient.post('/sesi', {
        tanggal: newSesiForm.tanggal,
        jam_mulai: newSesiForm.jam_mulai,
        jam_selesai: newSesiForm.jam_selesai,
        kuota_maks: Number(newSesiForm.kuota_maks),
        durasi_per_pasien: Number(newSesiForm.durasi_per_pasien),
        staf_id: stafId,
        unit_id: unitId,
        ruangan_id: ruanganId
      });
      notify(`Jadwal sesi ${newSesiForm.tanggal} (${newSesiForm.jam_mulai} - ${newSesiForm.jam_selesai}) berhasil ditambahkan.`, 'success');
      await refreshSesiList();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal menyimpan sesi praktik baru.'), 'error');
    } finally {
      setIsSavingSesi(false);
    }
  };

  const handleUpdateSesiKuota = async (jadwalId: string, newKuota: number) => {
    if (!jadwalId) return;
    try {
      await apiClient.patch(`/sesi/${jadwalId}`, { kuota_maks: newKuota });
      notify(`Kuota sesi diperbarui menjadi ${newKuota} pasien.`, 'success');
      await refreshSesiList();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal memperbarui kuota sesi.'), 'error');
    }
  };

  const openEditSesi = (sesi: any) => {
    if (!sesi?.jadwal_id) return;
    setEditSesi(sesi);
  };

  const handleDeleteSesi = async () => {
    if (!sesiToDelete?.jadwal_id) return;
    setIsDeletingSesi(true);
    try {
      await apiClient.patch(`/sesi/${sesiToDelete.jadwal_id}`, { aktif: false });
      notify(
        `Sesi ${formatSesiTanggal(sesiToDelete.tanggal)} (${formatSesiJam(sesiToDelete.jam_mulai)} - ${formatSesiJam(
          sesiToDelete.jam_selesai
        )} WIB) dihapus dari jadwal.`,
        'success'
      );
      setSesiToDelete(null);
      await refreshSesiList();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal menghapus sesi praktik.'), 'error');
    } finally {
      setIsDeletingSesi(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="dash-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.25rem' }}>
            Tambah Jadwal Sesi Praktik
          </h3>

          <form onSubmit={handleCreateSesi} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem', alignItems: 'flex-end' }}>
            <div style={{ position: 'relative' }}>
              <label className="dash-label">Tanggal</label>
              <input
                type="date"
                required
                min={toLocalDateStr()}
                aria-invalid={Boolean(sesiErrors.tanggal)}
                className="dash-input"
                style={{ ...tinggiKontrol, ...(sesiErrors.tanggal ? { borderColor: '#dc2626' } : {}) }}
                value={newSesiForm.tanggal}
                onChange={(e) => {
                  setNewSesiForm({ ...newSesiForm, tanggal: e.target.value });
                  setSesiErrors({ ...sesiErrors, tanggal: '' });
                }}
              />
              <p aria-live="polite" style={gayaError}>
                {sesiErrors.tanggal}
              </p>
            </div>
            <div style={{ position: 'relative' }}>
              <label className="dash-label">Jam Mulai</label>
              <input
                type="time"
                required
                aria-invalid={Boolean(sesiErrors.jamMulai)}
                className="dash-input"
                style={{ ...tinggiKontrol, ...(sesiErrors.jamMulai ? { borderColor: '#dc2626' } : {}) }}
                value={newSesiForm.jam_mulai}
                onChange={(e) => {
                  setNewSesiForm({ ...newSesiForm, jam_mulai: e.target.value });
                  setSesiErrors({ ...sesiErrors, jamMulai: '' });
                }}
              />
              <p aria-live="polite" style={gayaError}>
                {sesiErrors.jamMulai}
              </p>
            </div>
            <div style={{ position: 'relative' }}>
              <label className="dash-label">Jam Selesai</label>
              <input
                type="time"
                required
                aria-invalid={Boolean(sesiErrors.jamSelesai)}
                className="dash-input"
                style={{ ...tinggiKontrol, ...(sesiErrors.jamSelesai ? { borderColor: '#dc2626' } : {}) }}
                value={newSesiForm.jam_selesai}
                onChange={(e) => {
                  setNewSesiForm({ ...newSesiForm, jam_selesai: e.target.value });
                  setSesiErrors({ ...sesiErrors, jamSelesai: '' });
                }}
              />
              <p aria-live="polite" style={gayaError}>
                {sesiErrors.jamSelesai}
              </p>
            </div>
            <div>
              <label className="dash-label">Kuota Pasien</label>
              <input
                type="number"
                min="1"
                max="100"
                required
                className="dash-input"
                style={tinggiKontrol}
                value={newSesiForm.kuota_maks}
                onChange={(e) => setNewSesiForm({ ...newSesiForm, kuota_maks: Number(e.target.value) || 1 })}
              />
            </div>
            <div>
              <label className="dash-label">Durasi (Menit)</label>
              <input
                type="number"
                min="5"
                max="60"
                required
                className="dash-input"
                style={tinggiKontrol}
                value={newSesiForm.durasi_per_pasien}
                onChange={(e) => setNewSesiForm({ ...newSesiForm, durasi_per_pasien: Number(e.target.value) || 20 })}
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={isSavingSesi}
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.62rem', ...tinggiKontrol }}
              >
                {isSavingSesi ? 'Menyimpan...' : 'Tambah Sesi'}
              </button>
            </div>
          </form>
        </div>

        <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.15rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Daftar Sesi Praktik Aktif</h3>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary-dark)' }}>
              {sesiList.length} Sesi
            </span>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jam Sesi</th>
                  <th>Durasi</th>
                  <th>Kuota Maks</th>
                  <th>Terisi</th>
                  <th>Sisa</th>
                  <th style={{ textAlign: 'right' }}>Sesuaikan Kuota</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sesiList.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                      Belum ada sesi praktik terjadwal
                    </td>
                  </tr>
                ) : (
                  sesiList.slice((sesiPage - 1) * 10, sesiPage * 10).map((sesi, idx) => {
                    const kuotaMaks = Number(sesi.kuota_maks) || 15;
                    const kuotaTerisi = Number(sesi.kuota_terisi) || 0;
                    const sisa = Math.max(0, kuotaMaks - kuotaTerisi);
                    return (
                      <tr key={sesi.jadwal_id || idx}>
                        <td style={{ fontWeight: 600 }}>
                          {sesi.tanggal ? new Date(sesi.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                        </td>
                        <td style={{ color: 'var(--color-primary-dark)', fontWeight: 600 }}>
                          {sesi.jam_mulai ? String(sesi.jam_mulai).slice(0, 5) : '08:00'} - {sesi.jam_selesai ? String(sesi.jam_selesai).slice(0, 5) : '12:00'} WIB
                        </td>
                        <td>{sesi.durasi_per_pasien || 20} mnt</td>
                        <td style={{ fontWeight: 700 }}>{kuotaMaks}</td>
                        <td>{kuotaTerisi}</td>
                        <td style={{ color: sisa > 0 ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{sisa}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => handleUpdateSesiKuota(sesi.jadwal_id, kuotaMaks + 5)}
                              className="btn btn-secondary"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateSesiKuota(sesi.jadwal_id, kuotaMaks + 1)}
                              className="btn btn-secondary"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                            >
                              +1
                            </button>
                            {kuotaMaks > kuotaTerisi && (
                              <button
                                type="button"
                                onClick={() => handleUpdateSesiKuota(sesi.jadwal_id, Math.max(kuotaTerisi, kuotaMaks - 1))}
                                className="btn btn-secondary"
                                style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', color: '#dc2626' }}
                              >
                                -1
                              </button>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => openEditSesi(sesi)}
                              disabled={!sesi.jadwal_id}
                              className="btn btn-secondary"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                              aria-label="Edit sesi praktik"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setSesiToDelete(sesi)}
                              disabled={!sesi.jadwal_id}
                              className="btn btn-secondary"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', color: '#dc2626', borderColor: '#fecaca' }}
                              aria-label="Hapus sesi praktik"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={sesiPage}
            totalPages={Math.max(1, Math.ceil(sesiList.length / 10))}
            onPageChange={setSesiPage}
          />
        </div>
      </div>

      <EditSesiModal
        sesi={editSesi}
        open={Boolean(editSesi)}
        onClose={() => setEditSesi(null)}
        onSaved={refreshSesiList}
        notify={notify}
      />
      <HapusSesiModal
        sesi={sesiToDelete}
        open={Boolean(sesiToDelete)}
        saving={isDeletingSesi}
        onClose={() => setSesiToDelete(null)}
        onConfirm={handleDeleteSesi}
      />
    </>
  );
};

export default SesiView;
