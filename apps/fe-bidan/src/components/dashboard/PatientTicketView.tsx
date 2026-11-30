import React from 'react';
import { KLINIK_INFO } from '../../constants/klinik';

interface PatientTicketViewProps {
  queue: any[];
  onOpenReservation: () => void;
}

export const PatientTicketView: React.FC<PatientTicketViewProps> = ({ queue, onOpenReservation }) => {
  const loggedInNama = (localStorage.getItem('bidan_user_nama') || localStorage.getItem('bidan_pasien_nama') || '').toLowerCase().trim();
  const loggedInUser = (localStorage.getItem('bidan_user_identifier') || '').toLowerCase().trim();
  const loggedInPasienId = (localStorage.getItem('bidan_user_pasien_id') || '').trim();
  const loggedInNik = (localStorage.getItem('bidan_user_nik') || '').trim();

  let patientTicket = queue.find((q) => {
    const qNama = (q.nama || '').toLowerCase().trim();
    const qPasienId = (q.pasien_id || '').trim();
    const qNik = (q.nik || '').trim();
    return (
      (loggedInPasienId && qPasienId && qPasienId === loggedInPasienId) ||
      (loggedInNik && qNik && qNik === loggedInNik) ||
      (loggedInNama && (qNama.includes(loggedInNama) || loggedInNama.includes(qNama))) ||
      (loggedInUser && (qNama.includes(loggedInUser) || loggedInUser.includes(qNama)))
    );
  });

  if (!patientTicket) {
    try {
      const lastTicketRaw = localStorage.getItem('bidan_last_ticket');
      if (lastTicketRaw) {
        const parsed = JSON.parse(lastTicketRaw);
        if (parsed && (parsed.nomorAntrean || parsed.no)) {
          patientTicket = {
            no: parsed.nomorAntrean || parsed.no,
            nama: parsed.nama || loggedInNama,
            layanan: parsed.layananNama || 'Pemeriksaan Kebidanan',
            jam: parsed.estimasiJam || parsed.jam || '08:00 - 12:00 WIB',
            tanggal: parsed.tanggal || '',
            status: 'MENUNGGU'
          };
        }
      }
    } catch {
      // ignore
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>
            Halo, {localStorage.getItem('bidan_user_nama') || localStorage.getItem('bidan_pasien_nama') || 'Pasien'}
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Pantau nomor antrean aktif dan jadwal kunjungan pemeriksaan Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReservation}
          className="btn btn-primary"
          style={{ padding: '0.65rem 1.25rem', fontSize: '0.875rem' }}
        >
          + Buat Reservasi Baru
        </button>
      </div>

      {patientTicket ? (
        <div style={{ background: 'linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)', color: '#ffffff', borderRadius: '16px', padding: '1.75rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.15)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.9 }}>
                Tiket Antrean Pemeriksaan
              </div>
              {patientTicket.tanggal && (
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fef3c7', marginTop: '0.15rem' }}>
                  {new Date(patientTicket.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              )}
            </div>
            <span style={{ fontSize: '0.72rem', background: '#fef3c7', color: '#92400e', padding: '0.2rem 0.6rem', borderRadius: '9999px', fontWeight: 800 }}>
              {patientTicket.status || 'MENUNGGU'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Nomor Antrean</div>
              <div style={{ fontSize: '2.75rem', fontWeight: 900, lineHeight: 1.05 }}>{patientTicket.no}</div>
              <div style={{ fontSize: '0.85rem', marginTop: '0.35rem', opacity: 0.92 }}>
                Layanan: {patientTicket.layanan}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>Estimasi Sesi</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{patientTicket.jam}</div>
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

      <div className="dash-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.85rem' }}>
          Informasi Kunjungan Klinik
        </h3>
        <div className="dash-grid-3" style={{ marginBottom: '1rem' }}>
          <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Status Akun</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>Pasien Terdaftar</div>
          </div>
          <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Jam Praktik Reguler</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#16a34a', marginTop: '0.15rem' }}>08:00 - 12:00 &amp; 16:00 - 20:00</div>
          </div>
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
