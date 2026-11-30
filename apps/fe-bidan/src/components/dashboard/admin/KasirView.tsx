import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { GUID_CLIENT_REGEX, NotifyFn } from '../helpers';

interface KasirViewProps {
  notify: NotifyFn;
  onOpenCreateBilling: (patientId?: string, patientNama?: string) => void;
  masterLayananList: Array<{ layanan_id: string; nama: string }>;
  masterObatList: Array<{ obat_id: string; nama_generik: string }>;
}

export const KasirView: React.FC<KasirViewProps> = ({ notify, onOpenCreateBilling, masterLayananList, masterObatList }) => {
  const [tagihanList, setTagihanList] = useState<any[]>([]);
  const [tagihanStatusFilter, setTagihanStatusFilter] = useState<'SEMUA' | 'BELUM_LUNAS' | 'LUNAS'>('SEMUA');
  const [tagihanSearch, setTagihanSearch] = useState<string>('');
  const [kasirDrawerTagihan, setKasirDrawerTagihan] = useState<any | null>(null);
  const [kasirDrawerRincian, setKasirDrawerRincian] = useState<any[]>([]);
  const [kasirForm, setKasirForm] = useState({ tagihan_id: '', jumlah: '', metode: 'TUNAI', jenis: 'PELUNASAN' });
  const [kasirSubmitting, setKasirSubmitting] = useState<boolean>(false);
  const [sesiList, setSesiList] = useState<any[]>([]);
  const [rekapMetode, setRekapMetode] = useState<any[]>([]);

  const refreshTagihan = () => {
    apiClient
      .post('/tagihan/list', { limit: 100 })
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) setTagihanList(res.data.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshTagihan();
    apiClient
      .post('/public/sesi/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) setSesiList(res.data.data);
      })
      .catch(() => {});
    apiClient
      .post('/keuangan/rekap/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) setRekapMetode(res.data.data);
      })
      .catch(() => {});
  }, []);

  const unpaidCount = tagihanList.filter((t) => t.status !== 'LUNAS').length;
  const totalInflowKasir = rekapMetode.reduce((acc, item) => acc + (Number(item.total) || 0), 0);
  const totalPiutangBelumLunas = tagihanList
    .filter((t) => t.status !== 'LUNAS')
    .reduce((acc, t) => {
      const tot = Number(t.total_tagihan !== undefined ? t.total_tagihan : t.total || 0);
      const dibayar = Number(t.total_dibayar !== undefined ? t.total_dibayar : t.terbayar || 0);
      const sisa = Number(t.sisa !== undefined ? t.sisa : tot - dibayar);
      return acc + Math.max(0, sisa);
    }, 0);

  const filteredTagihanList = tagihanList.filter((t) => {
    if (tagihanStatusFilter === 'BELUM_LUNAS' && t.status === 'LUNAS') return false;
    if (tagihanStatusFilter === 'LUNAS' && t.status !== 'LUNAS') return false;
    if (tagihanSearch.trim()) {
      const q = tagihanSearch.toLowerCase().trim();
      const noTag = String(t.no_tagihan || `INV-${String(t.tagihan_id).slice(0, 6)}`).toLowerCase();
      const nama = String(t.nama_pasien || '').toLowerCase();
      const rincian = String(t.rincian_item || '').toLowerCase();
      return noTag.includes(q) || nama.includes(q) || rincian.includes(q);
    }
    return true;
  });

  const openKasirDrawer = (tagihan: any) => {
    const tot = Number(tagihan.total_tagihan !== undefined ? tagihan.total_tagihan : tagihan.total || 0);
    const dibayar = Number(tagihan.total_dibayar !== undefined ? tagihan.total_dibayar : tagihan.terbayar || 0);
    const sisaNominal = Math.max(0, Number(tagihan.sisa !== undefined ? tagihan.sisa : tot - dibayar));
    const defaultNominal = sisaNominal > 0 ? sisaNominal : tot > 0 ? tot : 50000;
    setKasirDrawerTagihan(tagihan);
    setKasirDrawerRincian([]);
    setKasirForm({
      tagihan_id: String(tagihan.tagihan_id || '').trim(),
      jumlah: String(defaultNominal),
      metode: 'TUNAI',
      jenis: 'PELUNASAN'
    });
    if (tagihan.kunjungan_id && GUID_CLIENT_REGEX.test(String(tagihan.kunjungan_id).trim())) {
      apiClient
        .post(`/kunjungan/${String(tagihan.kunjungan_id).trim()}/tagihan/detail`, {})
        .then((res) => {
          if (Array.isArray(res.data?.data?.rincian)) {
            setKasirDrawerRincian(res.data.data.rincian);
          }
        })
        .catch(() => {});
    }
  };

  const closeKasirDrawer = () => {
    setKasirDrawerTagihan(null);
    setKasirDrawerRincian([]);
  };

  const handleKasirSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTagihanId = String(kasirForm.tagihan_id || '').trim();
    if (!cleanTagihanId || !GUID_CLIENT_REGEX.test(cleanTagihanId)) {
      notify('Pilih tagihan pasien yang valid terlebih dahulu.', 'error');
      return;
    }
    const jlh = Number(kasirForm.jumlah);
    if (!jlh || jlh <= 0) {
      notify('Nominal pembayaran harus lebih dari Rp 0.', 'error');
      return;
    }
    const rawStaf = sesiList[0]?.staf_id ? String(sesiList[0].staf_id).trim() : '';
    const validKasirStafId = GUID_CLIENT_REGEX.test(rawStaf) ? rawStaf : undefined;

    setKasirSubmitting(true);
    try {
      await apiClient.post(`/tagihan/${cleanTagihanId}/pembayaran`, {
        jumlah: jlh,
        metode: kasirForm.metode,
        jenis: kasirForm.metode === 'BPJS' ? 'PELUNASAN' : kasirForm.jenis,
        ...(validKasirStafId ? { kasir_staf_id: validKasirStafId } : {})
      });
      notify(
        kasirForm.metode === 'BPJS'
          ? `Klaim penuh Penjamin BPJS sebesar Rp ${jlh.toLocaleString('id-ID')} berhasil dikonfirmasi.`
          : `Pembayaran Rp ${jlh.toLocaleString('id-ID')} (${kasirForm.metode}) berhasil dikonfirmasi.`,
        'success'
      );
      setKasirForm({ tagihan_id: '', jumlah: '', metode: 'TUNAI', jenis: 'PELUNASAN' });
      closeKasirDrawer();
      refreshTagihan();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal mencatat pembayaran kasir.'), 'error');
    } finally {
      setKasirSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827' }}>
            Kasir &amp; Tagihan Otomatis
          </h2>
        </div>

        <div className="dash-metric-strip">
          <span>
            <span style={{ color: '#6b7280' }}>Belum Lunas:</span>{' '}
            <strong style={{ color: '#b45309' }}>{unpaidCount} Pasien</strong>
          </span>
          <span className="dash-metric-divider" />
          <span>
            <span style={{ color: '#6b7280' }}>Piutang:</span>{' '}
            <strong style={{ color: '#111827' }}>Rp {totalPiutangBelumLunas.toLocaleString('id-ID')}</strong>
          </span>
          <span className="dash-metric-divider" />
          <span>
            <span style={{ color: '#6b7280' }}>Penerimaan Kasir:</span>{' '}
            <strong style={{ color: '#047857' }}>Rp {totalInflowKasir.toLocaleString('id-ID')}</strong>
          </span>
        </div>
      </div>

      <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            {(
              [
                { key: 'SEMUA', label: `Semua (${tagihanList.length})` },
                { key: 'BELUM_LUNAS', label: `Belum Lunas (${unpaidCount})` },
                { key: 'LUNAS', label: `Lunas (${tagihanList.filter((t) => t.status === 'LUNAS').length})` }
              ] as const
            ).map((st) => (
              <button
                key={st.key}
                type="button"
                className={`btn ${tagihanStatusFilter === st.key ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '7px' }}
                onClick={() => setTagihanStatusFilter(st.key)}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="dash-input"
              placeholder="Cari no. tagihan / nama..."
              value={tagihanSearch}
              onChange={(e) => setTagihanSearch(e.target.value)}
              style={{ width: '210px', padding: '0.38rem 0.65rem', fontSize: '0.78rem' }}
            />
            <button
              type="button"
              onClick={() => onOpenCreateBilling()}
              className="btn btn-secondary"
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem', borderRadius: '7px' }}
            >
              Koreksi Manual
            </button>
            <button
              type="button"
              onClick={refreshTagihan}
              className="btn btn-secondary"
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem', borderRadius: '7px' }}
            >
              Muat Ulang
            </button>
          </div>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>No. Tagihan</th>
                <th>Tanggal</th>
                <th>Pasien</th>
                <th>Rincian Otomatis (Layanan + Obat)</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'right' }}>Dibayar</th>
                <th style={{ textAlign: 'right' }}>Sisa</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTagihanList.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '2.25rem', textAlign: 'center', color: '#6b7280' }}>
                    Belum ada data tagihan pada kategori ini.
                  </td>
                </tr>
              ) : (
                filteredTagihanList.map((tagihan, idx) => {
                  const tot = Number(tagihan.total_tagihan !== undefined ? tagihan.total_tagihan : tagihan.total || 0);
                  const dibayar = Number(tagihan.total_dibayar !== undefined ? tagihan.total_dibayar : tagihan.terbayar || 0);
                  const sisaNominal = Math.max(0, Number(tagihan.sisa !== undefined ? tagihan.sisa : tot - dibayar));
                  const noTag = tagihan.no_tagihan || `INV-${String(tagihan.tagihan_id).slice(0, 6).toUpperCase()}`;
                  return (
                    <tr key={tagihan.tagihan_id || idx}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#111827', whiteSpace: 'nowrap' }}>{noTag}</td>
                      <td style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>
                        {tagihan.tgl_terbit ? new Date(tagihan.tgl_terbit).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                      </td>
                      <td style={{ fontWeight: 600, color: '#111827' }}>{tagihan.nama_pasien || 'Pasien'}</td>
                      <td style={{ color: '#4b5563', maxWidth: '280px', fontSize: '0.78rem' }}>
                        {tagihan.rincian_item || 'Layanan Pemeriksaan'}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        Rp {tot.toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', color: '#059669', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        Rp {dibayar.toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', color: sisaNominal > 0 ? '#dc2626' : '#6b7280', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        Rp {sisaNominal.toLocaleString('id-ID')}
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '0.18rem 0.5rem',
                            borderRadius: '5px',
                            whiteSpace: 'nowrap',
                            border: `1px solid ${tagihan.status === 'LUNAS' ? '#a7f3d0' : '#fde68a'}`,
                            background: tagihan.status === 'LUNAS' ? '#ecfdf5' : '#fffbeb',
                            color: tagihan.status === 'LUNAS' ? '#065f46' : '#92400e'
                          }}
                        >
                          {tagihan.status === 'LUNAS' ? 'LUNAS' : 'BELUM LUNAS'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {tagihan.status !== 'LUNAS' ? (
                          <button
                            type="button"
                            onClick={() => openKasirDrawer(tagihan)}
                            className="btn btn-primary"
                            style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px' }}
                          >
                            Lunasi
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Terverifikasi</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Receipt & Payment Drawer */}
      {kasirDrawerTagihan && (() => {
        const tot = Number(kasirDrawerTagihan.total_tagihan !== undefined ? kasirDrawerTagihan.total_tagihan : kasirDrawerTagihan.total || 0);
        const dibayar = Number(kasirDrawerTagihan.total_dibayar !== undefined ? kasirDrawerTagihan.total_dibayar : kasirDrawerTagihan.terbayar || 0);
        const sisaNominal = Math.max(0, Number(kasirDrawerTagihan.sisa !== undefined ? kasirDrawerTagihan.sisa : tot - dibayar));
        const noTag = kasirDrawerTagihan.no_tagihan || `INV-${String(kasirDrawerTagihan.tagihan_id).slice(0, 6).toUpperCase()}`;

        return (
          <div className="dash-drawer-backdrop" onClick={closeKasirDrawer}>
            <div className="dash-drawer-panel" onClick={(e) => e.stopPropagation()}>
              <form onSubmit={handleKasirSubmit} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '100%', padding: '1.5rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '1rem', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
                    <div>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 700, color: '#111827' }}>
                        {noTag}
                      </div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-primary-dark)', marginTop: '0.15rem' }}>
                        {kasirDrawerTagihan.nama_pasien || 'Pasien'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem' }}>
                        Terbit: {kasirDrawerTagihan.tgl_terbit ? new Date(kasirDrawerTagihan.tgl_terbit).toLocaleDateString('id-ID') : '-'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={closeKasirDrawer}
                      style={{ width: '30px', height: '30px', borderRadius: '6px', background: '#f3f4f6', color: '#4b5563', fontSize: '1.1rem', lineHeight: 1 }}
                      aria-label="Tutup panel pembayaran"
                    >
                      &times;
                    </button>
                  </div>

                  <div style={{ marginBottom: '1.15rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151', marginBottom: '0.4rem' }}>
                      Rincian Layanan &amp; Obat
                    </div>
                    <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0.75rem', fontSize: '0.8rem', color: '#374151' }}>
                      {kasirDrawerRincian.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          {kasirDrawerRincian.map((rItem: any, rIdx: number) => {
                            const layName = masterLayananList.find((l) => l.layanan_id === rItem.layanan_id)?.nama;
                            const obtName = masterObatList.find((o) => o.obat_id === rItem.obat_id)?.nama_generik;
                            const itemName = layName || obtName || 'Item Layanan / Obat';
                            return (
                              <div key={rItem.rincian_id || rIdx} className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                                <span>{itemName} ({rItem.qty || 1}x)</span>
                                <span style={{ fontWeight: 600 }}>Rp {Number(rItem.subtotal || 0).toLocaleString('id-ID')}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div>{kasirDrawerTagihan.rincian_item || 'Layanan Pemeriksaan'}</div>
                      )}
                    </div>
                  </div>

                  <div className="tabular-nums" style={{ borderTop: '1px solid #f3f4f6', borderBottom: '1px solid #e5e7eb', padding: '0.75rem 0', marginBottom: '1.15rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                      <span>Total Tagihan</span>
                      <span>Rp {tot.toLocaleString('id-ID')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                      <span>Sudah Dibayar</span>
                      <span>Rp {dibayar.toLocaleString('id-ID')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#111827', fontSize: '0.9rem', paddingTop: '0.25rem' }}>
                      <span>Sisa Pelunasan</span>
                      <span>Rp {sisaNominal.toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '0.85rem' }}>
                    <label className="dash-label">Metode Pembayaran</label>
                    <select
                      className="dash-select"
                      value={kasirForm.metode}
                      onChange={(e) => {
                        const nextMetode = e.target.value as 'TUNAI' | 'QRIS' | 'TRANSFER' | 'BPJS';
                        if (nextMetode === 'BPJS') {
                          const klaimPenuh = sisaNominal > 0 ? sisaNominal : tot > 0 ? tot : Number(kasirForm.jumlah) || 50000;
                          setKasirForm({
                            ...kasirForm,
                            metode: 'BPJS',
                            jenis: 'PELUNASAN',
                            jumlah: String(klaimPenuh)
                          });
                        } else {
                          setKasirForm({ ...kasirForm, metode: nextMetode });
                        }
                      }}
                    >
                      <option value="TUNAI">Tunai (Cash)</option>
                      <option value="QRIS">QRIS</option>
                      <option value="TRANSFER">Transfer Bank</option>
                      <option value="BPJS">Penjamin BPJS (Klaim Penuh)</option>
                    </select>
                    {kasirForm.metode === 'BPJS' && (
                      <div style={{ marginTop: '0.45rem', padding: '0.5rem 0.65rem', borderRadius: '6px', background: '#f5f3ff', border: '1px solid #ddd6fe', fontSize: '0.75rem', color: '#4c1d95', lineHeight: 1.45 }}>
                        Seluruh rincian layanan &amp; obat pada tagihan ini diklaim penuh melalui Penjamin BPJS Kesehatan.
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: '0.85rem' }}>
                    <label className="dash-label">Jenis Transaksi</label>
                    <select
                      className="dash-select"
                      value={kasirForm.jenis}
                      onChange={(e) => setKasirForm({ ...kasirForm, jenis: e.target.value as any })}
                    >
                      <option value="PELUNASAN">Pelunasan</option>
                      <option value="CICILAN">Cicilan / Bertahap</option>
                      <option value="UANG_MUKA">Uang Muka</option>
                    </select>
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <label className="dash-label">Nominal Dibayar (Rp)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="dash-input tabular-nums"
                      value={kasirForm.jumlah}
                      onChange={(e) => setKasirForm({ ...kasirForm, jumlah: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
                  <button
                    type="button"
                    onClick={closeKasirDrawer}
                    className="btn btn-secondary"
                    style={{ flex: '0 0 auto', padding: '0.65rem 1rem', fontSize: '0.825rem' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={kasirSubmitting}
                    className="btn btn-primary"
                    style={{ flex: 1, padding: '0.65rem 1rem', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    {kasirSubmitting ? 'Memproses...' : 'Konfirmasi Lunas'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default KasirView;
