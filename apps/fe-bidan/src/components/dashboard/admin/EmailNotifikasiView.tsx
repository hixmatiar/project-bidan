import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { NotifikasiEmailPasien } from '../../../api/types';
import {
  renderOtpEmailHtml,
  renderPengingatEmailHtml,
  SUBJECT_OTP_EMAIL,
  SUBJECT_PENGINGAT_EMAIL
} from '../../../utils/emailTemplates';
import { GUID_CLIENT_REGEX, NotifyFn } from '../helpers';

interface EmailNotifikasiViewProps {
  notify: NotifyFn;
}

export const EmailNotifikasiView: React.FC<EmailNotifikasiViewProps> = ({ notify }) => {
  const [emailLogs, setEmailLogs] = useState<NotifikasiEmailPasien[]>([]);
  const [previewEmail, setPreviewEmail] = useState<NotifikasiEmailPasien | null>(null);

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

        <div className="dash-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
          <div>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
              Template Pesan Email Resmi Klinik
            </h3>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() =>
                setPreviewEmail({
                  notif_id: 'TEMPLATE-OTP',
                  pasien_nama: 'Pengguna Portal',
                  email_tujuan: 'pasien@contoh.id',
                  jenis: 'OTP_RESET',
                  subjek: SUBJECT_OTP_EMAIL,
                  pesan: 'Kode OTP reset kata sandi Anda: 482915. Kode berlaku 10 menit.',
                  waktu_kirim: 'Template Aktif',
                  status: 'TERKIRIM'
                })
              }
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              Lihat Tampilan Pesan OTP
            </button>
            <button
              type="button"
              onClick={() => {
                // ponytail: template sample no longer reads the parent queue; static sample is enough.
                setPreviewEmail({
                  notif_id: 'TEMPLATE-PENGINGAT',
                  pasien_nama: 'Ny. Siti Aminah',
                  email_tujuan: 'pasien@contoh.id',
                  jenis: 'PENGINGAT_RESERVASI',
                  subjek: SUBJECT_PENGINGAT_EMAIL,
                  nomor_antrean: 'A-001',
                  nama_layanan: 'Pemeriksaan Kehamilan (ANC)',
                  tanggal_kunjungan: new Date().toLocaleDateString('id-ID'),
                  sesi_praktik: '08:00 - 12:00 WIB',
                  waktu_kirim: 'Template Aktif',
                  status: 'TERKIRIM'
                });
              }}
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              Lihat Tampilan Pesan Pengingat (H-1)
            </button>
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
                  <th style={{ textAlign: 'right' }}>Pratinjau</th>
                </tr>
              </thead>
              <tbody>
                {emailLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                      Belum ada riwayat pengiriman notifikasi email.
                    </td>
                  </tr>
                ) : (
                  emailLogs.map((e) => (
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
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setPreviewEmail(e)}
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          Lihat
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal: Pratinjau Email Pasien (Render HTML Resmi OTP & Pengingat Kunjungan) */}
      {previewEmail && (() => {
        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
        const isOtp = previewEmail.jenis === 'OTP_RESET';
        const otpMatch = String(previewEmail.pesan || '').match(/(\d{6})/);
        const emailHtml = isOtp
          ? renderOtpEmailHtml({
              kodeOtp: otpMatch?.[1] || '482915',
              urlSistem: currentOrigin
            })
          : renderPengingatEmailHtml({
              namaPasien: previewEmail.pasien_nama || 'Pasien',
              nomorAntrean: previewEmail.nomor_antrean || 'A-001',
              namaLayanan:
                previewEmail.nama_layanan ||
                (previewEmail.jenis === 'PENGINGAT_KB'
                  ? 'Pelayanan Keluarga Berencana (KB)'
                  : previewEmail.jenis === 'KONTROL_NEONATAL'
                  ? 'Kontrol Neonatal & Tumbuh Kembang Bayi'
                  : 'Pemeriksaan Kebidanan'),
              tanggalKunjungan:
                previewEmail.tanggal_kunjungan ||
                String(previewEmail.pesan || '').match(/(\d{2}-\d{2}-\d{4})/)?.[1] ||
                new Date().toLocaleDateString('id-ID'),
              sesiPraktik: previewEmail.sesi_praktik || '08:00 - 12:00 WIB',
              urlSistem: currentOrigin
            });

        const canResend = GUID_CLIENT_REGEX.test(String(previewEmail.notif_id || '').trim());

        return (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.58)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div className="dash-card" style={{ maxWidth: '680px', width: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', padding: '1.15rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem', marginBottom: '0.85rem', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '6px', background: '#f5f3ff', color: '#5b21b6' }}>
                      {isOtp ? 'EMAIL KODE VERIFIKASI (OTP)' : 'EMAIL PENGINGAT KUNJUNGAN (H-1)'}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {previewEmail.waktu_kirim}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>{previewEmail.subjek}</h4>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>
                    Kepada: <strong>{previewEmail.pasien_nama}</strong> ({previewEmail.email_tujuan})
                  </div>
                </div>
                <button type="button" onClick={() => setPreviewEmail(null)} style={{ fontSize: '1.35rem', color: '#64748b', lineHeight: 1 }} aria-label="Tutup pratinjau">&times;</button>
              </div>

              <div style={{ flex: '1 1 auto', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#f4f4f6', minHeight: '420px' }}>
                <iframe
                  title="Pratinjau Tampilan Email"
                  srcDoc={emailHtml}
                  sandbox="allow-popups"
                  style={{ width: '100%', height: '520px', maxHeight: '64vh', border: 'none', display: 'block', background: '#f4f4f6' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.95rem' }}>
                {canResend && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiClient.post(`/notifikasi/${previewEmail.notif_id}/kirim-ulang`, {});
                        refreshEmailLogs();
                        notify(`Email ke ${previewEmail.email_tujuan} telah dijadwalkan untuk dikirim ulang.`, 'success');
                        setPreviewEmail(null);
                      } catch (err) {
                        notify(pesanErrorApi(err, 'Gagal mengirim ulang email.'), 'error');
                      }
                    }}
                    className="btn btn-secondary"
                  >
                    Kirim Ulang Email
                  </button>
                )}
                <button type="button" onClick={() => setPreviewEmail(null)} className="btn btn-primary">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};

export default EmailNotifikasiView;
