import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { MasterLayananRow, NotifyFn } from '../helpers';
import { RekapPendapatanView } from '../RekapPendapatanView';
import { Pagination } from '../../common/Pagination';

interface KeuanganViewProps {
  notify: NotifyFn;
  onNavigateKasir: () => void;
  masterLayananList: MasterLayananRow[];
}

export const KeuanganView: React.FC<KeuanganViewProps> = ({ notify, onNavigateKasir, masterLayananList }) => {
  const [tagihanList, setTagihanList] = useState<any[]>([]);
  const [rekapMetode, setRekapMetode] = useState<any[]>([]);
  const [metodePage, setMetodePage] = useState<number>(1);
  const [layananPage, setLayananPage] = useState<number>(1);

  const loadData = () => {
    apiClient
      .post('/tagihan/list', { limit: 100 })
      .then((res) => {
        if (Array.isArray(res.data?.data)) setTagihanList(res.data.data);
      })
      .catch(() => notify('Gagal memuat tagihan.', 'error'));

    apiClient
      .post('/keuangan/rekap/list', {})
      .then((res) => {
        if (Array.isArray(res.data?.data)) setRekapMetode(res.data.data);
      })
      .catch(() => notify('Gagal memuat rekap keuangan.', 'error'));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unpaidCount = tagihanList.filter((t) => t.status !== 'LUNAS').length;
  const totalInflowKasir = rekapMetode.reduce((acc, item) => acc + (Number(item.total) || 0), 0);
  const totalTransaksiKasir = rekapMetode.reduce((acc, item) => acc + (Number(item.jumlah_transaksi) || 0), 0);
  const totalNilaiTagihan = tagihanList.reduce(
    (acc, t) => acc + Number(t.total_tagihan !== undefined ? t.total_tagihan : t.total || 0),
    0
  );
  const totalPiutangBelumLunas = tagihanList
    .filter((t) => t.status !== 'LUNAS')
    .reduce((acc, t) => {
      const tot = Number(t.total_tagihan !== undefined ? t.total_tagihan : t.total || 0);
      const dibayar = Number(t.total_dibayar !== undefined ? t.total_dibayar : t.terbayar || 0);
      const sisa = Number(t.sisa !== undefined ? t.sisa : tot - dibayar);
      return acc + Math.max(0, sisa);
    }, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
    <RekapPendapatanView
      readOnly={false}
      onNavigateKasir={onNavigateKasir}
    />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
      <div>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
          Rekapitulasi Penerimaan &amp; Layanan
        </h3>
      </div>
      <button
        type="button"
        onClick={loadData}
        className="btn btn-secondary"
        style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
      >
        Muat Ulang Data
      </button>
    </div>

    <div className="dash-grid-4">
      <div className="dash-card">
        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Penerimaan Kasir</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#16a34a', marginTop: '0.25rem' }}>
          Rp {totalInflowKasir.toLocaleString('id-ID')}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>Pembayaran diterima</div>
      </div>
      <div className="dash-card">
        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Belum Lunas (Piutang)</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#d97706', marginTop: '0.25rem' }}>
          Rp {totalPiutangBelumLunas.toLocaleString('id-ID')}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>{unpaidCount} Tagihan menunggu</div>
      </div>
      <div className="dash-card">
        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Nilai Tagihan</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}>
          Rp {totalNilaiTagihan.toLocaleString('id-ID')}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>{tagihanList.length} Berkas tagihan</div>
      </div>
      <div className="dash-card">
        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Frekuensi Pembayaran</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-primary-dark)', marginTop: '0.25rem' }}>
          {totalTransaksiKasir} Transaksi
        </div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>Seluruh metode bayar</div>
      </div>
    </div>

    {/* Tabel 1: Penerimaan Kasir per Metode Pembayaran (4 Kolom Bersih) */}
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.15rem 1.25rem', borderBottom: '1px solid #e2e8f0' }}>
        <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
          Rekapitulasi Penerimaan Kasir per Metode Pembayaran
        </h4>
      </div>
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Metode Pembayaran</th>
              <th>Jumlah Transaksi</th>
              <th style={{ textAlign: 'right' }}>Total Penerimaan</th>
            </tr>
          </thead>
          <tbody>
            {rekapMetode.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  Belum ada riwayat transaksi pembayaran kasir.
                </td>
              </tr>
            ) : (
              rekapMetode.slice((metodePage - 1) * 10, metodePage * 10).map((item, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>
                    {item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID') : '-'}
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--color-primary-dark)' }}>
                    {item.metode === 'BPJS'
                      ? 'Penjamin BPJS'
                      : item.metode === 'QRIS'
                      ? 'QRIS'
                      : item.metode === 'TRANSFER'
                      ? 'Transfer Bank'
                      : 'Tunai (Cash)'}
                  </td>
                  <td>{item.jumlah_transaksi || 1} Transaksi</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                    Rp {(Number(item.total) || 0).toLocaleString('id-ID')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={metodePage}
        totalPages={Math.max(1, Math.ceil(rekapMetode.length / 10))}
        onPageChange={setMetodePage}
      />
    </div>

    {/* Tabel 2: Daftar Layanan Medis & Realisasi Tagihan Riil */}
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.15rem 1.25rem', borderBottom: '1px solid #e2e8f0' }}>
        <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
          Daftar Layanan Medis &amp; Realisasi Tagihan
        </h4>
        {/* <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
          Menampilkan tarif resmi setiap layanan medis beserta jumlah tindakan yang benar-benar tercatat pada tagihan pasien.
        </p> */}
      </div>
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Layanan Medis</th>
              <th>Kategori</th>
              <th>Tarif Layanan</th>
              <th>Jumlah Tindakan</th>
              <th style={{ textAlign: 'right' }}>Total Tagihan Tercatat</th>
            </tr>
          </thead>
          <tbody>
            {masterLayananList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  Belum ada data layanan medis.
                </td>
              </tr>
            ) : (
              masterLayananList.slice((layananPage - 1) * 10, layananPage * 10).map((lay, idx) => (
                <tr key={lay.layanan_id || idx}>
                  <td style={{ fontFamily: 'monospace', color: '#64748b' }}>{lay.kode}</td>
                  <td style={{ fontWeight: 600 }}>{lay.nama}</td>
                  <td style={{ color: '#475569' }}>{lay.kategori}</td>
                  <td style={{ fontWeight: 600 }}>
                    {lay.harga > 0 ? `Rp ${lay.harga.toLocaleString('id-ID')}` : 'Rp 0'}
                  </td>
                  <td>{lay.jumlah_tindakan} Tindakan</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: lay.total_realisasi > 0 ? '#16a34a' : '#64748b' }}>
                    Rp {lay.total_realisasi.toLocaleString('id-ID')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={layananPage}
        totalPages={Math.max(1, Math.ceil(masterLayananList.length / 10))}
        onPageChange={setLayananPage}
      />
    </div>
    </div>
  );
};

export default KeuanganView;
