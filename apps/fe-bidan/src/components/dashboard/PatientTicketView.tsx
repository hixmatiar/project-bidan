import React, { useState } from 'react';
import { KLINIK_INFO } from '../../constants/klinik';
import { Pagination } from '../common/Pagination';

interface PatientTicketViewProps {
  queue: any[];
  onOpenReservation: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const PatientTicketView: React.FC<PatientTicketViewProps> = ({ queue, onOpenReservation }) => {
  const [ticketPage, setTicketPage] = useState<number>(1);
  const loggedInNama = (localStorage.getItem('bidan_user_nama') || localStorage.getItem('bidan_pasien_nama') || '').toLowerCase().trim();
  const loggedInUser = (localStorage.getItem('bidan_user_identifier') || '').toLowerCase().trim();
  const loggedInPasienId = (localStorage.getItem('bidan_user_pasien_id') || '').trim();
  const loggedInNik = (localStorage.getItem('bidan_user_nik') || '').trim();

  const matchesPatient = (q: any): boolean => {
    const qNama = (q.nama || '').toLowerCase().trim();
    const qPasienId = (q.pasien_id || '').trim();
    const qNik = (q.nik || '').trim();
    const qNoRm = (q.no_rm || '').trim();
    return (
      (loggedInPasienId && qPasienId && qPasienId === loggedInPasienId) ||
      (loggedInNik && qNik && qNik === loggedInNik) ||
      (loggedInNama && (qNama.includes(loggedInNama) || loggedInNama.includes(qNama))) ||
      (loggedInUser && (qNama.includes(loggedInUser) || loggedInUser.includes(qNama))) ||
      (qNoRm && loggedInNik && qNoRm === loggedInNik)
    );
  };

  // Ambil antrean milik pasien login, urutkan menurut tanggal terbaru lalu nomor antrean
  const patientQueues = queue
    .filter((q) => matchesPatient(q))
    .filter((q) => {
      const tgl = String(q.tanggal || '').slice(0, 10);
      return tgl >= todayIso(); // sembunyikan antrean tanggal lampau
    })
    .sort((a, b) => {
      const ta = String(a.tanggal || '').slice(0, 10);
      const tb = String(b.tanggal || '').slice(0, 10);
      if (tb !== ta) return tb < ta ? -1 : tb > ta ? 1 : 0;
      const na = Number(String(a.no || '').replace(/[^0-9]/g, '')) || 0;
      const nb = Number(String(b.no || '').replace(/[^0-9]/g, '')) || 0;
      return nb - na; // nomor antrean terbaru dulu
    });

  // Satu tiket per sesi (per tanggal): ambil yang terbaru
  const seenDates = new Set<string>();
  const onePerSession: any[] = [];
  for (const q of patientQueues) {
    const tgl = String(q.tanggal || '').slice(0, 10);
    if (!seenDates.has(tgl)) {
      seenDates.add(tgl);
      onePerSession.push(q);
    }
  }

  const activeTickets = onePerSession.filter((q) => q.status !== 'SELESAI' && q.status !== 'BATAL');
  const historyTickets = onePerSession.filter((q) => q.status === 'SELESAI' || q.status === 'BATAL');
  const activeTicket = activeTickets[0]; // tampilkan satu antrean aktif utama

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>
            Halo, {localStorage.getItem('bidan_user_nama') || localStorage.getItem('bidan_pasien_nama') || 'Pasien'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenReservation}
          className="btn btn-primary"
          style={{ padding: '0.65rem 1.25rem', fontSize: '0.875rem' }}
        >
          Buat Reservasi Baru
        </button>
      </div>

      {activeTicket ? (
        <div style={{ background: 'linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)', color: '#ffffff', borderRadius: '16px', padding: '1.75rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.15)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.9 }}>
                Tiket Antrean Pemeriksaan
              </div>
              {activeTicket.tanggal && (
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fef3c7', marginTop: '0.15rem' }}>
                  {new Date(activeTicket.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              )}
            </div>
            <span style={{ fontSize: '0.72rem', background: '#fef3c7', color: '#92400e', padding: '0.2rem 0.6rem', borderRadius: '9999px', fontWeight: 800 }}>
              {activeTicket.status || 'MENUNGGU'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Nomor Antrean</div>
              <div style={{ fontSize: '2.75rem', fontWeight: 900, lineHeight: 1.05 }}>{activeTicket.no}</div>
              <div style={{ fontSize: '0.85rem', marginTop: '0.35rem', opacity: 0.92 }}>
                Layanan: {activeTicket.layanan}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Estimasi Sesi</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{activeTicket.jam}</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>{KLINIK_INFO.bidan}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="dash-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
            Belum Ada Antrean Aktif
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b', maxWidth: '440px', margin: '0 auto 1.25rem' }}>
            Buat reservasi kunjungan terlebih dahulu untuk mendapatkan nomor antrean terjadwal.
          </p>
          <button
            type="button"
            onClick={onOpenReservation}
            className="btn btn-primary"
            style={{ padding: '0.65rem 1.35rem', fontSize: '0.875rem' }}
          >
            Buat Reservasi Sekarang
          </button>
        </div>
      )}

      {/* Riwayat antrean yang sudah selesai/dibatalkan (dipertahankan) */}
      {historyTickets.length > 0 && (
        <div className="dash-card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.85rem' }}>
            Riwayat Antrean
          </h3>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>No. Antrean</th>
                  <th>Layanan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {historyTickets.slice((ticketPage - 1) * 10, ticketPage * 10).map((q) => (
                  <tr key={q.reservasi_id || q.no}>
                    <td style={{ whiteSpace: 'nowrap', color: '#6b7280' }}>
                      {q.tanggal ? new Date(q.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                    </td>
                    <td style={{ fontWeight: 600, color: '#111827' }}>{q.no}</td>
                    <td style={{ color: '#4b5563' }}>{q.layanan}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          padding: '0.18rem 0.5rem',
                          borderRadius: '5px',
                          border: `1px solid ${q.status === 'SELESAI' ? '#a7f3d0' : '#fde68a'}`,
                          background: q.status === 'SELESAI' ? '#ecfdf5' : '#fffbeb',
                          color: q.status === 'SELESAI' ? '#065f46' : '#92400e'
                        }}
                      >
                        {q.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={ticketPage}
            totalPages={Math.max(1, Math.ceil(historyTickets.length / 10))}
            onPageChange={setTicketPage}
          />
        </div>
      )}

      <div className="dash-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.85rem' }}>
          Informasi Kunjungan Klinik
        </h3>
        <div className="dash-grid-2" style={{ marginBottom: '1rem' }}>
          <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Status Akun</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>Pasien Terdaftar</div>
          </div>
          {/* <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Jam Praktik Reguler</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#16a34a', marginTop: '0.15rem' }}>08:00 - 12:00 &amp; 16:00 - 20:00</div>
          </div> */}
          <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Bidan Praktik</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>{KLINIK_INFO.bidan}</div>
          </div>
        </div>
        <p style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: 1.6 }}>
          Demi kerahasiaan medis, dokumen rekam medis pemeriksaan hanya diakses oleh tenaga kesehatan berwenang di klinik. Harap hadir 15 menit sebelum sesi dimulai.
        </p>
      </div>
    </div>
  );
};

export default PatientTicketView;
