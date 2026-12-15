import React, { useCallback, useEffect, useState } from 'react';
import { publicRsApi, simrsApi } from '../api/endpoints';
import { pesanErrorApi } from '../api/errors';
import type { JadwalPublikItem, LayananPublikItem } from '../api/types';
import { BrandMark } from '../components/common/BrandMark';
import { StatePanel } from '../components/common/StatePanel';
import { TableSearch } from '../components/common/TableSearch';
import { barisCocok } from '../components/common/tableSearchUtils';
import { formatRupiah, formatTanggalId } from '../utils/validators';

interface PatientPortalPageProps {
  theme: string;
  onToggleTheme: () => void;
  onBackToPublic: () => void;
  onLogout: () => void;
}

export const PatientPortalPage: React.FC<PatientPortalPageProps> = ({
  onBackToPublic,
  onLogout
}) => {
  const [tab, setTab] = useState<'ringkasan' | 'penunjang' | 'tagihan' | 'reservasi-baru'>('ringkasan');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [portalData, setPortalData] = useState<Record<string, unknown> | null>(null);

  const [jadwalList, setJadwalList] = useState<JadwalPublikItem[]>([]);
  const [layananList, setLayananList] = useState<LayananPublikItem[]>([]);
  const [jadwalId, setJadwalId] = useState('');
  const [layananId, setLayananId] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [bookingErr, setBookingErr] = useState<string | null>(null);
  const [portalReservasiQuery, setPortalReservasiQuery] = useState('');
  const [portalKunjunganQuery, setPortalKunjunganQuery] = useState('');
  const [portalPenunjangQuery, setPortalPenunjangQuery] = useState('');
  const [portalTagihanQuery, setPortalTagihanQuery] = useState('');

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, jRes, lRes] = await Promise.all([
        simrsApi.portalPasien(),
        publicRsApi.listJadwal(),
        publicRsApi.listLayanan()
      ]);
      setPortalData(pRes.data.data);
      const jRows = jRes.data.data ?? [];
      const lRows = lRes.data.data ?? [];
      setJadwalList(jRows);
      setLayananList(lRows);
      if (jRows[0]) setJadwalId(jRows[0].jadwal_id);
      if (lRows[0]) setLayananId(lRows[0].layanan_id);
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal memuat data portal kesehatan pasien.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const profil = (portalData?.profil as Record<string, unknown> | null) ?? null;
  const reservasi = (portalData?.reservasi as Record<string, unknown>[] | undefined) ?? [];
  const kunjungan = (portalData?.kunjungan as Record<string, unknown>[] | undefined) ?? [];
  const penunjang = (portalData?.penunjang as Record<string, unknown>[] | undefined) ?? [];
  const tagihan = (portalData?.tagihan as Record<string, unknown>[] | undefined) ?? [];

  const reservasiTampil = reservasi.filter((r) =>
    barisCocok(r, portalReservasiQuery, [
      'nama_unit',
      'nama_dokter',
      'nama_layanan',
      'tanggal',
      'estimasi_jam',
      'nomor_antrean',
      'status'
    ])
  );
  const kunjunganTampil = kunjungan.filter((k) =>
    barisCocok(k, portalKunjunganQuery, [
      'nama_unit',
      'jenis_kunjungan',
      'nama_dpjp',
      'status',
      'tgl_masuk',
      'asesmen',
      'rencana'
    ])
  );
  const penunjangTampil = penunjang.filter((p) =>
    barisCocok(p, portalPenunjangQuery, [
      'jenis',
      'nama_layanan',
      'status_detail',
      'hasil_rad_kesan',
      'hasil_rad_temuan',
      'hasil_lab_json'
    ])
  );
  const tagihanTampil = tagihan.filter((t) =>
    barisCocok(t, portalTagihanQuery, [
      'nama_unit',
      'jenis_kunjungan',
      'status',
      'tgl_terbit',
      'total_tagihan',
      'total_dibayar'
    ])
  );

  const handleBookFromPortal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingErr(null);
    setBookingMsg(null);
    const pasienId = String(profil?.pasien_id ?? '');
    if (!pasienId) {
      setBookingErr('Profil pasien belum terhubung pada akun ini.');
      return;
    }
    if (!jadwalId || !layananId) {
      setBookingErr('Pilih jadwal dan layanan pemeriksaan.');
      return;
    }
    setBookingLoading(true);
    try {
      const res = await publicRsApi.buatReservasi({
        pasien_id: pasienId,
        jadwal_id: jadwalId,
        layanan_id: layananId,
        metode_daftar: 'ONLINE'
      });
      setBookingMsg(
        `Reservasi berhasil dibuat. Nomor Antrean #${String(res.data.data.nomor_antrean ?? '-')} pukul ${String(res.data.data.estimasi_jam ?? '-')} WIB.`
      );
      await loadPortal();
      setTab('ringkasan');
    } catch (err) {
      setBookingErr(pesanErrorApi(err, 'Gagal membuat reservasi baru.'));
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)' }}>
      <header className="site-header">
        <div className="container-wide site-header-inner">
          <BrandMark subtitle="Portal Kesehatan Pasien (Rekam Medis Personal)" />
          <div className="header-actions">
            <button type="button" className="btn btn-outline" onClick={onBackToPublic}>
              Web Publik RS
            </button>
            <button type="button" className="btn btn-danger" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container-wide" style={{ padding: '2rem 1.5rem 4rem', flex: 1 }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="section-index">Rekam Medis Pasien</span>
          <h1 style={{ fontSize: '1.85rem' }}>
            {profil ? String(profil.nama ?? 'Pasien') : 'Portal Pasien FTSD Medical Center'}
          </h1>
          {profil && (
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }} className="tabular-nums">
              No. RM: <strong>{String(profil.no_rm ?? '-')}</strong> • NIK: {String(profil.nik ?? '-')} • Alamat:{' '}
              {String(profil.alamat ?? 'Belum dilengkapi')}
            </p>
          )}
        </div>

        <div className="simrs-subtabs" role="tablist" aria-label="Menu portal pasien">
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={tab === 'ringkasan'}
            onClick={() => setTab('ringkasan')}
          >
            Reservasi &amp; Kunjungan ({kunjungan.length})
          </button>
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={tab === 'penunjang'}
            onClick={() => setTab('penunjang')}
          >
            Hasil Lab &amp; Radiologi ({penunjang.length})
          </button>
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={tab === 'tagihan'}
            onClick={() => setTab('tagihan')}
          >
            Tagihan &amp; Pembayaran ({tagihan.length})
          </button>
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={tab === 'reservasi-baru'}
            onClick={() => setTab('reservasi-baru')}
          >
            Buat Janji Poliklinik
          </button>
        </div>

        {bookingMsg && <div className="banner-alert banner-ok">{bookingMsg}</div>}

        {loading ? (
          <StatePanel kind="loading" title="Memuat riwayat medis dan reservasi Anda..." />
        ) : error ? (
          <StatePanel kind="error" title="Gagal Memuat Data Portal Pasien" description={error} onRetry={loadPortal} />
        ) : (
          <>
            {tab === 'ringkasan' && (
              <div>
                <div className="surface-card">
                  <div className="surface-card-header">
                    <h2 style={{ fontSize: '1.1rem' }}>Antrean &amp; Reservasi Poliklinik</h2>
                  </div>
                  {reservasi.length === 0 ? (
                    <div className="surface-card-body">
                      <StatePanel
                        kind="empty"
                        title="Belum ada jadwal reservasi poliklinik"
                        actionLabel="Buat Janji Poliklinik"
                        onAction={() => setTab('reservasi-baru')}
                      />
                    </div>
                  ) : (
                    <>
                      <div style={{ padding: '0.75rem 1.25rem 0' }}>
                        <TableSearch
                          value={portalReservasiQuery}
                          onChange={setPortalReservasiQuery}
                          placeholder="Cari poli, dokter, layanan, tanggal, atau status..."
                          ariaLabel="Cari reservasi poliklinik"
                        />
                      </div>
                      <div className="table-scroll">
                        <table className="clinical-table">
                          <thead>
                            <tr>
                              <th>Tanggal &amp; Jam</th>
                              <th>No. Antrean</th>
                              <th>Poliklinik &amp; Dokter</th>
                              <th>Layanan</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reservasiTampil.length === 0 ? (
                              <tr>
                                <td colSpan={5} style={{ textAlign: 'center' }}>
                                  Tidak ada data yang cocok dengan pencarian.
                                </td>
                              </tr>
                            ) : (
                              reservasiTampil.map((r) => (
                                <tr key={String(r.reservasi_id)}>
                                  <td className="tabular-nums">
                                    <strong>{formatTanggalId(String(r.tanggal ?? ''))}</strong>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                                      Estimasi {String(r.estimasi_jam ?? '-')} WIB
                                    </div>
                                  </td>
                                  <td className="tabular-nums">
                                    <strong>#{String(r.nomor_antrean ?? '-')}</strong>
                                  </td>
                                  <td>
                                    <strong>{String(r.nama_unit ?? 'Poliklinik')}</strong>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                                      {String(r.nama_dokter ?? '-')}
                                    </div>
                                  </td>
                                  <td>{String(r.nama_layanan ?? '-')}</td>
                                  <td>
                                    <span className="status-tag tag-info">{String(r.status ?? '-')}</span>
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

                <div className="surface-card">
                  <div className="surface-card-header">
                    <h2 style={{ fontSize: '1.1rem' }}>Riwayat Kunjungan &amp; Ringkasan Pemeriksaan</h2>
                  </div>
                  {kunjungan.length === 0 ? (
                    <div className="surface-card-body">
                      <StatePanel kind="empty" title="Belum ada riwayat pemeriksaan medis tercatat." />
                    </div>
                  ) : (
                    <>
                      <div style={{ padding: '0.75rem 1.25rem 0' }}>
                        <TableSearch
                          value={portalKunjunganQuery}
                          onChange={setPortalKunjunganQuery}
                          placeholder="Cari unit, jenis kunjungan, DPJP, atau status..."
                          ariaLabel="Cari riwayat kunjungan"
                        />
                      </div>
                      <div className="table-scroll">
                        <table className="clinical-table">
                          <thead>
                            <tr>
                              <th>Tanggal Masuk</th>
                              <th>Jenis &amp; Unit</th>
                              <th>DPJP</th>
                              <th>Tanda Vital</th>
                              <th>Asesmen &amp; Rencana Terapi</th>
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
                                    <strong>{String(k.nama_unit ?? '-')}</strong>
                                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                                      {String(k.jenis_kunjungan ?? '')} • {String(k.status ?? '')}
                                    </div>
                                  </td>
                                  <td>{String(k.nama_dpjp ?? '-')}</td>
                                  <td className="tabular-nums">
                                    {k.sistolik
                                      ? `TD ${String(k.sistolik)}/${String(k.diastolik)} mmHg, Nadi ${String(k.nadi ?? '-')}/mnt, Suhu ${String(k.suhu ?? '-')} C`
                                      : 'Belum diukur'}
                                  </td>
                                  <td>
                                    <div>
                                      <strong>Asesmen:</strong> {String(k.asesmen ?? 'Menunggu pemeriksaan dokter')}
                                    </div>
                                    {Boolean(k.rencana) && (
                                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                                        <strong>Rencana:</strong> {String(k.rencana)}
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
            )}

            {tab === 'penunjang' && (
              <div className="surface-card">
                <div className="surface-card-header">
                  <h2 style={{ fontSize: '1.1rem' }}>Hasil Pemeriksaan Laboratorium &amp; Radiologi</h2>
                </div>
                {penunjang.length === 0 ? (
                  <div className="surface-card-body">
                    <StatePanel kind="empty" title="Belum ada pemeriksaan laboratorium atau radiologi pada rekam medis Anda." />
                  </div>
                ) : (
                  <>
                    <div style={{ padding: '0.75rem 1.25rem 0' }}>
                      <TableSearch
                        value={portalPenunjangQuery}
                        onChange={setPortalPenunjangQuery}
                        placeholder="Cari kategori, pemeriksaan, status, atau hasil..."
                        ariaLabel="Cari hasil laboratorium dan radiologi"
                      />
                    </div>
                    <div className="table-scroll">
                      <table className="clinical-table">
                        <thead>
                          <tr>
                            <th>Waktu Order</th>
                            <th>Kategori</th>
                            <th>Pemeriksaan</th>
                            <th>Status</th>
                            <th>Hasil / Kesan Diagnostik</th>
                          </tr>
                        </thead>
                        <tbody>
                          {penunjangTampil.length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center' }}>
                                Tidak ada data yang cocok dengan pencarian.
                              </td>
                            </tr>
                          ) : (
                            penunjangTampil.map((p) => {
                              let labRows: Array<{ parameter?: string; nilai?: string; satuan?: string; flag?: string }> = [];
                              if (typeof p.hasil_lab_json === 'string' && p.hasil_lab_json) {
                                try {
                                  labRows = JSON.parse(p.hasil_lab_json);
                                } catch {
                                  labRows = [];
                                }
                              }
                              return (
                                <tr key={String(p.order_detail_id)}>
                                  <td className="tabular-nums">{formatTanggalId(String(p.waktu_order ?? ''))}</td>
                                  <td>
                                    <span className="status-tag tag-info">{String(p.jenis ?? '')}</span>
                                  </td>
                                  <td>
                                    <strong>{String(p.nama_layanan ?? '-')}</strong>
                                  </td>
                                  <td>
                                    <span className={`status-tag ${p.status_detail === 'SELESAI' ? 'tag-ok' : 'tag-warn'}`}>
                                      {String(p.status_detail ?? '-')}
                                    </span>
                                  </td>
                                  <td>
                                    {labRows.length > 0 ? (
                                      <ul style={{ listStyle: 'none', fontSize: '0.82rem' }}>
                                        {labRows.map((lr, idx) => (
                                          <li key={idx} className="tabular-nums">
                                            {lr.parameter}: <strong>{lr.nilai}</strong> {lr.satuan ?? ''} ({lr.flag ?? 'NORMAL'})
                                          </li>
                                        ))}
                                      </ul>
                                    ) : p.hasil_rad_kesan ? (
                                      <div style={{ fontSize: '0.83rem' }}>
                                        <div><strong>Temuan:</strong> {String(p.hasil_rad_temuan ?? '-')}</div>
                                        <div><strong>Kesan:</strong> {String(p.hasil_rad_kesan)}</div>
                                      </div>
                                    ) : (
                                      <span style={{ color: 'var(--ink-muted)' }}>Menunggu validasi hasil instalasi penunjang</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === 'tagihan' && (
              <div className="surface-card">
                <div className="surface-card-header">
                  <h2 style={{ fontSize: '1.1rem' }}>Riwayat Tagihan Pelayanan Rumah Sakit</h2>
                </div>
                {tagihan.length === 0 ? (
                  <div className="surface-card-body">
                    <StatePanel kind="empty" title="Belum ada tagihan pelayanan tercatat." />
                  </div>
                ) : (
                  <>
                    <div style={{ padding: '0.75rem 1.25rem 0' }}>
                      <TableSearch
                        value={portalTagihanQuery}
                        onChange={setPortalTagihanQuery}
                        placeholder="Cari unit, status, tanggal, atau jumlah tagihan..."
                        ariaLabel="Cari riwayat tagihan"
                      />
                    </div>
                    <div className="table-scroll">
                      <table className="clinical-table">
                        <thead>
                          <tr>
                            <th>Tanggal Terbit</th>
                            <th>Unit Pelayanan</th>
                            <th>Total Tagihan</th>
                            <th>Telah Dibayar</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tagihanTampil.length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center' }}>
                                Tidak ada data yang cocok dengan pencarian.
                              </td>
                            </tr>
                          ) : (
                            tagihanTampil.map((t) => (
                              <tr key={String(t.tagihan_id)}>
                                <td className="tabular-nums">{formatTanggalId(String(t.tgl_terbit ?? ''))}</td>
                                <td>{String(t.nama_unit ?? t.jenis_kunjungan ?? '-')}</td>
                                <td className="tabular-nums">
                                  <strong>{formatRupiah(t.total_tagihan)}</strong>
                                </td>
                                <td className="tabular-nums">{formatRupiah(t.total_dibayar)}</td>
                                <td>
                                  <span className={`status-tag ${t.status === 'LUNAS' ? 'tag-ok' : 'tag-warn'}`}>
                                    {String(t.status ?? '-')}
                                  </span>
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
            )}

            {tab === 'reservasi-baru' && (
              <div className="surface-card" style={{ maxWidth: '640px' }}>
                <div className="surface-card-header">
                  <h2 style={{ fontSize: '1.1rem' }}>Pendaftaran Poliklinik dari Akun Pasien</h2>
                </div>
                <div className="surface-card-body">
                  {bookingErr && <div className="banner-alert banner-error">{bookingErr}</div>}
                  <form onSubmit={handleBookFromPortal}>
                    <div className="field-group">
                      <label className="field-label" htmlFor="pt-jadwal">
                        Pilih Jadwal Praktik Dokter *
                      </label>
                      <select
                        id="pt-jadwal"
                        className="field-select"
                        value={jadwalId}
                        onChange={(e) => setJadwalId(e.target.value)}
                        required
                      >
                        {jadwalList.map((j) => (
                          <option key={j.jadwal_id} value={j.jadwal_id} disabled={j.sisa_kuota <= 0}>
                            {formatTanggalId(String(j.tanggal))} ({j.jam_mulai}-{j.jam_selesai}) • {j.nama_staf ?? 'Dokter'} • {j.nama_unit ?? 'Poli'} (Sisa {j.sisa_kuota})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="pt-layanan">
                        Layanan Pemeriksaan *
                      </label>
                      <select
                        id="pt-layanan"
                        className="field-select"
                        value={layananId}
                        onChange={(e) => setLayananId(e.target.value)}
                        required
                      >
                        {layananList.map((l) => (
                          <option key={l.layanan_id} value={l.layanan_id}>
                            {l.nama} ({formatRupiah(l.harga)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="btn btn-navy" disabled={bookingLoading}>
                      {bookingLoading ? 'Memproses Reservasi...' : 'Daftar Antrean Sekarang'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
