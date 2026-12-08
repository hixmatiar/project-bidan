import React from 'react';
import { formatKategoriObat, todayIsoWib } from '../helpers';

interface RmeObatSelectedItem {
  obat_id: string;
  nama: string;
  qty: number;
  harga_satuan: number;
  satuan?: string;
  kategori?: string;
  golongan?: string;
  stok_tersedia?: number;
  ketersediaan_status?: 'CUKUP' | 'SEBAGIAN' | 'TIDAK_TERSEDIA';
  pesan_ketersediaan?: string;
}

interface RmeResepPanelProps {
  rmeForm: any;
  setRmeForm: React.Dispatch<React.SetStateAction<any>>;
  rmeObatItems: RmeObatSelectedItem[];
  setRmeObatItems: React.Dispatch<React.SetStateAction<any[]>>;
  masterObatList: Array<{
    obat_id: string;
    nama_generik: string;
    harga_jual: number;
    satuan?: string;
    kategori?: string;
    golongan?: string;
    stok_saat_ini?: number;
  }>;
  rmePickObatId: string;
  setRmePickObatId: (v: string) => void;
  rmePickObatQty: number;
  setRmePickObatQty: (v: number) => void;
  handleAddRmeObat: () => void | Promise<void>;
  resepStockFeedback?: {
    type: 'success' | 'warning' | 'info';
    message: string;
  } | null;
  checkingStock?: boolean;
}

export const RmeResepPanel: React.FC<RmeResepPanelProps> = ({
  rmeForm,
  setRmeForm,
  rmeObatItems,
  setRmeObatItems,
  masterObatList,
  rmePickObatId,
  setRmePickObatId,
  rmePickObatQty,
  setRmePickObatQty,
  handleAddRmeObat,
  resepStockFeedback = null,
  checkingStock = false
}) => (
  <div className="rme-section-box">
    <div className="rme-section-header">
      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
        3. Resep Obat, Protokol Kebidanan &amp; Jadwal Kontrol
      </div>
      <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
        Pilih obat, protokol tambahan, dan jadwal kontrol ulang
      </span>
    </div>

    {/* Kotak Khusus Resep */}
    <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.6rem' }}>
        Resep
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
        <select
          className="dash-select"
          style={{ flex: '1 1 240px', padding: '0.48rem 2.25rem 0.48rem 0.7rem', fontSize: '0.82rem', backgroundColor: '#ffffff' }}
          value={rmePickObatId}
          onChange={(e) => setRmePickObatId(e.target.value)}
        >
          <option value="">-- Pilih Obat / Vitamin / Alat Kesehatan (Opsional) --</option>
          {masterObatList.map((o) => {
            const satuanOpt = (o.satuan || 'unit').toLowerCase();
            const stokOpt = o.stok_saat_ini !== undefined ? Number(o.stok_saat_ini) : undefined;
            return (
              <option key={o.obat_id} value={o.obat_id}>
                {o.nama_generik}
                {stokOpt !== undefined ? ` — Stok PMB: ${stokOpt} ${satuanOpt}` : ''}
                {o.harga_jual > 0 ? ` — Rp ${o.harga_jual.toLocaleString('id-ID')}` : ''}
              </option>
            );
          })}
        </select>
        <input
          type="number"
          min="1"
          className="dash-input tabular-nums"
          style={{ width: '84px', padding: '0.48rem 0.6rem', fontSize: '0.82rem', background: '#ffffff' }}
          placeholder="Jumlah"
          value={rmePickObatQty}
          onChange={(e) => setRmePickObatQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
        />
        <button
          type="button"
          disabled={!rmePickObatId || checkingStock}
          onClick={handleAddRmeObat}
          className="btn btn-secondary"
          style={{ padding: '0.48rem 0.95rem', fontSize: '0.8rem', borderRadius: '8px', background: '#ffffff' }}
        >
          {checkingStock ? 'Memeriksa...' : 'Tambah Obat'}
        </button>
      </div>

      {resepStockFeedback && (
        <div
          role="status"
          style={{
            marginTop: '0.65rem',
            padding: '0.6rem 0.85rem',
            borderRadius: '8px',
            fontSize: '0.79rem',
            fontWeight: 600,
            background:
              resepStockFeedback.type === 'success'
                ? '#ecfdf5'
                : resepStockFeedback.type === 'warning'
                ? '#fffbeb'
                : '#eff6ff',
            border: `1px solid ${
              resepStockFeedback.type === 'success'
                ? '#a7f3d0'
                : resepStockFeedback.type === 'warning'
                ? '#fde68a'
                : '#bfdbfe'
            }`,
            color:
              resepStockFeedback.type === 'success'
                ? '#065f46'
                : resepStockFeedback.type === 'warning'
                ? '#92400e'
                : '#1e40af'
          }}
        >
          {resepStockFeedback.message}
        </div>
      )}

      {rmeObatItems.length > 0 && (
        <div style={{ marginTop: '0.75rem', display: 'grid', gap: '0.45rem' }}>
          {rmeObatItems.map((item) => {
            const master = masterObatList.find((m) => m.obat_id === item.obat_id);
            const satuanLabel = (item.satuan || master?.satuan || 'unit').toLowerCase();
            const kategoriLabel = formatKategoriObat(item.kategori ?? master?.kategori, item.golongan ?? master?.golongan);
            const stokNow = item.stok_tersedia ?? (master?.stok_saat_ini !== undefined ? Number(master.stok_saat_ini) : undefined);
            const statusKind =
              item.ketersediaan_status ??
              (stokNow === undefined
                ? 'CUKUP'
                : stokNow <= 0
                ? 'TIDAK_TERSEDIA'
                : stokNow < item.qty
                ? 'SEBAGIAN'
                : 'CUKUP');
            const badgeStyle =
              statusKind === 'CUKUP'
                ? { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', text: `Tersedia di PMB${stokNow !== undefined ? ` (Stok: ${stokNow} ${satuanLabel})` : ''}` }
                : statusKind === 'SEBAGIAN'
                ? { bg: '#fffbeb', border: '#fde68a', color: '#92400e', text: `Sebagian PMB: ${stokNow ?? 0} ${satuanLabel} • Sisa ${Math.max(0, item.qty - (stokNow ?? 0))} ${satuanLabel} apotek luar` }
                : { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', text: 'Kosong di PMB — Tebus di apotek luar' };
            return (
              <div key={item.obat_id} className="rme-resep-row" style={{ flexWrap: 'wrap', gap: '0.45rem' }}>
                <div className="rme-resep-left">
                  <strong>{item.nama}</strong>{' '}
                  <span style={{ color: '#475569', fontWeight: 500 }}>
                    ({item.qty} {satuanLabel})
                  </span>
                </div>
                <div className="rme-resep-right" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '0.16rem 0.5rem',
                      borderRadius: '6px',
                      background: badgeStyle.bg,
                      border: `1px solid ${badgeStyle.border}`,
                      color: badgeStyle.color
                    }}
                  >
                    {badgeStyle.text}
                  </span>
                  <span className="rme-resep-cat">{kategoriLabel}</span>
                  <button
                    type="button"
                    onClick={() => setRmeObatItems((prev) => prev.filter((x) => x.obat_id !== item.obat_id))}
                    style={{
                      color: '#dc2626',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      lineHeight: 1,
                      padding: '0.1rem 0.25rem'
                    }}
                    aria-label={`Hapus ${item.nama}`}
                  >
                    &times;
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>

    <div className="dash-grid-3" style={{ gap: '0.85rem', marginTop: '0.9rem' }}>
      <div>
        <label className="dash-label" style={{ fontSize: '0.76rem' }}>Protokol Tambahan</label>
        <select
          className="dash-select"
          style={{ padding: '0.48rem 2.25rem 0.48rem 0.65rem', fontSize: '0.82rem' }}
          value={rmeForm.protokol_tambahan}
          onChange={(e) => setRmeForm({ ...rmeForm, protokol_tambahan: e.target.value })}
        >
          <option value="">Tidak Ada</option>
          <option value="Edukasi Tanda Bahaya Kehamilan">Edukasi Tanda Bahaya</option>
          <option value="Inisiasi Menyusu Dini (IMD)">Inisiasi Menyusu Dini (IMD)</option>
          <option value="Injeksi Vitamin K1 (1 mg IM)">Injeksi Vitamin K1</option>
          <option value="Salep Mata Antibiotik Gentamisin">Salep Mata Gentamisin</option>
          <option value="Paket Asuhan BBL Lengkap (IMD, Vit K1, Salep Mata)">Paket BBL Lengkap</option>
        </select>
      </div>
      <div>
        <label className="dash-label" style={{ fontSize: '0.76rem' }}>Catatan Edukasi</label>
        <input
          type="text"
          className="dash-input"
          style={{ padding: '0.48rem 0.65rem', fontSize: '0.82rem' }}
          placeholder="Nutrisi, tanda bahaya, istirahat..."
          value={rmeForm.catatan_edukasi}
          onChange={(e) => setRmeForm({ ...rmeForm, catatan_edukasi: e.target.value })}
        />
      </div>
      <div>
        <label className="dash-label" style={{ fontSize: '0.76rem' }}>Rencana Kontrol Ulang</label>
        <input
          type="date"
          className="dash-input tabular-nums"
          style={{ padding: '0.48rem 0.65rem', fontSize: '0.82rem' }}
          min={todayIsoWib()}
          value={rmeForm.tgl_kontrol_ulang}
          onChange={(e) => setRmeForm({ ...rmeForm, tgl_kontrol_ulang: e.target.value })}
        />
      </div>
    </div>
  </div>
);

export default RmeResepPanel;
