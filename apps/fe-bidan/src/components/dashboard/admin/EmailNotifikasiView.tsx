import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { NotifikasiEmailPasien } from '../../../api/types';
import { SUBJECT_OTP_EMAIL, SUBJECT_PENGINGAT_EMAIL } from '../../../utils/emailTemplates';
import { Pagination } from '../../common/Pagination';

export const EmailNotifikasiView: React.FC = () => {
  const [emailLogs, setEmailLogs] = useState<NotifikasiEmailPasien[]>([]);
  const [emailPage, setEmailPage] = useState<number>(1);

  const refreshEmailLogs = () => {
    apiClient
      .post('/notifikasi/log/list', {})
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          const mapped: NotifikasiEmailPasien[] = res.data.data.map((n: any) => {
            const jenisStr = String(n.jenis || 'PENGINGAT_RESERVASI');
            const defaultSubjek =
              jenisStr === 'OTP_RESET' ? SUBJECT_OTP_EMAIL : SUBJECT_PENGINGAT_EMAIL;
            return {
              notif_id: String(n.notif_id || n.id || ''),
              pasien_nama: String(n.tujuan_nama || n.pasien_nama || 'Pasien'),
              email_tujuan: String(n.tujuan || n.email || '-'),
              jenis: jenisStr,
              subjek: String(n.subjek || defaultSubjek),
              pesan: n.pesan ? String(n.pesan) : undefined,
              nomor_antrean: n.nomor_antrean ? String(n.nomor_antrean) : undefined,
              nama_layanan: n.nama_layanan ? String(n.nama_layanan) : undefined,
              tanggal_kunjungan: n.tanggal_kunjungan ? String(n.tanggal_kunjungan) : undefined,
              sesi_praktik: n.sesi_praktik ? String(n.sesi_praktik) : undefined,
              waktu_kirim: n.waktu_kirim ? new Date(n.waktu_kirim).toLocaleString('id-ID') : 'Terkirim',
              status: n.status === 'GAGAL' ? 'GAGAL' : n.status === 'ANTRE' ? 'MENUNGGU' : 'TERKIRIM'
            };
          });
          setEmailLogs(mapped);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshEmailLogs();
  }, []);

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="dash-grid-2">
          <div className="dash-card">
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Email Terkirim</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#16a34a', marginTop: '0.25rem' }}>
              {emailLogs.filter((e) => e.status === 'TERKIRIM').length} Pesan
            </div>
          </div>
          <div className="dash-card">
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Menunggu Antrean Kirim</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0284c7', marginTop: '0.25rem' }}>
              {emailLogs.filter((e) => e.status === 'MENUNGGU').length} Pesan
            </div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.15rem 1.25rem', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Riwayat Notifikasi Email Pasien</h3>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Nama Pasien</th>
                  <th>Email Tujuan</th>
                  <th>Jenis</th>
                  <th>Subjek</th>
                  <th>Waktu Kirim</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {emailLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                      Belum ada riwayat pengiriman notifikasi email.
                    </td>
                  </tr>
                ) : (
                  emailLogs.slice((emailPage - 1) * 10, emailPage * 10).map((e) => (
                    <tr key={e.notif_id}>
                      <td style={{ fontWeight: 600 }}>{e.pasien_nama}</td>
                      <td>{e.email_tujuan}</td>
                      <td>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '6px', background: '#f1f5f9', color: '#334155' }}>
                          {e.jenis}
                        </span>
                      </td>
                      <td>{e.subjek}</td>
                      <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{e.waktu_kirim}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.55rem',
                            borderRadius: '9999px',
                            background: e.status === 'TERKIRIM' ? '#dcfce7' : '#fef3c7',
                            color: e.status === 'TERKIRIM' ? '#166534' : '#92400e'
                          }}
                        >
                          {e.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={emailPage}
            totalPages={Math.max(1, Math.ceil(emailLogs.length / 10))}
            onPageChange={setEmailPage}
          />
        </div>
      </div>
    </>
  );
};

export default EmailNotifikasiView;
