import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { AuditLogItem } from '../../api/types';
import { NotifyFn, formatAktivitasManusia } from './helpers';

interface SuperadminAuditViewProps {
  notify: NotifyFn;
}

export const SuperadminAuditView: React.FC<SuperadminAuditViewProps> = ({ notify }) => {
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [totalAkunPengguna, setTotalAkunPengguna] = useState<number>(0);
  const [auditPage, setAuditPage] = useState<number>(1);
  const [auditFilter, setAuditFilter] = useState<string>('SEMUA');
  const [auditSearch, setAuditSearch] = useState<string>('');
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogItem | null>(null);
  const [showDownloadConfirm, setShowDownloadConfirm] = useState(false);

  useEffect(() => {
    apiClient
      .post('/audit-logs/list', { limit: 10000 })
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          const mapped: AuditLogItem[] = res.data.data.map((a: any, idx: number) => ({
            log_id: Number(a.log_id || idx + 1),
            waktu: a.waktu ? new Date(a.waktu).toLocaleString('id-ID') : '-',
            user_ref: String(a.user_ref || a.akun_id || 'Sistem'),
            peran: String(a.peran || 'STAF'),
            aksi: String(a.aksi || 'UPDATE'),
            tabel: String(a.tabel || '-'),
            id_baris: String(a.id_baris || '-'),
            ip_address: String(a.ip_address || '-'),
            nilai_lama: String(a.keterangan || '-'),
            nilai_baru: String(a.keterangan || '-')
          }));
          setAuditLogs(mapped);
          if (res.data?.meta && typeof res.data.meta.total_pengguna === 'number') {
            setTotalAkunPengguna(res.data.meta.total_pengguna);
          } else {
            const uniqueUsers = new Set(mapped.map((l) => l.user_ref).filter(Boolean)).size;
            setTotalAkunPengguna(uniqueUsers);
          }
        }
      })
      .catch(() => setAuditLogs([]));
  }, []);

  const filteredAuditLogs = auditLogs.filter((log) => {
    let matchFilter = true;
    if (auditFilter === 'LOGIN') {
      matchFilter = log.aksi === 'LOGIN' || log.aksi.toLowerCase().includes('login');
    } else if (auditFilter === 'UPDATE') {
      matchFilter = log.aksi === 'UPDATE' && !log.aksi.toLowerCase().includes('login');
    } else if (auditFilter !== 'SEMUA') {
      matchFilter = log.aksi.includes(auditFilter) || log.tabel.includes(auditFilter);
    }
    const matchSearch =
      auditSearch === '' ||
      log.user_ref.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.aksi.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.id_baris.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.ip_address.includes(auditSearch);
    return matchFilter && matchSearch;
  });

  const auditPerPage = 20;
  const totalAuditPages = Math.ceil(filteredAuditLogs.length / auditPerPage) || 1;
  const paginatedAuditLogs = filteredAuditLogs.slice((auditPage - 1) * auditPerPage, auditPage * auditPerPage);

  const handleDownloadCsv = () => {
    const headers = ['Log ID', 'Waktu Aktivitas', 'Pengguna', 'Peran', 'Keterangan Aktivitas', 'Aksi', 'Target', 'ID Baris', 'Alamat IP'];
    const rows = auditLogs.map((log) => [
      log.log_id,
      `"${log.waktu}"`,
      `"${log.user_ref}"`,
      `"${log.peran === 'DOKTER' ? 'BIDAN' : log.peran}"`,
      `"${formatAktivitasManusia(log.aksi, log.tabel, log.user_ref, log.nilai_lama)}"`,
      `"${log.aksi}"`,
      `"${log.tabel}"`,
      `"${log.id_baris}"`,
      `"${log.ip_address}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_log_bidan_ria_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowDownloadConfirm(false);
    notify('File CSV log audit berhasil diunduh.', 'success');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
            Riwayat Aktivitas &amp; Audit Sistem
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowDownloadConfirm(true)}
          className="btn btn-secondary"
          style={{ fontSize: '0.8125rem', padding: '0.55rem 0.95rem' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Ekspor CSV</span>
        </button>
      </div>

      <div className="dash-grid-3" style={{ marginBottom: '1.25rem' }}>
        <div className="dash-card">
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total Aktivitas Tercatat</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-primary-dark)', marginTop: '0.25rem' }}>
            {auditLogs.length}
          </div>
        </div>
        <div className="dash-card">
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Akun Pengguna Terdaftar</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}>
            {totalAkunPengguna} Pengguna
          </div>
        </div>
        <div className="dash-card">
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Status Pencatatan</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#16a34a', marginTop: '0.25rem' }}>
            Aktif
          </div>
        </div>
      </div>

      <div className="dash-card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['SEMUA', 'LOGIN', 'INSERT', 'UPDATE', 'DELETE'].map((f) => (
            <button
              key={f}
              type="button"
              className={`btn ${auditFilter === f ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setAuditFilter(f); setAuditPage(1); }}
              style={{
                padding: '0.4rem 0.75rem',
                fontSize: '0.75rem',
                borderRadius: '7px'
              }}
            >
              {f}
            </button>
          ))}
        </div>
        <div style={{ minWidth: '240px', flex: '0 1 280px' }}>
          <input
            type="text"
            className="dash-input"
            placeholder="Cari pengguna, aksi, atau IP..."
            value={auditSearch}
            onChange={(e) => { setAuditSearch(e.target.value); setAuditPage(1); }}
          />
        </div>
      </div>

      <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Waktu</th>
                <th>Pengguna</th>
                <th>Peran</th>
                <th>Keterangan</th>
                <th style={{ textAlign: 'right' }}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {paginatedAuditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    Tidak ada catatan aktivitas yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginatedAuditLogs.map((log) => (
                  <tr key={log.log_id}>
                    <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)' }}>#{log.log_id}</td>
                    <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{log.waktu}</td>
                    <td style={{ fontWeight: 600 }}>{log.user_ref}</td>
                    <td>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '9999px', background: '#f1f5f9', color: '#334155' }}>
                        {log.peran === 'DOKTER' ? 'BIDAN' : log.peran}
                      </span>
                    </td>
                    <td>{formatAktivitasManusia(log.aksi, log.tabel, log.user_ref, log.nilai_lama)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedAuditLog(log)}
                        className="btn btn-secondary"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalAuditPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.25rem', borderTop: '1px solid #e2e8f0', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem', color: '#64748b' }}>
            <span>
              Menampilkan {Math.min((auditPage - 1) * auditPerPage + 1, filteredAuditLogs.length)}–{Math.min(auditPage * auditPerPage, filteredAuditLogs.length)} dari {filteredAuditLogs.length} baris
            </span>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <button
                type="button"
                disabled={auditPage === 1}
                onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }}
              >
                Sebelumnya
              </button>
              <span style={{ fontWeight: 700, color: '#0f172a', padding: '0 0.4rem' }}>
                {auditPage} / {totalAuditPages}
              </span>
              <button
                type="button"
                disabled={auditPage === totalAuditPages}
                onClick={() => setAuditPage((p) => Math.min(totalAuditPages, p + 1))}
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }}
              >
                Selanjutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedAuditLog && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="dash-card" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Detail Log #{selectedAuditLog.log_id}</h3>
              <button type="button" onClick={() => setSelectedAuditLog(null)} style={{ fontSize: '1.2rem', color: '#64748b' }}>&times;</button>
            </div>
            <pre style={{ background: '#0f172a', color: '#e2e8f0', padding: '1rem', borderRadius: '8px', fontSize: '0.78rem', overflowX: 'auto', lineHeight: 1.5, marginBottom: '1rem' }}>
              {JSON.stringify(
                {
                  log_id: selectedAuditLog.log_id,
                  waktu: selectedAuditLog.waktu,
                  pengguna: selectedAuditLog.user_ref,
                  peran: selectedAuditLog.peran === 'DOKTER' ? 'BIDAN' : selectedAuditLog.peran,
                  aksi: selectedAuditLog.aksi,
                  target: selectedAuditLog.tabel,
                  id_baris: selectedAuditLog.id_baris,
                  ip_address: selectedAuditLog.ip_address,
                  keterangan: selectedAuditLog.nilai_baru
                },
                null,
                2
              )}
            </pre>
            <button type="button" onClick={() => setSelectedAuditLog(null)} className="btn btn-secondary" style={{ width: '100%' }}>
              Tutup
            </button>
          </div>
        </div>
      )}

      {showDownloadConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="dash-card" style={{ maxWidth: '460px', width: '100%' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem' }}>Ekspor Log Audit (CSV)</h3>
            <p style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '1.25rem' }}>
              Unduh {auditLogs.length} baris catatan aktivitas ke perangkat Anda dalam format CSV?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowDownloadConfirm(false)} className="btn btn-secondary">
                Batal
              </button>
              <button type="button" onClick={handleDownloadCsv} className="btn btn-primary">
                Unduh CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperadminAuditView;
