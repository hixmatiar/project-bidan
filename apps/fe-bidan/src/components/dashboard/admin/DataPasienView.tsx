import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { NotifyFn, mapPasienRow } from '../helpers';
import { TambahPasienModal } from './TambahPasienModal';
import { Pagination } from '../../common/Pagination';

interface DataPasienViewProps {
  notify: NotifyFn;
}

export const DataPasienView: React.FC<DataPasienViewProps> = ({ notify }) => {
  const [registeredPatients, setRegisteredPatients] = useState<Array<any>>([]);
  const [patientSearchTerm, setPatientSearchTerm] = useState<string>('');
  const [patientPage, setPatientPage] = useState<number>(1);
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
            onChange={(e) => { setPatientSearchTerm(e.target.value); setPatientPage(1); }}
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
            </tr>
          </thead>
          <tbody>
            {(() => {
              const filtered = registeredPatients.filter(
                (p) =>
                  !patientSearchTerm ||
                  (p.nama && p.nama.toLowerCase().includes(patientSearchTerm.toLowerCase())) ||
                  (p.nik && p.nik.includes(patientSearchTerm)) ||
                  (p.no_rm && p.no_rm.includes(patientSearchTerm))
              );
              const paged = filtered.slice((patientPage - 1) * 10, patientPage * 10);
              if (paged.length === 0) {
                return (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                      Belum ada data pasien terdaftar.
                    </td>
                  </tr>
                );
              }
              return paged.map((p, idx) => (
                <tr key={p.pasien_id || idx}>
                  <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)' }}>
                    {p.no_rm || `RM-${String((patientPage - 1) * 10 + idx + 1).padStart(4, '0')}`}
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{p.nik}</td>
                  <td style={{ fontWeight: 600 }}>{p.nama}</td>
                  <td>{p.jenis_kelamin === 'L' ? 'L' : 'P'}</td>
                  <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
                    {p.tgl_lahir ? new Date(p.tgl_lahir).toLocaleDateString('id-ID') : '-'}
                  </td>
                  <td style={{ color: '#475569' }}>{p.no_telepon || '-'}</td>
                  <td style={{ color: '#64748b', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.alamat || '-'}
                  </td>
                </tr>
              ));
            })()}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={patientPage}
        totalPages={Math.max(
          1,
          Math.ceil(
            registeredPatients.filter(
              (p) =>
                !patientSearchTerm ||
                (p.nama && p.nama.toLowerCase().includes(patientSearchTerm.toLowerCase())) ||
                (p.nik && p.nik.includes(patientSearchTerm)) ||
                (p.no_rm && p.no_rm.includes(patientSearchTerm))
            ).length / 10
          )
        )}
        onPageChange={setPatientPage}
      />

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
