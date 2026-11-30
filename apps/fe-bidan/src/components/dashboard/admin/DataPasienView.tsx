import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { NotifyFn, mapPasienRow } from '../helpers';
import { TambahPasienModal } from './TambahPasienModal';

interface DataPasienViewProps {
  notify: NotifyFn;
  onOpenRme: (patient: any) => void;
}

export const DataPasienView: React.FC<DataPasienViewProps> = ({ notify, onOpenRme }) => {
  const [registeredPatients, setRegisteredPatients] = useState<Array<any>>([]);
  const [patientSearchTerm, setPatientSearchTerm] = useState<string>('');
  const [showAddPasienModal, setShowAddPasienModal] = useState<boolean>(false);

  const refreshPatients = () => {
    apiClient
      .post('/pasien/identitas/list', { limit: 200 })
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setRegisteredPatients(res.data.data.map(mapPasienRow));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshPatients();
  }, []);

  return (
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Daftar Pasien Terdaftar</h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Total {registeredPatients.length} pasien tercatat</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="dash-input"
            placeholder="Cari nama, NIK, atau No. RM..."
            value={patientSearchTerm}
            onChange={(e) => setPatientSearchTerm(e.target.value)}
            style={{ width: '240px' }}
          />
          <button
            type="button"
            onClick={() => setShowAddPasienModal(true)}
            className="btn btn-primary"
            style={{ fontSize: '0.8125rem', padding: '0.55rem 0.95rem' }}
          >
            Pasien Baru
          </button>
        </div>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>No. RM</th>
              <th>NIK</th>
              <th>Nama Lengkap</th>
              <th>JK</th>
              <th>Tgl Lahir</th>
              <th>Telepon</th>
              <th>Alamat</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {registeredPatients.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                  Belum ada data pasien terdaftar.
                </td>
              </tr>
            ) : (
              registeredPatients
                .filter(
                  (p) =>
                    !patientSearchTerm ||
                    (p.nama && p.nama.toLowerCase().includes(patientSearchTerm.toLowerCase())) ||
                    (p.nik && p.nik.includes(patientSearchTerm)) ||
                    (p.no_rm && p.no_rm.includes(patientSearchTerm))
                )
                .map((p, idx) => (
                  <tr key={p.pasien_id || idx}>
                    <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)' }}>
                      {p.no_rm || `RM-${String(idx + 1).padStart(4, '0')}`}
                    </td>
                    <td style={{ fontFamily: 'monospace' }}>{p.nik}</td>
                    <td style={{ fontWeight: 600 }}>{p.nama}</td>
                    <td>{p.jenis_kelamin === 'L' ? 'L' : 'P'}</td>
                    <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
                      {p.tgl_lahir ? new Date(p.tgl_lahir).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td style={{ color: '#475569' }}>{p.no_telepon || '-'}</td>
                    <td style={{ color: '#64748b', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.alamat || '-'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => onOpenRme(p)}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                      >
                        Pilih RME
                      </button>
                    </td>
                  </tr>
                ))
            )}
          </tbody>
        </table>
      </div>

      <TambahPasienModal
        open={showAddPasienModal}
        onClose={() => setShowAddPasienModal(false)}
        onSaved={refreshPatients}
        notify={notify}
      />
    </div>
  );
};

export default DataPasienView;
