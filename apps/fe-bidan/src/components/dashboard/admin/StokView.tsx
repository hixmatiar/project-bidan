import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { mapInventarisRow, NotifyFn } from '../helpers';
import { TambahAlkesModal } from './TambahAlkesModal';
import { MutasiStokModal } from './MutasiStokModal';

interface StokViewProps {
  notify: NotifyFn;
}

export const StokView: React.FC<StokViewProps> = ({ notify }) => {
  const [stokAlkes, setStokAlkes] = useState<any[]>([]);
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
          setStokAlkes(res.data.data.map((o: any) => mapInventarisRow(o, false)));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshStok();
  }, []);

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
                stokAlkes.map((s) => (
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
                    <td style={{ fontWeight: 800, color: s.status === 'AMAN' ? '#16a34a' : '#dc2626' }}>{s.stok}</td>
                    <td style={{ color: '#64748b' }}>{s.min}</td>
                    <td style={{ color: '#475569' }}>{s.satuan}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          background: s.status === 'AMAN' ? '#dcfce7' : '#fee2e2',
                          color: s.status === 'AMAN' ? '#166534' : '#991b1b'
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
