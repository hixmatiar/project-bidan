import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { HargaLayananLogItem, HargaObatLogItem } from '../../../api/types';
import { NotifyFn } from '../helpers';
import { Pagination } from '../../common/Pagination';

interface RiwayatHargaViewProps {
  notify: NotifyFn;
}

const HISTORY_PAGE_SIZE = 10;

interface PageMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export const RiwayatHargaView: React.FC<RiwayatHargaViewProps> = ({ notify }) => {
  const [hargaLogs, setHargaLogs] = useState<HargaObatLogItem[]>([]);
  const [layananLogs, setLayananLogs] = useState<HargaLayananLogItem[]>([]);
  const [layananError, setLayananError] = useState<string | null>(null);
  const [obatPage, setObatPage] = useState<number>(1);
  const [layananPage, setLayananPage] = useState<number>(1);
  const [obatMeta, setObatMeta] = useState<PageMeta>({ page: 1, limit: HISTORY_PAGE_SIZE, total: 0, total_pages: 1 });
  const [layananMeta, setLayananMeta] = useState<PageMeta>({ page: 1, limit: HISTORY_PAGE_SIZE, total: 0, total_pages: 1 });
  const [showAddHargaModal, setShowAddHargaModal] = useState<boolean>(false);
  const [hargaSaving, setHargaSaving] = useState<boolean>(false);
  const [hargaError, setHargaError] = useState<string | null>(null);
  const [obatOptions, setObatOptions] = useState<Array<{ obat_id: string; nama_obat: string; kategori: string; kode: string }>>([]);
  const [newHargaItem, setNewHargaItem] = useState({
    obat_id: '',
    nama_obat: '',
    kategori: '',
    harga_jual: 0,
    alasan: ''
  });

  const refreshHarga = () => {
    apiClient
      .post('/harga/list', {
        riwayat_obat_page: obatPage,
        riwayat_obat_limit: HISTORY_PAGE_SIZE,
        riwayat_layanan_page: layananPage,
        riwayat_layanan_limit: HISTORY_PAGE_SIZE
      })
      .then((res) => {
        const rawObat = res.data?.data?.obat;
        const rawRiwayatObat = res.data?.data?.riwayat_obat;
        const rawLayanan = res.data?.data?.riwayat_layanan;
        setLayananError(null);
        setLayananLogs(
          Array.isArray(rawLayanan)
            ? rawLayanan.map((item: any) => ({
                harga_layanan_id: String(item.harga_layanan_id ?? ''),
                layanan_id: String(item.layanan_id ?? ''),
                kode: String(item.kode ?? ''),
                nama: String(item.nama ?? 'Layanan'),
                kategori: String(item.kategori || 'Layanan'),
                satuan: String(item.satuan || 'Kali'),
                harga: Number(item.harga || 0),
                berlaku_dari: item.berlaku_dari
                  ? new Date(item.berlaku_dari).toLocaleDateString('id-ID')
                  : '-',
                berlaku_sampai: item.berlaku_sampai
                  ? new Date(item.berlaku_sampai).toLocaleDateString('id-ID')
                  : null,
                diubah_oleh: String(item.diubah_oleh || 'Staf'),
                alasan: String(item.alasan || '-')
              }))
            : []
        );
        const rawLayananMeta = res.data?.data?.riwayat_layanan_meta;
        const layananTotal = Array.isArray(rawLayanan) ? rawLayanan.length : 0;
        setLayananMeta(
          rawLayananMeta
            ? {
                page: Number(rawLayananMeta.page) || layananPage,
                limit: Number(rawLayananMeta.limit) || HISTORY_PAGE_SIZE,
                total: Number(rawLayananMeta.total) || 0,
                total_pages: Number(rawLayananMeta.total_pages) || 1
              }
            : {
                page: layananPage,
                limit: HISTORY_PAGE_SIZE,
                total: layananTotal,
                total_pages: Math.max(1, Math.ceil(layananTotal / HISTORY_PAGE_SIZE))
              }
        );
        if (Array.isArray(rawObat)) {
          const sourceHistory = Array.isArray(rawRiwayatObat)
            ? rawRiwayatObat
            : rawObat.filter((item: any) => item.harga_obat_id);

          const mappedLogs: HargaObatLogItem[] = sourceHistory.map((item: any) => {
            const jual = Number(item.harga_jual || item.harga || 0);
            const beli = Number(item.hpp_beli || item.harga_beli || 0);
            const marginRp = beli > 0 ? jual - beli : 0;
            const marginPersen = beli > 0 ? Math.round((marginRp / beli) * 100) : 0;
            const nd = String(item.nama_dagang || '').trim();
            const ng = String(item.nama_generik || item.nama || 'Obat').trim();
            return {
              harga_obat_id: String(item.harga_obat_id ?? ''),
              obat_id: String(item.obat_id ?? ''),
              kode_obat: String(item.kode ?? item.kode_obat ?? ''),
              nama_obat: nd && nd.toLowerCase() !== ng.toLowerCase() ? `${nd} (${ng})` : ng,
              kategori: String(item.kategori || 'Farmasi'),
              hpp_beli: beli,
              harga_jual: jual,
              margin_rp: marginRp,
              margin_persen: marginPersen,
              berlaku_dari: item.berlaku_dari ? new Date(item.berlaku_dari).toLocaleDateString('id-ID') : '-',
              berlaku_sampai: item.berlaku_sampai ? new Date(item.berlaku_sampai).toLocaleDateString('id-ID') : null,
              diubah_oleh: String(item.diubah_oleh || 'Staf Farmasi'),
              alasan: String(item.alasan || '-')
            };
          });
          setHargaLogs(mappedLogs);
          const rawObatMeta = res.data?.data?.riwayat_obat_meta;
          setObatMeta(
            rawObatMeta
              ? {
                  page: Number(rawObatMeta.page) || obatPage,
                  limit: Number(rawObatMeta.limit) || HISTORY_PAGE_SIZE,
                  total: Number(rawObatMeta.total) || 0,
                  total_pages: Number(rawObatMeta.total_pages) || 1
                }
              : {
                  page: obatPage,
                  limit: HISTORY_PAGE_SIZE,
                  total: mappedLogs.length,
                  total_pages: Math.max(1, Math.ceil(mappedLogs.length / HISTORY_PAGE_SIZE))
                }
          );
        }
      })
      .catch((err) => {
        setLayananError(pesanErrorApi(err, 'Gagal memuat riwayat harga layanan.'));
      });

    apiClient
      .post('/inventaris/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setObatOptions(
            res.data.data
              .filter((o: any) => typeof o.obat_id === 'string' && o.obat_id.length > 0)
              .map((o: any) => {
                const nd = String(o.nama_dagang || '').trim();
                const ng = String(o.nama_generik || 'Obat').trim();
                return {
                  obat_id: String(o.obat_id).trim(),
                  nama_obat: nd && nd.toLowerCase() !== ng.toLowerCase() ? `${nd} (${ng})` : ng,
                  kategori: String(o.kategori || 'OBAT'),
                  kode: String(o.kode || '')
                };
              })
          );
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshHarga();
  }, [obatPage, layananPage]);

  return (
    <>
      <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Daftar &amp; Riwayat Harga Obat</h3>
          </div>
          <button
            type="button"
            onClick={() => { setHargaError(null); setShowAddHargaModal(true); }}
            className="btn btn-primary"
            style={{ fontSize: '0.8125rem', padding: '0.5rem 0.9rem' }}
          >
            Sesuaikan Harga Obat
          </button>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Nama Obat / Alkes</th>
                <th>Kategori</th>
                <th>Harga Jual</th>
                <th>Berlaku Mulai</th>
                <th>Status Tarif</th>
                <th>Keterangan Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {hargaLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                    Belum ada riwayat penyesuaian harga obat.
                  </td>
                </tr>
              ) : (
                hargaLogs.map((h) => (
                  <tr key={h.harga_obat_id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{h.nama_obat}</div>
                      {h.kode_obat && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{h.kode_obat}</div>}
                    </td>
                    <td style={{ color: '#475569' }}>{h.kategori}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700, color: h.berlaku_sampai ? '#64748b' : '#16a34a' }}>
                      Rp {(Number(h.harga_jual) || 0).toLocaleString('id-ID')}
                    </td>
                    <td style={{ color: '#64748b' }}>{h.berlaku_dari}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.18rem 0.55rem',
                          borderRadius: '9999px',
                          background: h.berlaku_sampai ? '#f1f5f9' : '#dcfce7',
                          color: h.berlaku_sampai ? '#475569' : '#166534'
                        }}
                      >
                        {h.berlaku_sampai ? `Berakhir ${h.berlaku_sampai}` : 'Tarif Aktif'}
                      </span>
                    </td>
                    <td style={{ color: '#475569' }}>{h.alasan || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 1rem', borderTop: '1px solid #e2e8f0', fontSize: '0.78rem', color: '#475569', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>Riwayat harga obat: {obatMeta.total} data · Halaman {obatMeta.page} dari {obatMeta.total_pages}</span>
          <Pagination
            currentPage={obatMeta.page}
            totalPages={obatMeta.total_pages}
            onPageChange={setObatPage}
          />
        </div>
      </div>

      <div className="dash-card" style={{ padding: 0, overflow: 'hidden', marginTop: '1rem' }}>
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Riwayat Harga Layanan</h3>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Layanan</th>
                <th>Satuan</th>
                <th>Harga</th>
                <th>Berlaku Mulai</th>
                <th>Status Tarif</th>
                <th>Keterangan Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {layananError ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2.25rem', textAlign: 'center', color: '#b91c1c' }}>
                    {layananError}
                  </td>
                </tr>
              ) : layananLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                    Belum ada riwayat penyesuaian harga layanan.
                  </td>
                </tr>
              ) : (
                layananLogs.map((h) => (
                  <tr key={h.harga_layanan_id || `${h.layanan_id}-${h.berlaku_dari}`}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{h.nama}</div>
                      {h.kode && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{h.kode}</div>}
                    </td>
                    <td style={{ color: '#475569' }}>{h.satuan}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700, color: h.berlaku_sampai ? '#64748b' : '#16a34a' }}>
                      Rp {(Number(h.harga) || 0).toLocaleString('id-ID')}
                    </td>
                    <td style={{ color: '#64748b' }}>{h.berlaku_dari}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.18rem 0.55rem',
                          borderRadius: '9999px',
                          background: h.berlaku_sampai ? '#f1f5f9' : '#dcfce7',
                          color: h.berlaku_sampai ? '#475569' : '#166534'
                        }}
                      >
                        {h.berlaku_sampai ? `Berakhir ${h.berlaku_sampai}` : 'Tarif Aktif'}
                      </span>
                    </td>
                    <td style={{ color: '#475569' }}>{h.alasan || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 1rem', borderTop: '1px solid #e2e8f0', fontSize: '0.78rem', color: '#475569', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>Riwayat harga layanan: {layananMeta.total} data · Halaman {layananMeta.page} dari {layananMeta.total_pages}</span>
          <Pagination
            currentPage={layananMeta.page}
            totalPages={layananMeta.total_pages}
            onPageChange={setLayananPage}
          />
        </div>
      </div>

      {showAddHargaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="dash-card" style={{ maxWidth: '480px', width: '100%' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
              Penyesuaian Harga Jual Obat
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1.15rem' }}>
              Perbarui harga satuan obat untuk perhitungan tagihan pasien.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setHargaError(null);
                if (!newHargaItem.obat_id) {
                  setHargaError('Pilih obat terlebih dahulu.');
                  return;
                }
                if (!Number.isFinite(newHargaItem.harga_jual) || newHargaItem.harga_jual <= 0) {
                  setHargaError('Harga jual harus lebih dari Rp 0.');
                  return;
                }
                if (newHargaItem.alasan.trim().length < 3) {
                  setHargaError('Keterangan minimal 3 karakter.');
                  return;
                }
                setHargaSaving(true);
                try {
                  await apiClient.put(`/harga/OBAT/${newHargaItem.obat_id}`, {
                    harga: newHargaItem.harga_jual,
                    alasan: newHargaItem.alasan.trim(),
                    berlaku_dari: new Date().toISOString().split('T')[0] || undefined
                  });
                  setShowAddHargaModal(false);
                  setNewHargaItem({ obat_id: '', nama_obat: '', kategori: '', harga_jual: 0, alasan: '' });
                  refreshHarga();
                  notify('Harga jual obat berhasil diperbarui.', 'success');
                } catch (err: unknown) {
                  setHargaError(pesanErrorApi(err, 'Gagal menyimpan harga obat.'));
                } finally {
                  setHargaSaving(false);
                }
              }}
            >
              <div style={{ marginBottom: '0.85rem' }}>
                <label className="dash-label">Pilih Obat / Alkes</label>
                <select
                  required
                  className="dash-select"
                  value={newHargaItem.obat_id}
                  onChange={(e) => {
                    const id = e.target.value;
                    const found = obatOptions.find((o) => o.obat_id === id);
                    setNewHargaItem({
                      ...newHargaItem,
                      obat_id: id,
                      nama_obat: found?.nama_obat ?? '',
                      kategori: found?.kategori ?? ''
                    });
                  }}
                >
                  <option value="">-- Pilih Obat --</option>
                  {obatOptions.map((o) => (
                    <option key={o.obat_id} value={o.obat_id}>
                      {o.nama_obat}{o.kode ? ` (${o.kode})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '0.85rem' }}>
                <label className="dash-label">Harga Jual Baru (Rp)</label>
                <input
                  type="number"
                  required
                  min={1}
                  className="dash-input"
                  value={newHargaItem.harga_jual || ''}
                  onChange={(e) => setNewHargaItem({ ...newHargaItem, harga_jual: Number(e.target.value) })}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label className="dash-label">Alasan Penyesuaian</label>
                <textarea
                  rows={2}
                  required
                  className="dash-textarea"
                  placeholder="Contoh: Penyesuaian harga pengadaan distributor"
                  value={newHargaItem.alasan}
                  onChange={(e) => setNewHargaItem({ ...newHargaItem, alasan: e.target.value })}
                />
              </div>

              {hargaError && (
                <div style={{ marginBottom: '0.85rem', padding: '0.65rem 0.85rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', fontSize: '0.8rem', fontWeight: 600 }}>
                  {hargaError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setShowAddHargaModal(false)} className="btn btn-secondary" disabled={hargaSaving}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={hargaSaving}>
                  {hargaSaving ? 'Menyimpan...' : 'Simpan Harga'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default RiwayatHargaView;
