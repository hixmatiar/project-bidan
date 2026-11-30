import React, { useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { NotifyFn } from '../helpers';

interface MutasiStokModalProps {
  open: boolean;
  items: any[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  notify: NotifyFn;
}

export const MutasiStokModal: React.FC<MutasiStokModalProps> = ({ open, items, onClose, onSaved, notify }) => {
  const [mutasiSaving, setMutasiSaving] = useState<boolean>(false);
  const [mutasiForm, setMutasiForm] = useState({
    obat_id: '',
    jenis: 'MASUK' as 'MASUK' | 'KELUAR',
    jumlah: 10,
    no_batch: '',
    keterangan: ''
  });

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="dash-card" style={{ maxWidth: '500px', width: '100%' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
          Catat Mutasi Stok
        </h3>
        <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1.15rem' }}>
          Catat penambahan stok masuk atau pengurangan pemakaian item medis.
        </p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!mutasiForm.obat_id) {
              notify('Pilih item obat atau alkes terlebih dahulu.', 'error');
              return;
            }
            setMutasiSaving(true);
            try {
              await apiClient.post(`/inventaris/${mutasiForm.obat_id}/restock`, {
                jumlah: Number(mutasiForm.jumlah),
                jenis: mutasiForm.jenis,
                no_batch: mutasiForm.no_batch || `MUT-${Date.now().toString().slice(-6)}`,
                keterangan: mutasiForm.keterangan || (mutasiForm.jenis === 'MASUK' ? 'Penerimaan stok' : 'Pemakaian tindakan')
              });
              await onSaved();
              notify(`Mutasi stok (${mutasiForm.jenis}) sebanyak ${mutasiForm.jumlah} unit berhasil disimpan.`, 'success');
              onClose();
              setMutasiForm({ obat_id: items[0]?.obat_id || '', jenis: 'MASUK', jumlah: 10, no_batch: '', keterangan: '' });
            } catch (err) {
              notify(pesanErrorApi(err, 'Gagal mencatat mutasi stok.'), 'error');
            } finally {
              setMutasiSaving(false);
            }
          }}
        >
          <div style={{ marginBottom: '0.85rem' }}>
            <label className="dash-label">Pilih Obat / Alkes *</label>
            <select
              required
              className="dash-select"
              value={mutasiForm.obat_id}
              onChange={(e) => setMutasiForm({ ...mutasiForm, obat_id: e.target.value })}
            >
              <option value="">-- Pilih Item --</option>
              {items.map((s) => (
                <option key={s.obat_id || s.kode} value={s.obat_id || s.kode}>
                  {s.kode} — {s.nama} (Stok: {s.stok} {s.satuan})
                </option>
              ))}
            </select>
          </div>

          <div className="dash-grid-2" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Jenis Mutasi *</label>
              <select
                className="dash-select"
                value={mutasiForm.jenis}
                onChange={(e) => setMutasiForm({ ...mutasiForm, jenis: e.target.value as 'MASUK' | 'KELUAR' })}
              >
                <option value="MASUK">Stok Masuk (Penerimaan)</option>
                <option value="KELUAR">Stok Keluar (Pemakaian)</option>
              </select>
            </div>
            <div>
              <label className="dash-label">Jumlah Unit *</label>
              <input
                type="number"
                required
                min={1}
                className="dash-input"
                value={mutasiForm.jumlah}
                onChange={(e) => setMutasiForm({ ...mutasiForm, jumlah: Number(e.target.value) || 1 })}
              />
            </div>
          </div>

          <div style={{ marginBottom: '0.85rem' }}>
            <label className="dash-label">Nomor Batch (Opsional)</label>
            <input
              type="text"
              className="dash-input"
              placeholder="Contoh: LOT-2026-01"
              value={mutasiForm.no_batch}
              onChange={(e) => setMutasiForm({ ...mutasiForm, no_batch: e.target.value })}
            />
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label className="dash-label">Keterangan *</label>
            <textarea
              rows={2}
              required
              className="dash-textarea"
              placeholder="Alasan penambahan atau pemakaian stok..."
              value={mutasiForm.keterangan}
              onChange={(e) => setMutasiForm({ ...mutasiForm, keterangan: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" onClick={() => onClose()} className="btn btn-secondary" disabled={mutasiSaving}>
              Batal
            </button>
            <button type="submit" disabled={mutasiSaving} className="btn btn-primary">
              {mutasiSaving ? 'Menyimpan...' : 'Simpan Mutasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MutasiStokModal;
