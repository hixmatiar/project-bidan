import { apiClient } from '../../../api/client';
import React from 'react';
import { NotifyFn, resolvePatientRecord as resolvePatientRecordBase } from '../helpers';

interface RmeQueuePanelProps {
  queue: any[];
  patients: any[];
  rmeQueueFilter: string;
  setRmeQueueFilter: (v: string) => void;
  rmeLeftMode: 'antrean' | 'pasien';
  setRmeLeftMode: (v: 'antrean' | 'pasien') => void;
  selectedRmePatient: any;
  onSelectPatient: (p: any, _switchView?: boolean) => void;
  notify: NotifyFn;
}

export const RmeQueuePanel: React.FC<RmeQueuePanelProps> = ({
  queue,
  patients,
  rmeQueueFilter,
  setRmeQueueFilter,
  rmeLeftMode,
  setRmeLeftMode,
  selectedRmePatient,
  onSelectPatient,
  notify
}) => {
  const queueList = queue;
  const registeredPatients = patients;
  const resolvePatientRecord = (raw: any) => resolvePatientRecordBase(raw, registeredPatients, queueList);
  const activePatientView = resolvePatientRecord(selectedRmePatient);

  const sortedRmeQueue = [...queueList].sort((a, b) => {
    const rank = (st: string) => (st === 'DIPANGGIL' ? 0 : st === 'MENUNGGU' ? 1 : 2);
    return rank(a.status) - rank(b.status);
  });

  const effectiveMode = queueList.length === 0 ? 'pasien' : rmeLeftMode;
  const filterLower = rmeQueueFilter.toLowerCase().trim();

  const visibleQueueCards = sortedRmeQueue.filter((q) => {
    if (!filterLower) return true;
    const resolvedQ = resolvePatientRecord(q);
    return (
      String(q.nama || '').toLowerCase().includes(filterLower) ||
      String(q.no || '').toLowerCase().includes(filterLower) ||
      String(resolvedQ?.nik || '').includes(filterLower) ||
      String(resolvedQ?.no_rm || '').toLowerCase().includes(filterLower) ||
      String(q.layanan || '').toLowerCase().includes(filterLower)
    );
  });

  const visiblePatientCards = registeredPatients.filter((p) => {
    if (!filterLower) return true;
    return (
      String(p.nama || '').toLowerCase().includes(filterLower) ||
      String(p.nik || '').includes(filterLower) ||
      String(p.no_rm || '').toLowerCase().includes(filterLower)
    );
  });


  return (
    <div className="rme-queue-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
        <div>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>Daftar Pasien Periksa</div>
          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Pilih pasien untuk mengisi RME SOAP</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem', background: '#e2e8f0', padding: '0.22rem', borderRadius: '8px', marginBottom: '0.65rem' }}>
        <button
          type="button"
          onClick={() => setRmeLeftMode('antrean')}
          style={{
            padding: '0.36rem 0.4rem',
            borderRadius: '6px',
            fontSize: '0.73rem',
            fontWeight: 700,
            background: effectiveMode === 'antrean' ? '#ffffff' : 'transparent',
            color: effectiveMode === 'antrean' ? '#0f172a' : '#475569',
            boxShadow: effectiveMode === 'antrean' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
          }}
        >
          Antrean ({queueList.length})
        </button>
        <button
          type="button"
          onClick={() => setRmeLeftMode('pasien')}
          style={{
            padding: '0.36rem 0.4rem',
            borderRadius: '6px',
            fontSize: '0.73rem',
            fontWeight: 700,
            background: effectiveMode === 'pasien' ? '#ffffff' : 'transparent',
            color: effectiveMode === 'pasien' ? '#0f172a' : '#475569',
            boxShadow: effectiveMode === 'pasien' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
          }}
        >
          Semua Pasien ({registeredPatients.length})
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.35rem' }}>
        <input
          type="text"
          className="dash-input"
          placeholder="Cari nama, No. RM, atau NIK..."
          value={rmeQueueFilter}
          onChange={(e) => setRmeQueueFilter(e.target.value)}
          style={{ padding: '0.45rem 0.7rem', fontSize: '0.78rem' }}
        />
        {/^\d{16}$/.test(rmeQueueFilter.trim()) && (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0.42rem 0.65rem', fontSize: '0.72rem', flexShrink: 0 }}
            onClick={() => {
              const nikClean = rmeQueueFilter.trim();
              apiClient
                .post('/public/pasien/cek', { nik: nikClean })
                .then((res) => {
                  if (res.data?.data?.terdaftar) {
                    onSelectPatient(
                      {
                        pasien_id: res.data.data.pasien_id,
                        nama: res.data.data.nama || 'Pasien Terdaftar',
                        nik: nikClean,
                        no_rm: res.data.data.no_rm || ''
                      },
                      false
                    );
                  } else {
                    notify('NIK belum terdaftar di database pasien.', 'error');
                  }
                })
                .catch(() => notify('Gagal memeriksa NIK pasien.', 'error'));
            }}
          >
            Cek
          </button>
        )}
      </div>

      <div className="rme-queue-list">
        {effectiveMode === 'antrean' ? (
          visibleQueueCards.length === 0 ? (
            <div style={{ padding: '1.5rem 0.75rem', textAlign: 'center', fontSize: '0.78rem', color: '#64748b' }}>
              Tidak ada antrean yang cocok.
            </div>
          ) : (
            visibleQueueCards.map((q, idx) => {
              const resolvedQ = resolvePatientRecord(q);
              const isSelected = Boolean(
                activePatientView &&
                  ((resolvedQ?.pasien_id && activePatientView.pasien_id === resolvedQ.pasien_id) ||
                    (resolvedQ?.nik && activePatientView.nik === resolvedQ.nik))
              );

              return (
                <button
                  key={q.reservasi_id || `${q.no}-${idx}`}
                  type="button"
                  className={`rme-patient-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectPatient(resolvedQ || q, false)}
                >
                  <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', marginBottom: '0.22rem' }}>
                    <span style={{ fontWeight: 700, color: q.status === 'DIPANGGIL' ? 'var(--color-primary)' : q.status === 'SELESAI' ? '#059669' : '#475569' }}>
                      {q.no} &bull; {q.status}
                    </span>
                    <span style={{ fontFamily: 'monospace', color: '#64748b', fontWeight: 600 }}>
                      {resolvedQ?.no_rm ? `RM ${resolvedQ.no_rm}` : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {q.nama}
                    </div>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.08rem 0.38rem', borderRadius: '4px', background: '#f1f5f9', color: '#475569', flexShrink: 0 }}>
                      {resolvedQ?.jenis_kelamin || 'P'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: '0.12rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {q.layanan}
                  </div>
                </button>
              );
            })
          )
        ) : visiblePatientCards.length === 0 ? (
          <div style={{ padding: '1.5rem 0.75rem', textAlign: 'center', fontSize: '0.78rem', color: '#64748b' }}>
            Pasien tidak ditemukan.
          </div>
        ) : (
          visiblePatientCards.map((p, idx) => {
            const isSelected = Boolean(
              activePatientView &&
                ((p.pasien_id && activePatientView.pasien_id === p.pasien_id) ||
                  (p.nik && activePatientView.nik === p.nik))
            );
            return (
              <button
                key={p.pasien_id || idx}
                type="button"
                className={`rme-patient-card ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectPatient(p, false)}
              >
                <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginBottom: '0.18rem' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--color-primary-dark)' }}>
                    RM {p.no_rm || String(idx + 1).padStart(6, '0')}
                  </span>
                  <span style={{ fontFamily: 'monospace' }}>{p.nik}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.nama}
                  </div>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.08rem 0.38rem', borderRadius: '4px', background: '#f1f5f9', color: '#475569', flexShrink: 0 }}>
                    {p.jenis_kelamin === 'L' ? 'L' : 'P'}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default RmeQueuePanel;
