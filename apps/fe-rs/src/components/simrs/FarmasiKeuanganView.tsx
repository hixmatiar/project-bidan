import React, { useCallback, useEffect, useState } from 'react';
import { simrsApi } from '../../api/endpoints';
import { pesanErrorApi } from '../../api/errors';
import type { PaginationMeta } from '../../api/types';
import { ModalDialog } from '../common/ModalDialog';
import { PaginationBar } from '../common/PaginationBar';
import { StatePanel } from '../common/StatePanel';
import { TableSearch } from '../common/TableSearch';
import { barisCocok } from '../common/tableSearchUtils';
import { getRolePermissions } from '../../utils/rbac';
import { formatRupiah, formatTanggalId, getTodayIsoWib } from '../../utils/validators';

interface FarmasiKeuanganViewProps {
  effectiveProfile: string;
}

export const FarmasiKeuanganView: React.FC<FarmasiKeuanganViewProps> = ({ effectiveProfile }) => {
  const perms = getRolePermissions(effectiveProfile);
  const canFarmasi = perms.farmasiKasirSubtabs.includes('obat');
  const canDispense = perms.canDispenseResep;
  const canAdminObat = perms.canManageObat;
  const canKasir = perms.canUseKasir;

  const [subtab, setSubtab] = useState<'obat' | 'resep' | 'kasir' | 'klaim'>(
    perms.farmasiKasirSubtabs[0] ?? 'obat'
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!perms.farmasiKasirSubtabs.includes(subtab)) {
      setSubtab(perms.farmasiKasirSubtabs[0] ?? 'obat');
    }
  }, [subtab, perms.farmasiKasirSubtabs]);

  // Subtab 1: Obat & Multi-Gudang
  const [obatRows, setObatRows] = useState<Record<string, unknown>[]>([]);
  const [obatMeta, setObatMeta] = useState<PaginationMeta | null>(null);
  const [obatPage, setObatPage] = useState(1);
  const [obatPerPage, setObatPerPage] = useState(10);
  const [obatQuery, setObatQuery] = useState('');
  const [obatLoading, setObatLoading] = useState(false);
  const [obatError, setObatError] = useState<string | null>(null);

  const [gudangList, setGudangList] = useState<Record<string, unknown>[]>([]);
  const [selectedGudangId, setSelectedGudangId] = useState('');
  const [stokGudangRows, setStokGudangRows] = useState<Record<string, unknown>[]>([]);
  const [batchStokQuery, setBatchStokQuery] = useState('');

  const [modalObatOpen, setModalObatOpen] = useState(false);
  const [obKode, setObKode] = useState('');
  const [obGenerik, setObGenerik] = useState('');
  const [obDagang, setObDagang] = useState('');
  const [obKategori, setObKategori] = useState('OBAT_KERAS');
  const [obBentuk, setObBentuk] = useState('TABLET');
  const [obSatuan, setObSatuan] = useState('tablet');
  const [obMin, setObMin] = useState(20);
  const [obAwal, setObAwal] = useState(100);
  const [obHarga, setObHarga] = useState(5000);

  const [restockTarget, setRestockTarget] = useState<Record<string, unknown> | null>(null);
  const [rsJenis, setRsJenis] = useState<'MASUK' | 'KELUAR'>('MASUK');
  const [rsJumlah, setRsJumlah] = useState(50);
  const [rsKet, setRsKet] = useState('Penerimaan pengadaan farmasi RS');

  // Subtab 2: Resep
  const [resepRows, setResepRows] = useState<Record<string, unknown>[]>([]);
  const [resepQuery, setResepQuery] = useState('');
  const [resepLoading, setResepLoading] = useState(false);
  const [resepError, setResepError] = useState<string | null>(null);

  // Subtab 3: Kasir & Tagihan
  const [tagihanRows, setTagihanRows] = useState<Record<string, unknown>[]>([]);
  const [tagihanMeta, setTagihanMeta] = useState<PaginationMeta | null>(null);
  const [tagihanPage, setTagihanPage] = useState(1);
  const [tagihanPerPage, setTagihanPerPage] = useState(10);
  const [tagihanStatus, setTagihanStatus] = useState('');
  const [tagihanQuery, setTagihanQuery] = useState('');
  const [tagihanLoading, setTagihanLoading] = useState(false);
  const [tagihanError, setTagihanError] = useState<string | null>(null);

  const [bayarTarget, setBayarTarget] = useState<Record<string, unknown> | null>(null);
  const [byJumlah, setByJumlah] = useState(0);
  const [byMetode, setByMetode] = useState<'TUNAI' | 'QRIS' | 'TRANSFER' | 'KARTU' | 'BPJS' | 'ASURANSI'>('TUNAI');

  // Subtab 4: Klaim Penjamin (BPJS / Asuransi)
  const [klaimRows, setKlaimRows] = useState<Record<string, unknown>[]>([]);
  const [klaimQuery, setKlaimQuery] = useState('');
  const [klaimMeta, setKlaimMeta] = useState<PaginationMeta | null>(null);
  const [klaimPage, setKlaimPage] = useState(1);
  const [klaimPerPage, setKlaimPerPage] = useState(10);
  const [klaimLoading, setKlaimLoading] = useState(false);
  const [klaimError, setKlaimError] = useState<string | null>(null);
  const [penjamins, setPenjamins] = useState<Record<string, unknown>[]>([]);
  const [modalKlaimOpen, setModalKlaimOpen] = useState(false);
  const [klTagihanId, setKlTagihanId] = useState('');
  const [klPenjaminId, setKlPenjaminId] = useState('');
  const [klSep, setKlSep] = useState('');
  const [klInacbg, setKlInacbg] = useState('INA-CBG-KLS2');
  const [klTarif, setKlTarif] = useState(350000);

  const loadObat = useCallback(async () => {
    if (!canFarmasi) return;
    setObatLoading(true);
    setObatError(null);
    try {
      const res = await simrsApi.listObat({
        page: obatPage,
        limit: obatPerPage,
        ...(obatQuery.trim() ? { q: obatQuery.trim() } : {})
      });
      setObatRows(res.data.data ?? []);
      setObatMeta(res.data.meta ?? null);

      if (canDispense) {
        const gRes = await simrsApi.listGudang();
        const gList = gRes.data.data ?? [];
        setGudangList(gList);
        const targetG = selectedGudangId || String(gList[0]?.gudang_id ?? '');
        if (targetG) {
          if (!selectedGudangId) setSelectedGudangId(targetG);
          const sg = await simrsApi.listStokGudang(targetG);
          setStokGudangRows(sg.data.data ?? []);
        }
      }
    } catch (err) {
      setObatError(pesanErrorApi(err, 'Gagal memuat inventaris farmasi rumah sakit.'));
    } finally {
      setObatLoading(false);
    }
  }, [canFarmasi, canDispense, obatPage, obatPerPage, obatQuery, selectedGudangId]);

  const loadResep = useCallback(async () => {
    if (!canDispense) return;
    setResepLoading(true);
    setResepError(null);
    try {
      const res = await simrsApi.listResep({ limit: 50 });
      setResepRows(res.data.data ?? []);
    } catch (err) {
      setResepError(pesanErrorApi(err, 'Gagal memuat antrean resep farmasi.'));
    } finally {
      setResepLoading(false);
    }
  }, [canDispense]);

  const loadTagihan = useCallback(async () => {
    if (!canKasir) return;
    setTagihanLoading(true);
    setTagihanError(null);
    try {
      const res = await simrsApi.listTagihan({
        page: tagihanPage,
        limit: tagihanPerPage,
        ...(tagihanStatus ? { status: tagihanStatus } : {}),
        ...(tagihanQuery.trim() ? { q: tagihanQuery.trim() } : {})
      });
      const rows = res.data.data ?? [];
      setTagihanRows(rows);
      setTagihanMeta(res.data.meta ?? null);
      if (rows[0]) setKlTagihanId((prev) => prev || String(rows[0]!.tagihan_id));
    } catch (err) {
      setTagihanError(pesanErrorApi(err, 'Gagal memuat daftar tagihan kasir.'));
    } finally {
      setTagihanLoading(false);
    }
  }, [canKasir, tagihanPage, tagihanPerPage, tagihanStatus, tagihanQuery]);

  const loadKlaim = useCallback(async () => {
    if (!canKasir) return;
    setKlaimLoading(true);
    setKlaimError(null);
    try {
      const [klRes, pjRes] = await Promise.all([
        simrsApi.listKlaimPenjamin({ page: klaimPage, limit: klaimPerPage }),
        simrsApi.listPenjamin()
      ]);
      setKlaimRows(klRes.data.data ?? []);
      setKlaimMeta(klRes.data.meta ?? null);
      const pjs = pjRes.data.data ?? [];
      setPenjamins(pjs);
      const bpjs = pjs.find((p) => String(p.jenis ?? '') === 'BPJS') ?? pjs[0];
      if (bpjs) setKlPenjaminId((prev) => prev || String(bpjs.penjamin_id));

      simrsApi
        .listTagihan({ page: 1, limit: 50 })
        .then((tgRes) => {
          const tgs = tgRes.data.data ?? [];
          if (tgs.length > 0) {
            setTagihanRows((prev) => (prev.length > 0 ? prev : tgs));
            setKlTagihanId((prev) => prev || String(tgs[0]!.tagihan_id));
          }
        })
        .catch(() => {});
    } catch (err) {
      setKlaimError(pesanErrorApi(err, 'Gagal memuat daftar klaim penjamin.'));
    } finally {
      setKlaimLoading(false);
    }
  }, [canKasir, klaimPage, klaimPerPage]);

  useEffect(() => {
    if (subtab === 'obat') void loadObat();
    if (subtab === 'resep') void loadResep();
    if (subtab === 'kasir') void loadTagihan();
    if (subtab === 'klaim') void loadKlaim();
  }, [subtab, loadObat, loadResep, loadTagihan, loadKlaim]);

  const handleAddObat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await simrsApi.tambahObat({
        kode: obKode.trim().toUpperCase(),
        nama_generik: obGenerik.trim(),
        nama_dagang: obDagang.trim() || obGenerik.trim(),
        kategori: obKategori,
        bentuk: obBentuk,
        satuan: obSatuan,
        stok_minimum: Number(obMin),
        stok_awal: Number(obAwal),
        harga_jual: Number(obHarga)
      });
      setFeedback({ type: 'ok', text: `Item farmasi ${obGenerik} berhasil ditambahkan.` });
      setModalObatOpen(false);
      setObKode('');
      setObGenerik('');
      setObDagang('');
      await loadObat();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menambahkan obat baru.') });
    }
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget) return;
    try {
      await simrsApi.restockObat(String(restockTarget.obat_id), {
        ...(selectedGudangId ? { gudang_id: selectedGudangId } : {}),
        jenis: rsJenis,
        jumlah: Number(rsJumlah),
        keterangan: rsKet.trim()
      });
      setFeedback({ type: 'ok', text: `Mutasi stok ${rsJenis} berhasil dicatat.` });
      setRestockTarget(null);
      await loadObat();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal mencatat mutasi stok.') });
    }
  };

  const handleBayar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bayarTarget || byJumlah <= 0) return;
    try {
      await simrsApi.bayarTagihan(String(bayarTarget.tagihan_id), {
        jumlah: Number(byJumlah),
        metode: byMetode,
        jenis: 'PELUNASAN'
      });
      setFeedback({ type: 'ok', text: 'Pembayaran tagihan berhasil dibukukan ke kasir rumah sakit.' });
      setBayarTarget(null);
      await loadTagihan();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal memproses pembayaran tagihan.') });
    }
  };

  const handleCreateKlaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!klTagihanId || !klPenjaminId) return;
    try {
      await simrsApi.buatKlaimPenjamin({
        tagihan_id: klTagihanId,
        penjamin_id: klPenjaminId,
        no_sep: klSep.trim() || `SEP-FTSD-${Date.now().toString().slice(-6)}`,
        kode_grup_tarif: klInacbg.trim(),
        tarif_klaim: Number(klTarif),
        status: 'DIAJUKAN',
        tgl_ajuan: getTodayIsoWib()
      });
      setFeedback({ type: 'ok', text: 'Pengajuan klaim SEP penjamin berhasil disimpan.' });
      setModalKlaimOpen(false);
      setKlSep('');
      await loadKlaim();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal mengajukan klaim penjamin.') });
    }
  };

  const stokBatchTampil = stokGudangRows.filter((sb) =>
    barisCocok(sb, batchStokQuery, ['no_batch', 'nama_generik', 'nama_obat', 'tgl_kedaluwarsa', 'jumlah'])
  );
  const resepTampil = resepRows.filter((r) =>
    barisCocok(r, resepQuery, [
      'nama_pasien',
      'no_rm',
      'nama_obat',
      'nama_dagang',
      'nama_generik',
      'status_penyerahan',
      'status'
    ])
  );
  const klaimTampil = klaimRows.filter((kl) =>
    barisCocok(kl, klaimQuery, ['no_sep', 'nama_pasien', 'nama_penjamin', 'kode_grup_tarif', 'status'])
  );

  return (
    <div>
      <div className="simrs-subtabs" role="tablist" aria-label="Submodul farmasi dan keuangan">
        {canFarmasi && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'obat'}
            onClick={() => setSubtab('obat')}
          >
            Inventaris Obat &amp; Multi-Gudang
          </button>
        )}
        {canDispense && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'resep'}
            onClick={() => setSubtab('resep')}
          >
            Penyerahan Resep Farmasi
          </button>
        )}
        {canKasir && (
          <>
            <button
              type="button"
              role="tab"
              className="subtab-btn"
              aria-selected={subtab === 'kasir'}
              onClick={() => setSubtab('kasir')}
            >
              Kasir &amp; Tagihan Pasien
            </button>
            <button
              type="button"
              role="tab"
              className="subtab-btn"
              aria-selected={subtab === 'klaim'}
              onClick={() => setSubtab('klaim')}
            >
              Klaim BPJS &amp; Penjamin
            </button>
          </>
        )}
      </div>

      {feedback && (
        <div className={`banner-alert ${feedback.type === 'ok' ? 'banner-ok' : 'banner-error'}`}>
          {feedback.text}
        </div>
      )}

      {subtab === 'obat' && canFarmasi && (
        <div>
          <div className="surface-card">
            <div className="surface-card-header">
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label htmlFor="ob-q" className="field-label">
                  Cari Obat/Alkes:
                </label>
                <input
                  id="ob-q"
                  type="text"
                  className="field-input"
                  style={{ width: '260px', minHeight: '40px' }}
                  placeholder="Nama generik, dagang, kode..."
                  value={obatQuery}
                  onChange={(e) => {
                    setObatQuery(e.target.value);
                    setObatPage(1);
                  }}
                />
              </div>
              {canAdminObat && (
                <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalObatOpen(true)}>
                  Tambah Item Farmasi
                </button>
              )}
            </div>

            {obatLoading ? (
              <div className="surface-card-body">
                <StatePanel kind="loading" title="Memuat formularium obat rumah sakit..." />
              </div>
            ) : obatError ? (
              <div className="surface-card-body">
                <StatePanel kind="error" title="Gagal Memuat Obat" description={obatError} onRetry={loadObat} />
              </div>
            ) : obatRows.length === 0 ? (
              <div className="surface-card-body">
                <StatePanel kind="empty" title="Tidak ada item obat atau alkes ditemukan." />
              </div>
            ) : (
              <>
                <div className="table-scroll">
                  <table className="clinical-table">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Nama Obat / Alkes</th>
                        <th>Golongan</th>
                        <th>Harga Jual</th>
                        <th>Stok Saat Ini</th>
                        {canAdminObat && <th>Mutasi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {obatRows.map((o) => {
                        const stok = Number(o.stok_saat_ini ?? o.stok_total ?? 0);
                        const min = Number(o.stok_minimum ?? 0);
                        return (
                          <tr key={String(o.obat_id)}>
                            <td>
                              <strong>{String(o.kode)}</strong>
                            </td>
                            <td>
                              <strong>{String(o.nama_dagang ?? o.nama_generik)}</strong>
                              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                                {String(o.nama_generik)} • {String(o.bentuk ?? '')}
                              </div>
                            </td>
                            <td>{String(o.kategori)} ({String(o.golongan ?? '-')})</td>
                            <td className="tabular-nums">{formatRupiah(o.harga_jual)}</td>
                            <td className="tabular-nums">
                              <span className={`status-tag ${stok <= min ? 'tag-danger' : 'tag-ok'}`}>
                                {stok} {String(o.satuan ?? '')}
                              </span>
                            </td>
                            {canAdminObat && (
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setRestockTarget(o)}
                                >
                                  Mutasi Stok
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  meta={obatMeta}
                  page={obatPage}
                  perPage={obatPerPage}
                  rowCount={obatRows.length}
                  loading={obatLoading}
                  onPageChange={setObatPage}
                  onPerPageChange={(n) => {
                    setObatPerPage(n);
                    setObatPage(1);
                  }}
                />
              </>
            )}
          </div>

          {canDispense && gudangList.length > 0 && (
            <div className="surface-card">
              <div className="surface-card-header">
                <h2 style={{ fontSize: '1.05rem' }}>Sebaran Stok Batch Multi-Gudang</h2>
                <select
                  aria-label="Pilih gudang farmasi"
                  className="field-select"
                  style={{ width: 'auto', minHeight: '38px' }}
                  value={selectedGudangId}
                  onChange={async (e) => {
                    const gid = e.target.value;
                    setSelectedGudangId(gid);
                    const sg = await simrsApi.listStokGudang(gid);
                    setStokGudangRows(sg.data.data ?? []);
                  }}
                >
                  {gudangList.map((g) => (
                    <option key={String(g.gudang_id)} value={String(g.gudang_id)}>
                      {String(g.nama)} ({String(g.jenis)})
                    </option>
                  ))}
                </select>
              </div>
              {stokGudangRows.length === 0 ? (
                <div className="surface-card-body">
                  <StatePanel kind="empty" title="Belum ada batch obat aktif pada gudang yang dipilih." />
                </div>
              ) : (
                <>
                  <div style={{ padding: '0.75rem 1.25rem 0' }}>
                    <TableSearch
                      value={batchStokQuery}
                      onChange={setBatchStokQuery}
                      placeholder="Cari no. batch, nama obat, atau tanggal kedaluwarsa..."
                      ariaLabel="Cari batch stok gudang"
                    />
                  </div>
                  <div className="table-scroll">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>No. Batch</th>
                          <th>Obat</th>
                          <th>Kedaluwarsa</th>
                          <th>Sisa Batch</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stokBatchTampil.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center' }}>
                              Tidak ada data yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          stokBatchTampil.map((sb, i) => (
                            <tr key={String(sb.batch_id ?? i)}>
                              <td>
                                <strong>{String(sb.no_batch ?? '-')}</strong>
                              </td>
                              <td>{String(sb.nama_generik ?? sb.nama_obat ?? '-')}</td>
                              <td className="tabular-nums">{formatTanggalId(String(sb.tgl_kedaluwarsa ?? ''))}</td>
                              <td className="tabular-nums">
                                <strong>{String(sb.jumlah ?? 0)}</strong>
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
        </div>
      )}

      {subtab === 'resep' && canDispense && (
        <div className="surface-card">
          <div className="surface-card-header">
            <h2 style={{ fontSize: '1.08rem' }}>Antrean Penyerahan Resep Farmasi Rumah Sakit</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadResep}>
              Segarkan Resep
            </button>
          </div>
          {resepLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat antrean resep pasien..." />
            </div>
          ) : resepError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Resep" description={resepError} onRetry={loadResep} />
            </div>
          ) : resepRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada antrean resep obat yang menunggu penyerahan." />
            </div>
          ) : (
            <>
              <div style={{ padding: '0.75rem 1.25rem 0' }}>
                <TableSearch
                  value={resepQuery}
                  onChange={setResepQuery}
                  placeholder="Cari pasien, No. RM, obat, atau status..."
                  ariaLabel="Cari antrean resep"
                />
              </div>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Pasien</th>
                      <th>Rincian Obat</th>
                      <th>Status Penyerahan</th>
                      <th>Aksi Farmasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resepTampil.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center' }}>
                          Tidak ada data yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      resepTampil.map((r, idx) => {
                        const st = String(r.status_penyerahan ?? r.status ?? 'BELUM_DISERAHKAN');
                        const selesai = st === 'SUDAH_DISERAHKAN' || st === 'DISERAHKAN' || st === 'DITEBUS_LUAR';
                        return (
                          <tr key={`${String(r.resep_id)}-${String(r.obat_id ?? idx)}`}>
                            <td className="tabular-nums">{formatTanggalId(String(r.tanggal ?? ''))}</td>
                            <td>
                              <strong>{String(r.nama_pasien ?? '-')}</strong>
                              <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                                {String(r.no_rm ?? '')}
                              </div>
                            </td>
                            <td>
                              <strong>{String(r.nama_obat ?? r.nama_dagang ?? r.nama_generik ?? 'Resep Klinis')}</strong>
                              {Boolean(r.jumlah) && (
                                <span className="tabular-nums"> • {String(r.jumlah)} {String(r.satuan ?? '')}</span>
                              )}
                            </td>
                            <td>
                              <span className={`status-tag ${selesai ? 'tag-ok' : 'tag-warn'}`}>{st}</span>
                            </td>
                            <td>
                              {!selesai ? (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={async () => {
                                    try {
                                      const payload: Record<string, unknown> = {};
                                      if (selectedGudangId) payload.gudang_id = selectedGudangId;
                                      if (r.obat_id) {
                                        payload.items = [
                                          {
                                            obat_id: String(r.obat_id),
                                            aksi: 'SERAHKAN_PMB',
                                            qty: Math.max(1, Number(r.jumlah ?? 1))
                                          }
                                        ];
                                      }
                                      await simrsApi.serahkanResep(String(r.resep_id), payload);
                                      setFeedback({ type: 'ok', text: 'Obat resep berhasil diserahkan ke pasien.' });
                                      await loadResep();
                                    } catch (err) {
                                      setFeedback({
                                        type: 'err',
                                        text: pesanErrorApi(err, 'Gagal menyerahkan resep farmasi.')
                                      });
                                    }
                                  }}
                                >
                                  Serahkan Farmasi RS
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Selesai</span>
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

      {subtab === 'kasir' && canKasir && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label htmlFor="tg-st" className="field-label">
                Status:
              </label>
              <select
                id="tg-st"
                className="field-select"
                style={{ width: 'auto', minHeight: '40px' }}
                value={tagihanStatus}
                onChange={(e) => {
                  setTagihanStatus(e.target.value);
                  setTagihanPage(1);
                }}
              >
                <option value="">Semua Tagihan</option>
                <option value="BELUM_LUNAS">BELUM LUNAS</option>
                <option value="LUNAS">LUNAS</option>
              </select>
              <input
                type="text"
                aria-label="Cari tagihan pasien"
                className="field-input"
                style={{ width: '240px', minHeight: '40px' }}
                placeholder="Cari nama pasien / No. RM..."
                value={tagihanQuery}
                onChange={(e) => {
                  setTagihanQuery(e.target.value);
                  setTagihanPage(1);
                }}
              />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadTagihan}>
              Segarkan Kasir
            </button>
          </div>

          {tagihanLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat buku tagihan kasir rumah sakit..." />
            </div>
          ) : tagihanError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Tagihan" description={tagihanError} onRetry={loadTagihan} />
            </div>
          ) : tagihanRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Tidak ada tagihan pada filter ini." />
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Tgl Terbit</th>
                      <th>Pasien</th>
                      <th>Total Tagihan</th>
                      <th>Dibayar</th>
                      <th>Sisa</th>
                      <th>Status</th>
                      <th>Aksi Kasir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tagihanRows.map((t) => {
                      const total = Number(t.total_tagihan ?? 0);
                      const dibayar = Number(t.total_dibayar ?? 0);
                      const sisa = Math.max(0, total - dibayar);
                      return (
                        <tr key={String(t.tagihan_id)}>
                          <td className="tabular-nums">{formatTanggalId(String(t.tgl_terbit ?? ''))}</td>
                          <td>
                            <strong>{String(t.nama_pasien ?? t.pasien_nama ?? '-')}</strong>
                            <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {String(t.no_rm ?? '')}
                            </div>
                          </td>
                          <td className="tabular-nums">
                            <strong>{formatRupiah(total)}</strong>
                          </td>
                          <td className="tabular-nums">{formatRupiah(dibayar)}</td>
                          <td className="tabular-nums">{formatRupiah(sisa)}</td>
                          <td>
                            <span className={`status-tag ${t.status === 'LUNAS' ? 'tag-ok' : 'tag-warn'}`}>
                              {String(t.status ?? '')}
                            </span>
                          </td>
                          <td>
                            {t.status !== 'LUNAS' && sisa > 0 ? (
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => {
                                  setBayarTarget(t);
                                  setByJumlah(sisa);
                                }}
                              >
                                Terima Pembayaran
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Lunas</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={tagihanMeta}
                page={tagihanPage}
                perPage={tagihanPerPage}
                rowCount={tagihanRows.length}
                loading={tagihanLoading}
                onPageChange={setTagihanPage}
                onPerPageChange={(n) => {
                  setTagihanPerPage(n);
                  setTagihanPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {subtab === 'klaim' && canKasir && (
        <div className="surface-card">
          <div className="surface-card-header">
            <h2 style={{ fontSize: '1.08rem' }}>Pengajuan &amp; Verifikasi Klaim Penjamin (BPJS / Asuransi)</h2>
            <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalKlaimOpen(true)}>
              Ajukan SEP / Klaim Baru
            </button>
          </div>
          {klaimLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat data klaim penjamin..." />
            </div>
          ) : klaimError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Klaim" description={klaimError} onRetry={loadKlaim} />
            </div>
          ) : klaimRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada pengajuan klaim penjamin tercatat." />
            </div>
          ) : (
            <>
              <div style={{ padding: '0.75rem 1.25rem 0' }}>
                <TableSearch
                  value={klaimQuery}
                  onChange={setKlaimQuery}
                  placeholder="Cari pasien, No. SEP, penjamin, atau status..."
                  ariaLabel="Cari klaim penjamin"
                />
              </div>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>No. SEP</th>
                      <th>Pasien &amp; Penjamin</th>
                      <th>Grup Tarif INA-CBG</th>
                      <th>Nilai Klaim</th>
                      <th>Status</th>
                      <th>Tindak Lanjut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {klaimTampil.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center' }}>
                          Tidak ada data yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      klaimTampil.map((kl) => (
                        <tr key={String(kl.klaim_id)}>
                          <td className="tabular-nums">
                            <strong>{String(kl.no_sep)}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                              Ajuan: {formatTanggalId(String(kl.tgl_ajuan_iso ?? kl.tgl_ajuan ?? ''))}
                            </div>
                          </td>
                          <td>
                            <strong>{String(kl.nama_pasien ?? '-')}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                              {String(kl.nama_penjamin ?? '')}
                            </div>
                          </td>
                          <td>{String(kl.kode_grup_tarif)}</td>
                          <td className="tabular-nums">{formatRupiah(kl.tarif_klaim)}</td>
                          <td>
                            <span className={`status-tag ${kl.status === 'DIBAYAR' ? 'tag-ok' : 'tag-info'}`}>
                              {String(kl.status)}
                            </span>
                          </td>
                          <td>
                            {kl.status !== 'DIBAYAR' && (
                              <button
                                type="button"
                                className="btn btn-teal btn-sm"
                                onClick={async () => {
                                  await simrsApi.ubahKlaimPenjamin(String(kl.klaim_id), {
                                    status: 'DIBAYAR',
                                    tgl_dibayar: getTodayIsoWib()
                                  });
                                  await loadKlaim();
                                }}
                              >
                                Tandai Cair / Dibayar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={klaimMeta}
                page={klaimPage}
                perPage={klaimPerPage}
                rowCount={klaimRows.length}
                loading={klaimLoading}
                onPageChange={setKlaimPage}
                onPerPageChange={(n) => {
                  setKlaimPerPage(n);
                  setKlaimPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Modal Tambah Obat */}
      <ModalDialog
        open={modalObatOpen}
        title="Tambah Obat / Alat Kesehatan Baru"
        onClose={() => setModalObatOpen(false)}
      >
        <form onSubmit={handleAddObat}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="ob-kd">
                Kode Item *
              </label>
              <input
                id="ob-kd"
                type="text"
                className="field-input"
                placeholder="OBT-CEF"
                value={obKode}
                onChange={(e) => setObKode(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ob-kat">
                Kategori *
              </label>
              <select
                id="ob-kat"
                className="field-select"
                value={obKategori}
                onChange={(e) => setObKategori(e.target.value)}
              >
                <option value="OBAT_KERAS">Obat Keras</option>
                <option value="OBAT_BEBAS">Obat Bebas</option>
                <option value="ALKES">Alat Kesehatan</option>
                <option value="VAKSIN">Vaksin</option>
              </select>
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="ob-gen">
                Nama Generik *
              </label>
              <input
                id="ob-gen"
                type="text"
                className="field-input"
                placeholder="Ceftriaxone 1g"
                value={obGenerik}
                onChange={(e) => setObGenerik(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ob-dag">
                Nama Dagang
              </label>
              <input
                id="ob-dag"
                type="text"
                className="field-input"
                value={obDagang}
                onChange={(e) => setObDagang(e.target.value)}
              />
            </div>
          </div>
          <div className="form-grid-4">
            <div className="field-group">
              <label className="field-label" htmlFor="ob-btk">
                Bentuk *
              </label>
              <input
                id="ob-btk"
                type="text"
                className="field-input"
                value={obBentuk}
                onChange={(e) => setObBentuk(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ob-sat">
                Satuan *
              </label>
              <input
                id="ob-sat"
                type="text"
                className="field-input"
                value={obSatuan}
                onChange={(e) => setObSatuan(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ob-awal">
                Stok Awal
              </label>
              <input
                id="ob-awal"
                type="number"
                min={0}
                className="field-input"
                value={obAwal}
                onChange={(e) => setObAwal(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ob-hrg">
                Harga Jual (Rp)
              </label>
              <input
                id="ob-hrg"
                type="number"
                min={100}
                className="field-input"
                value={obHarga}
                onChange={(e) => setObHarga(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="ob-min">
              Batas Stok Minimum
            </label>
            <input
              id="ob-min"
              type="number"
              min={0}
              className="field-input"
              value={obMin}
              onChange={(e) => setObMin(Number(e.target.value))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalObatOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Item
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Mutasi Stok */}
      <ModalDialog
        open={restockTarget !== null}
        title={`Catat Mutasi Stok: ${String(restockTarget?.nama_dagang ?? restockTarget?.nama_generik ?? '')}`}
        onClose={() => setRestockTarget(null)}
      >
        <form onSubmit={handleRestock}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="rs-jns">
                Jenis Mutasi *
              </label>
              <select
                id="rs-jns"
                className="field-select"
                value={rsJenis}
                onChange={(e) => setRsJenis(e.target.value as 'MASUK' | 'KELUAR')}
              >
                <option value="MASUK">Stok Masuk (Restock)</option>
                <option value="KELUAR">Stok Keluar / Koreksi</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="rs-jml">
                Jumlah *
              </label>
              <input
                id="rs-jml"
                type="number"
                min={1}
                className="field-input"
                value={rsJumlah}
                onChange={(e) => setRsJumlah(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="rs-ket">
              Keterangan Mutasi
            </label>
            <input
              id="rs-ket"
              type="text"
              className="field-input"
              value={rsKet}
              onChange={(e) => setRsKet(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setRestockTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Mutasi
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Pembayaran Kasir */}
      <ModalDialog
        open={bayarTarget !== null}
        title={`Pembayaran Tagihan: ${String(bayarTarget?.nama_pasien ?? bayarTarget?.pasien_nama ?? '')}`}
        onClose={() => setBayarTarget(null)}
      >
        <form onSubmit={handleBayar}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="by-met">
                Metode Pembayaran *
              </label>
              <select
                id="by-met"
                className="field-select"
                value={byMetode}
                onChange={(e) =>
                  setByMetode(
                    e.target.value as 'TUNAI' | 'QRIS' | 'TRANSFER' | 'KARTU' | 'BPJS' | 'ASURANSI'
                  )
                }
              >
                <option value="TUNAI">Tunai Loket Kasir</option>
                <option value="QRIS">QRIS Rumah Sakit</option>
                <option value="TRANSFER">Transfer Bank</option>
                <option value="KARTU">Kartu Debit / Kredit</option>
                <option value="BPJS">Jaminan BPJS Kesehatan</option>
                <option value="ASURANSI">Jaminan Asuransi</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="by-jml">
                Nominal Dibayar (Rp) *
              </label>
              <input
                id="by-jml"
                type="number"
                min={1}
                className="field-input tabular-nums"
                value={byJumlah}
                onChange={(e) => setByJumlah(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setBayarTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Konfirmasi Pembayaran
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Klaim Penjamin */}
      <ModalDialog
        open={modalKlaimOpen}
        title="Pengajuan Klaim SEP Penjamin (BPJS / Asuransi)"
        onClose={() => setModalKlaimOpen(false)}
      >
        <form onSubmit={handleCreateKlaim}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="kl-tg">
                Tagihan Kunjungan *
              </label>
              <select
                id="kl-tg"
                className="field-select"
                value={klTagihanId}
                onChange={(e) => setKlTagihanId(e.target.value)}
                required
              >
                {tagihanRows.map((t) => (
                  <option key={String(t.tagihan_id)} value={String(t.tagihan_id)}>
                    {String(t.nama_pasien ?? t.pasien_nama ?? 'Tagihan')} ({formatRupiah(t.total_tagihan)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="kl-pj">
                Penjamin *
              </label>
              <select
                id="kl-pj"
                className="field-select"
                value={klPenjaminId}
                onChange={(e) => setKlPenjaminId(e.target.value)}
                required
              >
                {penjamins.map((p) => (
                  <option key={String(p.penjamin_id)} value={String(p.penjamin_id)}>
                    {String(p.nama)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="kl-sep">
                Nomor SEP *
              </label>
              <input
                id="kl-sep"
                type="text"
                className="field-input"
                placeholder="0145R0011226V0001"
                value={klSep}
                onChange={(e) => setKlSep(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="kl-ina">
                Kode Grup INA-CBG *
              </label>
              <input
                id="kl-ina"
                type="text"
                className="field-input"
                value={klInacbg}
                onChange={(e) => setKlInacbg(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="kl-trf">
                Nilai Klaim (Rp) *
              </label>
              <input
                id="kl-trf"
                type="number"
                min={1}
                className="field-input"
                value={klTarif}
                onChange={(e) => setKlTarif(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalKlaimOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Ajukan Klaim
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
