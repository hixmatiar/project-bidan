import React, { useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { NotifyFn } from '../helpers';

interface TambahAlkesModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  notify: NotifyFn;
}

const BENTUK_SEDIAAN = [
  'TABLET',
  'KAPSUL',
  'SERBUK',
  'SIRUP',
  'OBAT TETES',
  'OBAT KUMUR',
  'LARUTAN',
  'SALEP',
  'KRIM',
  'PERALATAN'
];

const SATUAN_ITEM = ['TABLET', 'KAPSUL', 'BUNGKUS', 'BOTOL', 'PCS', 'POT', 'BOX', 'PACK', 'ROL'];

export const TambahAlkesModal: React.FC<TambahAlkesModalProps> = ({ open, onClose, onSaved, notify }) => {
  const [alkesSaving, setAlkesSaving] = useState<boolean>(false);
  const [newAlkesItem, setNewAlkesItem] = useState({
    kode: '',
    nama_generik: '',
    nama_dagang: '',
    kategori_pilihan: 'OBAT_BEBAS',
    kekuatan: '',
    bentuk: 'TABLET',
    satuan: 'TABLET',
    stok_total: 20,
    stok_minimum: 5,
    harga_jual: 5000
  });

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="dash-card" style={{ maxWidth: '540px', width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
          Tambah Obat / Alkes Baru
        </h3>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAlkesSaving(true);
            const pilihan = newAlkesItem.kategori_pilihan;
            const isAlkes = pilihan === 'ALKES';
            const dbKategori = isAlkes ? 'ALKES' : 'OBAT';
            const dbGolongan =
              pilihan === 'ALKES'
                ? 'ALKES'
                : pilihan === 'OBAT_KERAS'
                ? 'KERAS'
                : pilihan === 'OBAT_BEBAS_TERBATAS'
                ? 'BEBAS_TERBATAS'
                : pilihan === 'SUPLEMEN'
                ? 'SUPLEMEN'
                : pilihan === 'VAKSIN'
                ? 'VAKSIN'
                : 'BEBAS';

            const prefix = isAlkes ? 'ALK' : 'OB';
            const kode = (newAlkesItem.kode.trim() || `${prefix}-${Date.now().toString().slice(-5)}`).slice(0, 30);
            const namaGen = newAlkesItem.nama_generik.trim();
            const namaDag = (newAlkesItem.nama_dagang.trim() || namaGen).slice(0, 100);
            const stokAwalVal = Math.max(0, Math.trunc(Number(newAlkesItem.stok_total) || 0));
            const stokMinVal = Math.max(0, Math.trunc(Number(newAlkesItem.stok_minimum) || 0));
            const hargaJualVal = Number(newAlkesItem.harga_jual) || 0;

            if (hargaJualVal <= 0) {
              notify('Harga jual satuan harus lebih dari Rp 0 agar tercatat pada riwayat harga obat.', 'error');
              setAlkesSaving(false);
              return;
            }

            try {
              await apiClient.post('/inventaris', {
                kode,
                nama_generik: namaGen,
                nama_dagang: namaDag,
                kategori: dbKategori,
                golongan: dbGolongan,
                kekuatan: newAlkesItem.kekuatan.trim() || '-',
                bentuk: (newAlkesItem.bentuk.trim() || (isAlkes ? 'PCS' : 'TABLET')).slice(0, 20),
                satuan: (newAlkesItem.satuan.trim() || (isAlkes ? 'PCS' : 'TABLET')).slice(0, 20),
                stok_minimum: stokMinVal,
                stok_awal: stokAwalVal,
                stok_saat_ini: stokAwalVal,
                harga_jual: hargaJualVal,
                alasan_harga: 'Harga awal penambahan item baru'
              });
              await onSaved();
                                  notify(
                `Item "${namaGen}" berhasil ditambahkan (Harga: Rp ${hargaJualVal.toLocaleString('id-ID')}, Stok awal: ${stokAwalVal} ${newAlkesItem.satuan || 'unit'}) dan tercatat di Riwayat Harga Obat.`,
                'success'
              );
              onClose();
              setNewAlkesItem({
                kode: '',
                nama_generik: '',
                nama_dagang: '',
                kategori_pilihan: 'OBAT_BEBAS',
                kekuatan: '',
                bentuk: 'TABLET',
                satuan: 'TABLET',
                stok_total: 20,
                stok_minimum: 5,
                harga_jual: 5000
              });
            } catch (err) {
              notify(pesanErrorApi(err, 'Gagal menambahkan item inventaris.'), 'error');
            } finally {
              setAlkesSaving(false);
            }
          }}
        >
          <div className="dash-grid-2" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Kode Item (Opsional)</label>
              <input
                type="text"
                maxLength={30}
                className="dash-input"
                placeholder="Otomatis jika dikosongkan"
                value={newAlkesItem.kode}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, kode: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Kategori &amp; Golongan *</label>
              <select
                className="dash-select"
                value={newAlkesItem.kategori_pilihan}
                onChange={(e) => {
                  const val = e.target.value;
                  const isAlk = val === 'ALKES';
                  setNewAlkesItem({
                    ...newAlkesItem,
                    kategori_pilihan: val,
                    bentuk: isAlk ? 'PERALATAN' : val === 'VAKSIN' ? 'LARUTAN' : 'TABLET',
                    satuan: isAlk ? 'PCS' : val === 'VAKSIN' ? 'BOTOL' : 'TABLET'
                  });
                }}
              >
                <option value="OBAT_BEBAS">OBAT BEBAS</option>
                <option value="OBAT_BEBAS_TERBATAS">OBAT BEBAS TERBATAS</option>
                <option value="OBAT_KERAS">OBAT KERAS</option>
                <option value="SUPLEMEN">SUPLEMEN / VITAMIN</option>
                <option value="VAKSIN">VAKSIN / IMUNISASI</option>
                <option value="ALKES">ALAT KESEHATAN (ALKES)</option>
              </select>
            </div>
          </div>

          <div className="dash-grid-2" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Nama Generik / Nama Alkes *</label>
              <input
                type="text"
                required
                maxLength={100}
                className="dash-input"
                placeholder="Contoh: Asam Folat / Spuit 3cc"
                value={newAlkesItem.nama_generik}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, nama_generik: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Nama Dagang / Merk (Opsional)</label>
              <input
                type="text"
                maxLength={100}
                className="dash-input"
                placeholder="Contoh: Folavit (kosongkan jika sama)"
                value={newAlkesItem.nama_dagang}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, nama_dagang: e.target.value })}
              />
            </div>
          </div>

          <div className="dash-grid-3" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Kekuatan / Dosis</label>
              <input
                type="text"
                maxLength={50}
                className="dash-input"
                placeholder="Contoh: 400 mcg / 500 mg"
                value={newAlkesItem.kekuatan}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, kekuatan: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Bentuk Sediaan *</label>
              <select
                className="dash-select"
                required
                value={newAlkesItem.bentuk}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, bentuk: e.target.value })}
              >
                {BENTUK_SEDIAAN.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="dash-label">Satuan *</label>
              <select
                className="dash-select"
                required
                value={newAlkesItem.satuan}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, satuan: e.target.value })}
              >
                {SATUAN_ITEM.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="dash-grid-3" style={{ marginBottom: '1.25rem' }}>
            <div>
              <label className="dash-label">Harga Jual Satuan (Rp) *</label>
              <input
                type="number"
                min="1"
                required
                className="dash-input tabular-nums"
                placeholder="Contoh: 5000"
                value={newAlkesItem.harga_jual || ''}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, harga_jual: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
            <div>
              <label className="dash-label">Stok Awal *</label>
              <input
                type="number"
                min="0"
                required
                className="dash-input"
                value={newAlkesItem.stok_total}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, stok_total: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
            <div>
              <label className="dash-label">Batas Minimum *</label>
              <input
                type="number"
                min="0"
                required
                className="dash-input"
                value={newAlkesItem.stok_minimum}
                onChange={(e) => setNewAlkesItem({ ...newAlkesItem, stok_minimum: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" onClick={() => onClose()} className="btn btn-secondary" disabled={alkesSaving}>
              Batal
            </button>
            <button type="submit" disabled={alkesSaving} className="btn btn-primary">
              {alkesSaving ? 'Menyimpan...' : 'Simpan Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TambahAlkesModal;
