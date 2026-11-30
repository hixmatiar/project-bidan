import React from 'react';
import { formatSesiJam, formatSesiTanggal } from '../helpers';

interface HapusSesiModalProps {
  sesi: any | null;
  open: boolean;
  saving?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const HapusSesiModal: React.FC<HapusSesiModalProps> = ({ sesi, open, saving = false, onClose, onConfirm }) => {
  if (!open || !sesi) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div className="dash-card" style={{ maxWidth: '480px', width: '100%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #f1f5f9',
            gap: '1rem'
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Hapus Sesi Praktik?</h3>
            <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
              Sesi akan dihapus dari daftar jadwal aktif dan halaman publik.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            disabled={saving}
            style={{ fontSize: '1.25rem', color: '#64748b', lineHeight: 1 }}
            aria-label="Tutup konfirmasi hapus sesi"
          >
            &times;
          </button>
        </div>

        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            padding: '0.85rem',
            marginBottom: '1rem',
            fontSize: '0.82rem',
            color: '#7f1d1d'
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
            {formatSesiTanggal(sesi.tanggal)}
          </div>
          <div>
            Jam {formatSesiJam(sesi.jam_mulai)} - {formatSesiJam(sesi.jam_selesai)} WIB &middot;{' '}
            {Number(sesi.kuota_terisi) || 0}/{Number(sesi.kuota_maks) || 0} kuota terisi
          </div>
          {(Number(sesi.kuota_terisi) || 0) > 0 && (
            <div style={{ marginTop: '0.5rem', color: '#991b1b' }}>
              Sesi ini sudah memiliki reservasi. Reservasi yang ada tetap tersimpan, tetapi sesi tidak lagi
              ditampilkan pada jadwal publik.
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => onClose()}
            disabled={saving}
            className="btn btn-secondary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className="btn btn-primary"
            style={{ background: '#dc2626', borderColor: '#dc2626' }}
          >
            {saving ? 'Menghapus...' : 'Ya, Hapus Sesi'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HapusSesiModal;
