import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { formatSesiJam, formatSesiTanggal, NotifyFn } from '../helpers';

interface EditSesiModalProps {
  sesi: any | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  notify: NotifyFn;
}

export const EditSesiModal: React.FC<EditSesiModalProps> = ({ sesi, open, onClose, onSaved, notify }) => {
  const [editSesiStep, setEditSesiStep] = useState<'form' | 'confirm'>('form');
  const [editSesiForm, setEditSesiForm] = useState({
    tanggal: '',
    jam_mulai: '08:00',
    jam_selesai: '12:00',
    kuota_maks: 15,
    durasi_per_pasien: 20
  });
  const [isSavingEditSesi, setIsSavingEditSesi] = useState(false);

  useEffect(() => {
    if (!open || !sesi) return;
    setEditSesiStep('form');
    setEditSesiForm({
      tanggal: sesi.tanggal ? String(sesi.tanggal).split('T')[0] ?? '' : '',
      jam_mulai: formatSesiJam(sesi.jam_mulai, '08:00'),
      jam_selesai: formatSesiJam(sesi.jam_selesai, '12:00'),
      kuota_maks: Number(sesi.kuota_maks) || 15,
      durasi_per_pasien: Number(sesi.durasi_per_pasien) || 20
    });
  }, [open, sesi]);

  const handleReviewEditSesi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sesi?.jadwal_id) return;
    if (!editSesiForm.tanggal) {
      notify('Tanggal sesi wajib diisi.', 'error');
      return;
    }
    if (editSesiForm.jam_selesai <= editSesiForm.jam_mulai) {
      notify('Jam selesai harus lebih besar dari jam mulai.', 'error');
      return;
    }
    const terisi = Number(sesi.kuota_terisi) || 0;
    if (Number(editSesiForm.kuota_maks) < terisi) {
      notify(`Kuota tidak boleh lebih kecil dari jumlah pasien terisi (${terisi}).`, 'error');
      return;
    }
    if (Number(editSesiForm.durasi_per_pasien) < 5 || Number(editSesiForm.durasi_per_pasien) > 240) {
      notify('Durasi per pasien harus antara 5 sampai 240 menit.', 'error');
      return;
    }
    setEditSesiStep('confirm');
  };

  const handleConfirmEditSesi = async () => {
    if (!sesi?.jadwal_id) return;
    setIsSavingEditSesi(true);
    try {
      await apiClient.patch(`/sesi/${sesi.jadwal_id}`, {
        tanggal: editSesiForm.tanggal,
        jam_mulai: editSesiForm.jam_mulai,
        jam_selesai: editSesiForm.jam_selesai,
        kuota_maks: Number(editSesiForm.kuota_maks),
        durasi_per_pasien: Number(editSesiForm.durasi_per_pasien)
      });
      notify(
        `Sesi ${formatSesiTanggal(editSesiForm.tanggal)} (${editSesiForm.jam_mulai} - ${editSesiForm.jam_selesai} WIB) berhasil diperbarui.`,
        'success'
      );
      onClose();
      await onSaved();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal memperbarui sesi praktik.'), 'error');
    } finally {
      setIsSavingEditSesi(false);
    }
  };

  if (!open || !sesi) return null;

  const terisi = Number(sesi.kuota_terisi) || 0;
  const changes = [
    {
      label: 'Tanggal',
      before: formatSesiTanggal(sesi.tanggal),
      after: formatSesiTanggal(editSesiForm.tanggal)
    },
    {
      label: 'Jam mulai',
      before: `${formatSesiJam(sesi.jam_mulai)} WIB`,
      after: `${editSesiForm.jam_mulai} WIB`
    },
    {
      label: 'Jam selesai',
      before: `${formatSesiJam(sesi.jam_selesai)} WIB`,
      after: `${editSesiForm.jam_selesai} WIB`
    },
    {
      label: 'Kuota maks',
      before: `${Number(sesi.kuota_maks) || 0} pasien`,
      after: `${editSesiForm.kuota_maks} pasien`
    },
    {
      label: 'Durasi per pasien',
      before: `${Number(sesi.durasi_per_pasien) || 0} menit`,
      after: `${editSesiForm.durasi_per_pasien} menit`
    }
  ].filter((item) => item.before !== item.after);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div className="dash-card" style={{ maxWidth: '620px', width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #f1f5f9',
            gap: '1rem'
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
              {editSesiStep === 'form' ? 'Edit Sesi Praktik' : 'Konfirmasi Perubahan Sesi'}
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
              {editSesiStep === 'form'
                ? 'Ubah tanggal, jam, kuota, atau durasi sesi praktik.'
                : 'Periksa kembali perubahan berikut sebelum disimpan.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSavingEditSesi}
            style={{ fontSize: '1.25rem', color: '#64748b', lineHeight: 1 }}
            aria-label="Tutup modal edit sesi"
          >
            &times;
          </button>
        </div>

        {editSesiStep === 'form' ? (
          <form onSubmit={handleReviewEditSesi}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
              <div>
                <label className="dash-label">Tanggal</label>
                <input
                  type="date"
                  required
                  className="dash-input"
                  min={new Date().toISOString().split('T')[0]}
                  value={editSesiForm.tanggal}
                  onChange={(e) => setEditSesiForm({ ...editSesiForm, tanggal: e.target.value })}
                />
              </div>
              <div>
                <label className="dash-label">Jam Mulai</label>
                <input
                  type="time"
                  required
                  className="dash-input"
                  value={editSesiForm.jam_mulai}
                  onChange={(e) => setEditSesiForm({ ...editSesiForm, jam_mulai: e.target.value })}
                />
              </div>
              <div>
                <label className="dash-label">Jam Selesai</label>
                <input
                  type="time"
                  required
                  className="dash-input"
                  value={editSesiForm.jam_selesai}
                  onChange={(e) => setEditSesiForm({ ...editSesiForm, jam_selesai: e.target.value })}
                />
              </div>
              <div>
                <label className="dash-label">Kuota Maks</label>
                <input
                  type="number"
                  required
                  min={Math.max(1, terisi)}
                  max={500}
                  className="dash-input"
                  value={editSesiForm.kuota_maks}
                  onChange={(e) => setEditSesiForm({ ...editSesiForm, kuota_maks: Number(e.target.value) || 1 })}
                />
                {terisi > 0 && (
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.25rem' }}>
                    Sudah terisi {terisi} pasien. Kuota tidak boleh di bawah angka ini.
                  </div>
                )}
              </div>
              <div>
                <label className="dash-label">Durasi (Menit)</label>
                <input
                  type="number"
                  required
                  min={5}
                  max={240}
                  className="dash-input"
                  value={editSesiForm.durasi_per_pasien}
                  onChange={(e) => setEditSesiForm({ ...editSesiForm, durasi_per_pasien: Number(e.target.value) || 20 })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={onClose} className="btn btn-secondary">
                Batal
              </button>
              <button type="submit" className="btn btn-primary">
                Tinjau Perubahan
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0.9rem',
                marginBottom: '1rem'
              }}
            >
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.55rem' }}>
                Sesi: {formatSesiTanggal(sesi.tanggal)} ({formatSesiJam(sesi.jam_mulai)} - {formatSesiJam(sesi.jam_selesai)} WIB)
              </div>
              {changes.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Tidak ada perubahan pada sesi ini.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {changes.map((item) => (
                    <div
                      key={item.label}
                      style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.82rem', color: '#334155' }}
                    >
                      <span style={{ fontWeight: 700, minWidth: '120px' }}>{item.label}</span>
                      <span style={{ color: '#94a3b8', textDecoration: 'line-through' }}>{item.before}</span>
                      <span style={{ color: '#64748b' }}>&rarr;</span>
                      <span style={{ color: '#0f766e', fontWeight: 700 }}>{item.after}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1rem' }}>
              Perubahan akan langsung diterapkan pada jadwal sesi ini dan halaman jadwal publik.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setEditSesiStep('form')}
                disabled={isSavingEditSesi}
                className="btn btn-secondary"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmEditSesi}
                disabled={isSavingEditSesi || changes.length === 0}
                className="btn btn-primary"
              >
                {isSavingEditSesi ? 'Menyimpan...' : 'Ya, Simpan Perubahan'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditSesiModal;
