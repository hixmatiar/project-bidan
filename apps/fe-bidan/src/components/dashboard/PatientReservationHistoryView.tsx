import React, { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../../api/client';
import { Pagination } from '../common/Pagination';

interface ReservasiRow {
  reservasi_id?: string;
  pasien_id?: string;
  no_rm?: string;
  nama_pasien?: string;
  nik_pasien?: string;
  nama_layanan?: string | null;
  nomor_antrean?: number | string;
  estimasi_jam?: string | null;
  jam_mulai?: string | null;
  jam_selesai?: string | null;
  status?: string;
  tanggal?: string | null;
  tanggal_antrean?: string | null;
}

const PAGE_SIZE = 5;

const formatTanggal = (tanggal?: string | null) => {
  if (!tanggal) return '-';
  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const formatSesi = (r: ReservasiRow) => {
  if (r.jam_mulai && r.jam_selesai) return `${r.jam_mulai}–${r.jam_selesai}`;
  return r.estimasi_jam || '-';
};

const statusStyle = (status: string) => {
  switch (status) {
    case 'SELESAI':
      return { background: '#dcfce7', color: '#166534' };
    case 'BATAL':
      return { background: '#fee2e2', color: '#991b1b' };
    case 'DIPANGGIL':
      return { background: '#dbeafe', color: '#1e40af' };
    case 'DILAYANI':
      return { background: '#ede9fe', color: '#5b21b6' };
    case 'TIDAK_HADIR':
      return { background: '#f1f5f9', color: '#475569' };
    default:
      return { background: '#fef3c7', color: '#92400e' };
  }
};

export const PatientReservationHistoryView: React.FC = () => {
  const [rows, setRows] = useState<ReservasiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const loggedInPasienId = (localStorage.getItem('bidan_user_pasien_id') || '').trim();
  const loggedInNik = (localStorage.getItem('bidan_user_nik') || '').trim();
  const loggedInNama = (
    localStorage.getItem('bidan_user_nama') ||
    localStorage.getItem('bidan_pasien_nama') ||
    ''
  ).toLowerCase().trim();

  useEffect(() => {
    let aktif = true;
    setLoading(true);

    // ponytail: ambil 200 reservasi terbaru lalu saring milik pasien di klien.
    // Pindah ke filter pasien_id server-side kalau total reservasi > 200.
    apiClient
      .post('/reservasi/list', { limit: 200 })
      .then((res: any) => {
        const data = res?.data?.data;
        if (!Array.isArray(data)) {
          if (aktif) setRows([]);
          return;
        }
        const milikPasien = data.filter((r: ReservasiRow) => {
          const pid = String(r.pasien_id || '').trim();
          const nik = String(r.nik_pasien || '').trim();
          const nama = String(r.nama_pasien || '').toLowerCase().trim();
          if (loggedInPasienId) return pid === loggedInPasienId;
          if (loggedInNik) return nik === loggedInNik;
          return Boolean(loggedInNama && nama.includes(loggedInNama));
        });
        if (aktif) {
          setRows(milikPasien);
          setPage(1);
        }
      })
      .catch((err) => {
        console.error('Gagal mengambil riwayat reservasi:', err);
        if (aktif) setRows([]);
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [loggedInPasienId, loggedInNik, loggedInNama]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [rows, safePage]
  );

  return (
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.15rem 1.25rem', borderBottom: '1px solid #e2e8f0' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Riwayat Reservasi Saya</h3>
        <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.2rem' }}>
          Daftar reservasi kunjungan yang pernah Anda buat.
        </p>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Sesi</th>
              <th>No. Antrean</th>
              <th>Layanan</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                  Memuat riwayat reservasi...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                  Belum ada riwayat reservasi.
                </td>
              </tr>
            ) : (
              pageRows.map((r, idx) => (
                <tr key={r.reservasi_id || `${r.tanggal_antrean || r.tanggal}-${r.nomor_antrean}-${idx}`}>
                  <td style={{ fontWeight: 600 }}>{formatTanggal(r.tanggal_antrean || r.tanggal)}</td>
                  <td>{formatSesi(r)}</td>
                  <td>{r.nomor_antrean != null ? `A${String(r.nomor_antrean).padStart(3, '0')}` : '-'}</td>
                  <td>{r.nama_layanan || '-'}</td>
                  <td>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.55rem',
                        borderRadius: '9999px',
                        ...statusStyle(r.status || 'MENUNGGU')
                      }}
                    >
                      {r.status || 'MENUNGGU'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', padding: '0.9rem 1.25rem' }}>
        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
          {rows.length === 0
            ? '0 reservasi'
            : `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, rows.length)} dari ${rows.length} reservasi`}
        </div>
        <Pagination currentPage={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
};

export default PatientReservationHistoryView;
