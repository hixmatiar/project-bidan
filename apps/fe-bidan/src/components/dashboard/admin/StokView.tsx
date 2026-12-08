import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { mapInventarisRow, NotifyFn } from '../helpers';
import { TambahAlkesModal } from './TambahAlkesModal';
import { MutasiStokModal } from './MutasiStokModal';
import { Pagination } from '../../common/Pagination';

interface StokViewProps {
  notify: NotifyFn;
}

export const StokView: React.FC<StokViewProps> = ({ notify }) => {
  const [stokAlkes, setStokAlkes] = useState<any[]>([]);
  const [resepList, setResepList] = useState<any[]>([]);
  const [resepFilter, setResepFilter] = useState<'SEMUA' | 'BELUM_DISERAHKAN' | 'DISERAHKAN_SEBAGIAN' | 'SUDAH_DISERAHKAN' | 'DITEBUS_LUAR'>('SEMUA');
  const [resepQtyMap, setResepQtyMap] = useState<Record<string, number>>({});
  const [resepBusyKey, setResepBusyKey] = useState<string | null>(null);
  const [stokPage, setStokPage] = useState<number>(1);
  const [showAddAlkesModal, setShowAddAlkesModal] = useState<boolean>(false);
  const [showMutasiStokModal, setShowMutasiStokModal] = useState<boolean>(false);
  const [mutasiForm, setMutasiForm] = useState({
    obat_id: '',
    jenis: 'MASUK' as 'MASUK' | 'KELUAR',
    jumlah: 10,
    no_batch: '',
    keterangan: ''
  });

  const refreshStok = () => {
    apiClient
      .post('/inventaris/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setStokAlkes(res.data.data.map((o: any) => mapInventarisRow(o)));
        }
      })
      .catch(() => {});
  };

  const refreshResep = () => {
    apiClient
      .post('/resep/list', { limit: 100 })
      .then((res) => {
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        setResepList(rows);
        const initQty: Record<string, number> = {};
        for (const r of rows) {
          const sisa = Math.max(0, Number(r.jumlah || 0) - Number(r.qty_diserahkan || 0) - Number(r.qty_ditebus_luar || 0));
          const stok = Math.max(0, Number(r.stok_tersedia || 0));
          initQty[`${r.resep_id}:${r.obat_id}`] = Math.max(0, Math.min(sisa, stok));
        }
        setResepQtyMap(initQty);
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshStok();
    refreshResep();
  }, []);

  const handleProsesResep = async (row: any, aksi: 'SERAHKAN_PMB' | 'TEBUS_LUAR') => {
    const key = `${row.resep_id}:${row.obat_id}`;
    const sisa = Math.max(0, Number(row.jumlah || 0) - Number(row.qty_diserahkan || 0) - Number(row.qty_ditebus_luar || 0));
    if (sisa <= 0) return;
    const qtySerah = Math.max(1, Math.min(sisa, Number(resepQtyMap[key] ?? sisa)));

    setResepBusyKey(key);
    try {
      await apiClient.post(`/resep/${row.resep_id}/pengeluaran`, {
        kunjungan_id: row.kunjungan_id,
        items: [
          aksi === 'SERAHKAN_PMB'
            ? { obat_id: row.obat_id, aksi: 'SERAHKAN_PMB', qty: qtySerah }
            : { obat_id: row.obat_id, aksi: 'TEBUS_LUAR', qty_tebus_luar: sisa }
        ]
      });
      notify(
        aksi === 'SERAHKAN_PMB'
          ? `Penyerahan ${row.nama_obat} (${qtySerah} ${String(row.satuan || 'unit').toLowerCase()}) berhasil. Stok PMB & tagihan kasir diperbarui.`
          : `${row.nama_obat} ditandai ditebus di apotek luar. Stok PMB & tagihan kasir tidak berubah.`,
        'success'
      );
      refreshStok();
      refreshResep();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal memproses penyerahan resep obat.'), 'error');
    } finally {
      setResepBusyKey(null);
    }
  };

  return (
    <>
      <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
              Inventaris Obat &amp; Alat Kesehatan
            </h3>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowAddAlkesModal(true)}
              className="btn btn-primary"
              style={{ fontSize: '0.8125rem', padding: '0.5rem 0.9rem' }}
            >
              Tambah Item Baru
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMutasiStokModal(true);
                if (stokAlkes.length > 0 && !mutasiForm.obat_id) {
                  setMutasiForm((prev) => ({ ...prev, obat_id: stokAlkes[0].obat_id || stokAlkes[0].kode }));
                }
              }}
              className="btn btn-secondary"
              style={{ fontSize: '0.8125rem', padding: '0.5rem 0.9rem' }}
            >
              Catat Mutasi Stok
            </button>
          </div>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Item</th>
                <th>Kategori</th>
                <th>Harga Jual</th>
                <th>Stok Saat Ini</th>
                <th>Batas Minimum</th>
                <th>Satuan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stokAlkes.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                    Belum ada data inventaris obat dan alkes.
                  </td>
                </tr>
              ) : (
                stokAlkes.slice((stokPage - 1) * 10, stokPage * 10).map((s) => (
                  <tr key={s.obat_id || s.kode}>
                    <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)' }}>{s.kode}</td>
                    <td style={{ fontWeight: 600 }}>{s.nama}</td>
                    <td style={{ color: '#475569' }}>
                      {s.golongan && s.golongan !== '-' && s.golongan !== s.kategori
                        ? `${s.kategori} (${s.golongan})`
                        : s.kategori}
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 700, color: '#0f172a' }}>
                      {Number(s.harga_jual) > 0 ? `Rp ${Number(s.harga_jual).toLocaleString('id-ID')}` : 'Rp 0'}
                    </td>
                    <td
                      style={{
                        fontWeight: 800,
                        color: s.status === 'HABIS' ? '#dc2626' : s.status === 'MENIPIS' ? '#b45309' : '#16a34a'
                      }}
                    >
                      {s.stok}
                    </td>
                    <td style={{ color: '#64748b' }}>{s.min}</td>
                    <td style={{ color: '#475569' }}>{s.satuan}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          background:
                            s.status === 'HABIS' ? '#fee2e2' : s.status === 'MENIPIS' ? '#fef3c7' : '#dcfce7',
                          color: s.status === 'HABIS' ? '#991b1b' : s.status === 'MENIPIS' ? '#92400e' : '#166534'
                        }}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={stokPage}
          totalPages={Math.max(1, Math.ceil(stokAlkes.length / 10))}
          onPageChange={setStokPage}
        />
      </div>

      {/* Penyerahan Resep Obat (Terpisah dari Peresepan RME) */}
      <div className="dash-card" style={{ padding: 0, overflow: 'hidden', marginTop: '1.25rem' }}>
        <div style={{ padding: '1.1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              Penyerahan Obat Resep (PMB / Apotek Luar)
            </h3>
            <p style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.15rem' }}>
              Stok inventaris dan tagihan kasir hanya diperbarui untuk obat yang diserahkan oleh PMB.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {(
              [
                { key: 'SEMUA', label: 'Semua' },
                { key: 'BELUM_DISERAHKAN', label: 'Belum Diserahkan' },
                { key: 'DISERAHKAN_SEBAGIAN', label: 'Sebagian' },
                { key: 'SUDAH_DISERAHKAN', label: 'Sudah Diserahkan' },
                { key: 'DITEBUS_LUAR', label: 'Apotek Luar' }
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                className={`btn ${resepFilter === f.key ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.72rem', borderRadius: '6px' }}
                onClick={() => setResepFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Pasien</th>
                <th>Obat Resep</th>
                <th>Diresepkan</th>
                <th>PMB / Luar</th>
                <th>Stok PMB</th>
                <th>Status Penyerahan</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const filtered = resepList.filter((r) =>
                  resepFilter === 'SEMUA' ? true : String(r.item_status_penyerahan || 'BELUM_DISERAHKAN') === resepFilter
                );
                if (filtered.length === 0) {
                  return (
                    <tr>
                      <td colSpan={8} style={{ padding: '1.75rem', textAlign: 'center', color: '#64748b' }}>
                        Belum ada item resep pada kategori ini.
                      </td>
                    </tr>
                  );
                }
                return filtered.slice(0, 20).map((r) => {
                  const key = `${r.resep_id}:${r.obat_id}`;
                  const jml = Number(r.jumlah || 0);
                  const jSerah = Number(r.qty_diserahkan || 0);
                  const jLuar = Number(r.qty_ditebus_luar || 0);
                  const sisa = Math.max(0, jml - jSerah - jLuar);
                  const stok = Math.max(0, Number(r.stok_tersedia || 0));
                  const sat = String(r.satuan || 'unit').toLowerCase();
                  const stItem = String(r.item_status_penyerahan || 'BELUM_DISERAHKAN');
                  const busy = resepBusyKey === key;
                  return (
                    <tr key={key}>
                      <td style={{ whiteSpace: 'nowrap', color: '#64748b' }}>{r.tanggal || '-'}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.nama_pasien || 'Pasien'}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{r.no_rm || '-'}</div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.nama_obat}</td>
                      <td className="tabular-nums">{jml} {sat}</td>
                      <td className="tabular-nums" style={{ fontSize: '0.76rem' }}>
                        {jSerah} PMB / {jLuar} Luar
                      </td>
                      <td className="tabular-nums" style={{ fontWeight: 700, color: stok <= 0 ? '#dc2626' : '#047857' }}>
                        {stok} {sat}
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.18rem 0.5rem',
                            borderRadius: '6px',
                            background:
                              stItem === 'SUDAH_DISERAHKAN'
                                ? '#dcfce7'
                                : stItem === 'DISERAHKAN_SEBAGIAN'
                                ? '#fef3c7'
                                : stItem === 'DITEBUS_LUAR'
                                ? '#dbeafe'
                                : '#f1f5f9',
                            color:
                              stItem === 'SUDAH_DISERAHKAN'
                                ? '#166534'
                                : stItem === 'DISERAHKAN_SEBAGIAN'
                                ? '#92400e'
                                : stItem === 'DITEBUS_LUAR'
                                ? '#1e40af'
                                : '#475569'
                          }}
                        >
                          {stItem === 'SUDAH_DISERAHKAN'
                            ? 'Sudah Diserahkan'
                            : stItem === 'DISERAHKAN_SEBAGIAN'
                            ? 'Diserahkan Sebagian'
                            : stItem === 'DITEBUS_LUAR'
                            ? 'Ditebus Apotek Luar'
                            : 'Belum Diserahkan'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {sisa > 0 ? (
                          <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                            {stok > 0 && (
                              <>
                                <input
                                  type="number"
                                  min={1}
                                  max={Math.min(sisa, stok)}
                                  value={resepQtyMap[key] ?? Math.min(sisa, stok)}
                                  onChange={(e) =>
                                    setResepQtyMap((prev) => ({
                                      ...prev,
                                      [key]: Math.max(1, Math.min(Math.min(sisa, stok), Number(e.target.value) || 1))
                                    }))
                                  }
                                  className="dash-input tabular-nums"
                                  style={{ width: '58px', padding: '0.25rem 0.35rem', fontSize: '0.74rem' }}
                                />
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleProsesResep(r, 'SERAHKAN_PMB')}
                                  className="btn btn-primary"
                                  style={{ padding: '0.28rem 0.6rem', fontSize: '0.72rem', borderRadius: '6px' }}
                                >
                                  {busy ? '...' : 'Serahkan PMB'}
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleProsesResep(r, 'TEBUS_LUAR')}
                              className="btn btn-secondary"
                              style={{ padding: '0.28rem 0.6rem', fontSize: '0.72rem', borderRadius: '6px' }}
                            >
                              {stok > 0 ? 'Sisa Luar' : 'Apotek Luar'}
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.74rem', color: '#64748b' }}>Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      <TambahAlkesModal
        open={showAddAlkesModal}
        onClose={() => setShowAddAlkesModal(false)}
        onSaved={refreshStok}
        notify={notify}
      />
      <MutasiStokModal
        open={showMutasiStokModal}
        items={stokAlkes}
        onClose={() => setShowMutasiStokModal(false)}
        onSaved={refreshStok}
        notify={notify}
      />
    </>
  );
};

export default StokView;
