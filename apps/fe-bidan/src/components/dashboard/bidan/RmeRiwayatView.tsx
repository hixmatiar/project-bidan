import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { mapRmeRow, RmeSavedRow } from '../helpers';

interface RmeRiwayatViewProps {
  onStartKoreksi: (item: RmeSavedRow) => void;
  refreshToken?: number;
}

export const RmeRiwayatView: React.FC<RmeRiwayatViewProps> = ({ onStartKoreksi, refreshToken = 0 }) => {
  const [rmeSavedList, setRmeSavedList] = useState<RmeSavedRow[]>([]);
  const [rmeSearchTerm, setRmeSearchTerm] = useState<string>('');
  const [rmeCurrentPage, setRmeCurrentPage] = useState<number>(1);

  useEffect(() => {
    apiClient
      .post('/klinis/rme/list', { limit: 100 })
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setRmeSavedList(res.data.data.map((item: any) => mapRmeRow(item)));
        }
      })
      .catch(() => {});
  }, [refreshToken]);

  const filteredRme = rmeSavedList.filter((item) => {
    if (!rmeSearchTerm.trim()) return true;
    const q = rmeSearchTerm.toLowerCase();
    return (
      item.id.toLowerCase().includes(q) ||
      item.pasien_nama.toLowerCase().includes(q) ||
      item.nik.toLowerCase().includes(q) ||
      item.diagnosa.toLowerCase().includes(q) ||
      item.tindakan.toLowerCase().includes(q)
    );
  });
  const rmeTotalPages = Math.max(1, Math.ceil(filteredRme.length / 10));
  const pagedRme = filteredRme.slice((rmeCurrentPage - 1) * 10, rmeCurrentPage * 10);

  return (
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Riwayat Pemeriksaan RME</h3>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', minWidth: '260px' }}>
          <input
            type="text"
            className="dash-input"
            placeholder="Cari nama, NIK, diagnosa..."
            value={rmeSearchTerm}
            onChange={(e) => { setRmeSearchTerm(e.target.value); setRmeCurrentPage(1); }}
          />
        </div>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>No. Dokumen</th>
              <th>Waktu</th>
              <th>Nama Pasien</th>
              <th>NIK</th>
              <th>Tanda Vital</th>
              <th>Diagnosa</th>
              <th>Tindakan &amp; Resep</th>
              <th style={{ textAlign: 'right' }}>Koreksi</th>
            </tr>
          </thead>
          <tbody>
            {pagedRme.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                  Belum ada riwayat pemeriksaan tercatat.
                </td>
              </tr>
            ) : (
              pagedRme.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)', whiteSpace: 'nowrap' }}>{item.id}</td>
                  <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{item.waktu}</td>
                  <td style={{ fontWeight: 600 }}>{item.pasien_nama}</td>
                  <td style={{ fontFamily: 'monospace' }}>{item.nik}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    TD: <strong>{item.tekanan_darah}</strong>
                    {item.djj && item.djj !== '-' ? ` | DJJ: ${item.djj}` : ''}
                  </td>
                  <td style={{ fontWeight: 600 }}>{item.diagnosa}</td>
                  <td style={{ color: '#475569' }}>{item.tindakan}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {item.sudah_dikoreksi ? (
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>Telah Dikoreksi</span>
                    ) : item.kunjungan_id ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.26rem 0.6rem', fontSize: '0.73rem' }}
                        onClick={() => onStartKoreksi(item)}
                      >
                        Buat Koreksi
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.25rem', borderTop: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#64748b', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span>
          Halaman {rmeCurrentPage} dari {rmeTotalPages} ({filteredRme.length} catatan)
        </span>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            type="button"
            disabled={rmeCurrentPage <= 1}
            onClick={() => setRmeCurrentPage((p) => Math.max(1, p - 1))}
            className="btn btn-secondary"
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={rmeCurrentPage >= rmeTotalPages}
            onClick={() => setRmeCurrentPage((p) => Math.min(rmeTotalPages, p + 1))}
            className="btn btn-secondary"
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }}
          >
            Selanjutnya
          </button>
        </div>
      </div>
    </div>
  );
};

export default RmeRiwayatView;
