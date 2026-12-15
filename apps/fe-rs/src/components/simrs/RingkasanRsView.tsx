import React, { useCallback, useEffect, useState } from 'react';
import { publicRsApi, simrsApi } from '../../api/endpoints';
import { pesanErrorApi } from '../../api/errors';
import type { DirektoriRumahSakitResponse } from '../../api/types';
import { StatePanel } from '../common/StatePanel';
import { TableSearch } from '../common/TableSearch';
import { barisCocok } from '../common/tableSearchUtils';
import { getRolePermissions } from '../../utils/rbac';
import { formatTanggalId } from '../../utils/validators';

interface RingkasanRsViewProps {
  effectiveProfile: string;
  onNavigateModule: (moduleKey: string) => void;
}

export const RingkasanRsView: React.FC<RingkasanRsViewProps> = ({ effectiveProfile, onNavigateModule }) => {
  const perms = getRolePermissions(effectiveProfile);
  const [direktori, setDirektori] = useState<DirektoriRumahSakitResponse | null>(null);
  const [kunjunganTerbaru, setKunjunganTerbaru] = useState<Record<string, unknown>[]>([]);
  const [totalKunjungan, setTotalKunjungan] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kunjunganQuery, setKunjunganQuery] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dirRes, kjRes] = await Promise.all([
        publicRsApi.direktori(),
        simrsApi.listKunjungan({ page: 1, limit: 8 })
      ]);
      setDirektori(dirRes.data.data);
      setKunjunganTerbaru(kjRes.data.data ?? []);
      setTotalKunjungan(Number(kjRes.data.meta?.total ?? kjRes.data.data?.length ?? 0));
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal memuat ringkasan operasional rumah sakit.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  if (loading) {
    return <StatePanel kind="loading" title="Menyinkronkan indikator operasional rumah sakit..." />;
  }

  if (error) {
    return <StatePanel kind="error" title="Gagal Memuat Pusat Control" description={error} onRetry={loadSummary} />;
  }

  const rk = direktori?.ringkasan;
  const kunjunganTampil = kunjunganTerbaru.filter((k) =>
    barisCocok(k, kunjunganQuery, [
      'nama_pasien',
      'no_rm',
      'jenis_kunjungan',
      'nama_unit',
      'dpjp_nama',
      'status',
      'triase_level',
      'no_bed',
      'nama_ruangan_ranap'
    ])
  );

  return (
    <div>
      <div className="bed-summary-strip" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="metric-tile">
          <div className="metric-tile-label">Total Kunjungan RS</div>
          <div className="metric-tile-value">{totalKunjungan}</div>
          <div style={{ marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateModule('admisi')}>
              Buka Admisi &amp; Pasien
            </button>
          </div>
        </div>

        <div className="metric-tile">
          <div className="metric-tile-label">Ketersediaan Bed Rawat Inap</div>
          <div className="metric-tile-value" style={{ color: 'var(--status-ok)' }}>
            {rk?.bed_kosong ?? 0} / {rk?.total_bed ?? 0}
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateModule('igd-ranap')}>
              Kelola Bangsal &amp; IGD
            </button>
          </div>
        </div>

        <div className="metric-tile">
          <div className="metric-tile-label">Unit Klinis &amp; Tenaga Medis</div>
          <div className="metric-tile-value">
            {rk?.total_unit ?? 0} Unit • {rk?.total_dokter ?? 0} Medis
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            {perms.modules.includes('klinis') ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateModule('klinis')}>
                Buka RME &amp; Penunjang
              </button>
            ) : (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateModule('farmasi-kasir')}>
                Buka Kasir &amp; Tagihan
              </button>
            )}
          </div>
        </div>

        {(perms.canDispatchAmbulans || perms.canManageAmbulans) && (
          <div className="metric-tile">
            <div className="metric-tile-label">Armada Ambulans Siaga</div>
            <div className="metric-tile-value">
              {rk?.ambulans_siap ?? 0} / {rk?.total_ambulans ?? 0} Unit
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateModule('igd-ranap')}>
                Jadwal &amp; Evakuasi
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="surface-card">
        <div className="surface-card-header">
          <div>
            <h2 style={{ fontSize: '1.1rem' }}>Kunjungan Pasien Terbaru</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Menampilkan aktivitas kunjungan Rawat Jalan, IGD, dan Rawat Inap langsung dari tabel Kunjungan.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadSummary}>
            Muat Ulang Data
          </button>
        </div>

        {kunjunganTerbaru.length === 0 ? (
          <div className="surface-card-body">
            <StatePanel
              kind="empty"
              title="Belum ada kunjungan pasien tercatat"
              actionLabel="Daftarkan Kunjungan Pasien"
              onAction={() => onNavigateModule('admisi')}
            />
          </div>
        ) : (
          <>
            <div style={{ padding: '0.75rem 1.25rem 0' }}>
              <TableSearch
                value={kunjunganQuery}
                onChange={setKunjunganQuery}
                placeholder="Cari pasien, No. RM, unit, atau status..."
                ariaLabel="Cari kunjungan pasien terbaru"
              />
            </div>
            <div className="table-scroll">
              <table className="clinical-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Pasien &amp; No. RM</th>
                    <th>Jenis Layanan</th>
                    <th>Unit &amp; DPJP</th>
                    <th>Status Klinis</th>
                  </tr>
                </thead>
                <tbody>
                  {kunjunganTampil.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center' }}>
                        Tidak ada data yang cocok dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    kunjunganTampil.map((k) => (
                      <tr key={String(k.kunjungan_id)}>
                        <td className="tabular-nums">{formatTanggalId(String(k.tgl_masuk ?? ''))}</td>
                        <td>
                          <strong>{String(k.nama_pasien ?? '-')}</strong>
                          <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                            No. RM: {String(k.no_rm ?? '-')}
                          </div>
                        </td>
                        <td>
                          <span className={`status-tag ${k.jenis_kunjungan === 'IGD' ? 'tag-warn' : 'tag-info'}`}>
                            {String(k.jenis_kunjungan ?? '-')}
                          </span>
                          {Boolean(k.triase_level) && (
                            <span className="status-tag tag-danger" style={{ marginLeft: '0.35rem' }}>
                              Triase {String(k.triase_level)}
                            </span>
                          )}
                        </td>
                        <td>
                          <strong>{String(k.nama_unit ?? '-')}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                            {String(k.dpjp_nama ?? '-')}
                          </div>
                        </td>
                        <td>
                          <span className={`status-tag ${k.status === 'SELESAI' ? 'tag-ok' : 'tag-neutral'}`}>
                            {String(k.status ?? '-')}
                          </span>
                          {Boolean(k.no_bed) && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--brand-teal)', marginTop: '0.2rem' }}>
                              Bed {String(k.no_bed)} ({String(k.nama_ruangan_ranap ?? '')})
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
