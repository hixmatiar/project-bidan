import React, { useCallback, useEffect, useState } from 'react';
import { simrsApi } from '../../api/endpoints';
import { pesanErrorApi } from '../../api/errors';
import type { PaginationMeta } from '../../api/types';
import { ModalDialog } from '../common/ModalDialog';
import { PaginationBar } from '../common/PaginationBar';
import { StatePanel } from '../common/StatePanel';
import { getRolePermissions } from '../../utils/rbac';
import { formatTanggalId } from '../../utils/validators';

interface KlinisPenunjangViewProps {
  effectiveProfile: string;
}

export const KlinisPenunjangView: React.FC<KlinisPenunjangViewProps> = ({ effectiveProfile }) => {
  const perms = getRolePermissions(effectiveProfile);
  const [subtab, setSubtab] = useState<'rme' | 'penunjang'>(perms.klinisSubtabs[0] ?? 'rme');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isDokter = perms.canOrderPenunjang;
  const isKlinis = perms.canInputHasilPenunjang;
  const canRme = perms.canWriteSoap;

  // References
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [visits, setVisits] = useState<Record<string, unknown>[]>([]);
  const [diagnoses, setDiagnoses] = useState<Record<string, unknown>[]>([]);
  const [drugs, setDrugs] = useState<Record<string, unknown>[]>([]);
  const [services, setServices] = useState<Record<string, unknown>[]>([]);
  const [labParams, setLabParams] = useState<Record<string, unknown>[]>([]);

  // Subtab 1: RME List
  const [rmeRows, setRmeRows] = useState<Record<string, unknown>[]>([]);
  const [rmeMeta, setRmeMeta] = useState<PaginationMeta | null>(null);
  const [rmePage, setRmePage] = useState(1);
  const [rmePerPage, setRmePerPage] = useState(10);
  const [rmeQuery, setRmeQuery] = useState('');
  const [rmeLoading, setRmeLoading] = useState(false);
  const [rmeError, setRmeError] = useState<string | null>(null);

  // Modal Input SOAP RME
  const [modalSoapOpen, setModalSoapOpen] = useState(false);
  const [soapPasienId, setSoapPasienId] = useState('');
  const [soapKeluhan, setSoapKeluhan] = useState('');
  const [soapFisik, setSoapFisik] = useState('');
  const [soapAsesmen, setSoapAsesmen] = useState('');
  const [soapRencana, setSoapRencana] = useState('');
  const [soapSistolik, setSoapSistolik] = useState(120);
  const [soapDiastolik, setSoapDiastolik] = useState(80);
  const [soapNadi, setSoapNadi] = useState(80);
  const [soapSuhu, setSoapSuhu] = useState(36.6);
  const [soapNapas, setSoapNapas] = useState(18);
  const [soapSpo2, setSoapSpo2] = useState(98);
  const [soapBb, setSoapBb] = useState(62);
  const [soapTb, setSoapTb] = useState(165);
  const [soapDiagId, setSoapDiagId] = useState('');
  const [soapLayananId, setSoapLayananId] = useState('');
  const [soapObatId, setSoapObatId] = useState('');
  const [soapObatQty, setSoapObatQty] = useState(10);
  const [soapAturan, setSoapAturan] = useState('3 x 1 tablet sesudah makan');
  const [savingSoap, setSavingSoap] = useState(false);

  // Subtab 2: Order Penunjang Lab & Radiologi
  const [ordRows, setOrdRows] = useState<Record<string, unknown>[]>([]);
  const [ordMeta, setOrdMeta] = useState<PaginationMeta | null>(null);
  const [ordPage, setOrdPage] = useState(1);
  const [ordPerPage, setOrdPerPage] = useState(10);
  const [ordJenis, setOrdJenis] = useState<'' | 'LAB' | 'RADIOLOGI'>('');
  const [ordQuery, setOrdQuery] = useState('');
  const [ordLoading, setOrdLoading] = useState(false);
  const [ordError, setOrdError] = useState<string | null>(null);

  // Modal Buat Order Penunjang
  const [modalOrderOpen, setModalOrderOpen] = useState(false);
  const [newOrdKunjunganId, setNewOrdKunjunganId] = useState('');
  const [newOrdJenis, setNewOrdJenis] = useState<'LAB' | 'RADIOLOGI'>('LAB');
  const [newOrdLayananId, setNewOrdLayananId] = useState('');

  // Modal Input Hasil Lab
  const [labTarget, setLabTarget] = useState<Record<string, unknown> | null>(null);
  const [labParamId, setLabParamId] = useState('');
  const [labNilai, setLabNilai] = useState('');
  const [labFlag, setLabFlag] = useState('NORMAL');

  // Modal Input Hasil Radiologi
  const [radTarget, setRadTarget] = useState<Record<string, unknown> | null>(null);
  const [radTemuan, setRadTemuan] = useState('');
  const [radKesan, setRadKesan] = useState('');

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, vRes, dRes, sRes] = await Promise.all([
        simrsApi.listPasienIdentitas({ page: 1, limit: 100 }),
        simrsApi.listKunjungan({ page: 1, limit: 100 }),
        simrsApi.listDiagnosa(),
        simrsApi.listLayananMaster({ limit: 150 })
      ]);
      const pList = pRes.data.data ?? [];
      const vList = vRes.data.data ?? [];
      const dList = dRes.data.data ?? [];
      const sList = sRes.data.data ?? [];
      setPatients(pList);
      setVisits(vList);
      setDiagnoses(dList);
      setServices(sList);
      if (pList[0]) setSoapPasienId((prev) => prev || String(pList[0]!.pasien_id));
      if (vList[0]) setNewOrdKunjunganId((prev) => prev || String(vList[0]!.kunjungan_id));
      if (dList[0]) setSoapDiagId((prev) => prev || String(dList[0]!.diagnosa_id));
      if (sList[0]) {
        setSoapLayananId((prev) => prev || String(sList[0]!.layanan_id));
        const labSvc = sList.find((x) => String(x.kategori ?? '') === 'LAB') ?? sList[0];
        if (labSvc) setNewOrdLayananId((prev) => prev || String(labSvc.layanan_id));
      }

      if (canRme) {
        simrsApi
          .listObat({ page: 1, limit: 100 })
          .then((ob) => {
            const rows = ob.data.data ?? [];
            setDrugs(rows);
          })
          .catch(() => {});
        simrsApi
          .listParameterLab()
          .then((pl) => {
            const rows = pl.data.data ?? [];
            setLabParams(rows);
            if (rows[0]) setLabParamId((prev) => prev || String(rows[0]!.parameter_id));
          })
          .catch(() => {});
      }
    } catch {
      // Abaikan bila referensi dibatasi peran
    }
  }, [canRme]);

  useEffect(() => {
    void loadRefs();
  }, [loadRefs]);

  const loadRme = useCallback(async () => {
    if (!canRme) return;
    setRmeLoading(true);
    setRmeError(null);
    try {
      const res = await simrsApi.listRme({
        page: rmePage,
        limit: rmePerPage,
        ...(rmeQuery.trim() ? { q: rmeQuery.trim() } : {})
      });
      setRmeRows(res.data.data ?? []);
      setRmeMeta(res.data.meta ?? null);
    } catch (err) {
      setRmeError(pesanErrorApi(err, 'Gagal memuat riwayat rekam medis elektronik.'));
    } finally {
      setRmeLoading(false);
    }
  }, [canRme, rmePage, rmePerPage, rmeQuery]);

  const loadOrders = useCallback(async () => {
    setOrdLoading(true);
    setOrdError(null);
    try {
      const res = await simrsApi.listOrderPenunjang({
        page: ordPage,
        limit: ordPerPage,
        ...(ordJenis ? { jenis: ordJenis } : {}),
        ...(ordQuery.trim() ? { q: ordQuery.trim() } : {})
      });
      setOrdRows(res.data.data ?? []);
      setOrdMeta(res.data.meta ?? null);
    } catch (err) {
      setOrdError(pesanErrorApi(err, 'Gagal memuat daftar pemeriksaan laboratorium dan radiologi.'));
    } finally {
      setOrdLoading(false);
    }
  }, [ordPage, ordPerPage, ordJenis, ordQuery]);

  useEffect(() => {
    if (subtab === 'rme') void loadRme();
    if (subtab === 'penunjang') void loadOrders();
  }, [subtab, loadRme, loadOrders]);

  const handleSaveSoap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!soapPasienId || !soapKeluhan.trim()) return;
    setSavingSoap(true);
    setFeedback(null);
    try {
      const chosenDiag = diagnoses.find((d) => String(d.diagnosa_id) === soapDiagId);
      const payload: Record<string, unknown> = {
        pasien_id: soapPasienId,
        keluhan: soapKeluhan.trim(),
        pemeriksaan_fisik: soapFisik.trim(),
        asesmen: soapAsesmen.trim() || String(chosenDiag?.nama ?? 'Observasi klinis'),
        rencana: soapRencana.trim(),
        sistolik: Number(soapSistolik),
        diastolik: Number(soapDiastolik),
        nadi: Number(soapNadi),
        suhu: Number(soapSuhu),
        frekuensi_napas: Number(soapNapas),
        spo2: Number(soapSpo2),
        berat_badan: Number(soapBb),
        tinggi_badan: Number(soapTb),
        ...(soapDiagId ? { diagnosa_id: soapDiagId } : {}),
        ...(chosenDiag ? { diagnosa: String(chosenDiag.nama ?? ''), kode_icd10: String(chosenDiag.kode_icd ?? '') } : {}),
        ...(soapLayananId ? { layanan_id: soapLayananId, layanan_ids: [soapLayananId] } : {}),
        ...(soapObatId
          ? {
              resep_obat: [
                {
                  obat_id: soapObatId,
                  qty: Math.max(1, Number(soapObatQty)),
                  aturan_pakai: soapAturan.trim() || '3 x 1 sesudah makan'
                }
              ]
            }
          : {})
      };
      await simrsApi.simpanRme(payload);
      setFeedback({ type: 'ok', text: 'Rekam medis elektronik (SOAP, tanda vital, diagnosa, dan resep) tersimpan.' });
      setModalSoapOpen(false);
      setSoapKeluhan('');
      setSoapFisik('');
      setSoapAsesmen('');
      setSoapRencana('');
      await loadRme();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan pemeriksaan RME.') });
    } finally {
      setSavingSoap(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrdKunjunganId || !newOrdLayananId) return;
    try {
      await simrsApi.buatOrderPenunjang(newOrdKunjunganId, {
        jenis: newOrdJenis,
        layanan_ids: [newOrdLayananId]
      });
      setFeedback({ type: 'ok', text: `Permintaan pemeriksaan ${newOrdJenis} berhasil dikirim ke instalasi penunjang.` });
      setModalOrderOpen(false);
      await loadOrders();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal membuat order penunjang.') });
    }
  };

  const handleSaveLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labTarget || !labParamId || !labNilai.trim()) return;
    try {
      await simrsApi.simpanHasilLab(String(labTarget.order_id), {
        order_detail_id: String(labTarget.order_detail_id),
        parameter_id: labParamId,
        nilai: labNilai.trim(),
        flag: labFlag
      });
      setFeedback({ type: 'ok', text: 'Hasil parameter laboratorium berhasil divalidasi dan disimpan.' });
      setLabTarget(null);
      setLabNilai('');
      await loadOrders();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan hasil laboratorium.') });
    }
  };

  const handleSaveRad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!radTarget || !radTemuan.trim() || !radKesan.trim()) return;
    try {
      await simrsApi.simpanHasilRadiologi(String(radTarget.order_id), {
        order_detail_id: String(radTarget.order_detail_id),
        temuan: radTemuan.trim(),
        kesan: radKesan.trim()
      });
      setFeedback({ type: 'ok', text: 'Ekspertise radiologi berhasil disimpan.' });
      setRadTarget(null);
      setRadTemuan('');
      setRadKesan('');
      await loadOrders();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan ekspertise radiologi.') });
    }
  };

  const filteredOrderServices = services.filter((s) => {
    const kat = String(s.kategori ?? '').toUpperCase();
    if (newOrdJenis === 'LAB') return kat.includes('LAB') || kat.includes('PENUNJANG');
    return kat.includes('RAD') || kat.includes('PENUNJANG');
  });

  return (
    <div>
      <div className="simrs-subtabs" role="tablist" aria-label="Submodul klinis dan penunjang">
        <button
          type="button"
          role="tab"
          className="subtab-btn"
          aria-selected={subtab === 'rme'}
          onClick={() => setSubtab('rme')}
        >
          Rekam Medis Elektronik (SOAP &amp; Vital)
        </button>
        <button
          type="button"
          role="tab"
          className="subtab-btn"
          aria-selected={subtab === 'penunjang'}
          onClick={() => setSubtab('penunjang')}
        >
          Laboratorium Patologi Klinik &amp; Radiologi
        </button>
      </div>

      {feedback && (
        <div className={`banner-alert ${feedback.type === 'ok' ? 'banner-ok' : 'banner-error'}`}>
          {feedback.text}
        </div>
      )}

      {subtab === 'rme' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label htmlFor="rme-q" className="field-label">
                Cari RME:
              </label>
              <input
                id="rme-q"
                type="text"
                className="field-input"
                style={{ width: '280px', minHeight: '40px' }}
                placeholder="Nama pasien, No. RM, atau keluhan..."
                value={rmeQuery}
                onChange={(e) => {
                  setRmeQuery(e.target.value);
                  setRmePage(1);
                }}
              />
            </div>
            {canRme && (
              <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalSoapOpen(true)}>
                Catat Pemeriksaan SOAP Baru
              </button>
            )}
          </div>

          {!canRme ? (
            <div className="surface-card-body">
              <StatePanel
                kind="empty"
                title="Akses Rekam Medis Klinis Dibatasi"
                description="Hanya Dokter, Perawat, dan Administrator Medis yang berwenang membuka catatan SOAP pasien."
              />
            </div>
          ) : rmeLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat catatan pemeriksaan RME..." />
            </div>
          ) : rmeError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat RME" description={rmeError} onRetry={loadRme} />
            </div>
          ) : rmeRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada pemeriksaan RME tercatat pada pencarian ini." />
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Pasien &amp; No. RM</th>
                      <th>Keluhan (S) &amp; Tanda Vital (O)</th>
                      <th>Asesmen / Diagnosa (A)</th>
                      <th>Rencana Terapi (P)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rmeRows.map((r, idx) => (
                      <tr key={String(r.pemeriksaan_id ?? r.kunjungan_id ?? idx)}>
                        <td className="tabular-nums">
                          {formatTanggalId(String(r.waktu ?? r.tgl_masuk ?? ''))}
                        </td>
                        <td>
                          <strong>{String(r.nama_pasien ?? r.pasien_nama ?? '-')}</strong>
                          <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            RM: {String(r.no_rm ?? '-')}
                          </div>
                        </td>
                        <td>
                          <div>{String(r.keluhan ?? '-')}</div>
                          {Boolean(r.sistolik) && (
                            <div className="tabular-nums" style={{ fontSize: '0.77rem', color: 'var(--brand-teal)', marginTop: '0.2rem' }}>
                              TD {String(r.sistolik)}/{String(r.diastolik)} mmHg • Nadi {String(r.nadi ?? '-')}/m • Suhu{' '}
                              {String(r.suhu ?? '-')} C • SpO2 {String(r.spo2 ?? '-')}%
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{String(r.asesmen ?? r.diagnosa ?? '-')}</strong>
                        </td>
                        <td>{String(r.rencana ?? '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={rmeMeta}
                page={rmePage}
                perPage={rmePerPage}
                rowCount={rmeRows.length}
                loading={rmeLoading}
                onPageChange={setRmePage}
                onPerPageChange={(n) => {
                  setRmePerPage(n);
                  setRmePage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {subtab === 'penunjang' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label htmlFor="ord-jenis-sel" className="field-label">
                Instalasi:
              </label>
              <select
                id="ord-jenis-sel"
                className="field-select"
                style={{ width: 'auto', minHeight: '40px' }}
                value={ordJenis}
                onChange={(e) => {
                  setOrdJenis(e.target.value as '' | 'LAB' | 'RADIOLOGI');
                  setOrdPage(1);
                }}
              >
                <option value="">Lab &amp; Radiologi</option>
                <option value="LAB">Laboratorium Patologi Klinik</option>
                <option value="RADIOLOGI">Radiologi &amp; Pencitraan</option>
              </select>
              <input
                type="text"
                aria-label="Cari order penunjang"
                className="field-input"
                style={{ width: '240px', minHeight: '40px' }}
                placeholder="Cari pasien / pemeriksaan..."
                value={ordQuery}
                onChange={(e) => {
                  setOrdQuery(e.target.value);
                  setOrdPage(1);
                }}
              />
            </div>
            {isDokter && (
              <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalOrderOpen(true)}>
                Buat Order Lab / Radiologi
              </button>
            )}
          </div>

          {ordLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat daftar kerja laboratorium dan radiologi..." />
            </div>
          ) : ordError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Order Penunjang" description={ordError} onRetry={loadOrders} />
            </div>
          ) : ordRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada permintaan pemeriksaan laboratorium atau radiologi." />
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Waktu Order</th>
                      <th>Pasien</th>
                      <th>Jenis &amp; Pemeriksaan</th>
                      <th>Status</th>
                      <th>Hasil / Ekspertise</th>
                      {isKlinis && <th>Input Hasil</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ordRows.map((o) => {
                      let parsedLab: Array<{ nama_parameter?: string; nilai?: string; satuan?: string; flag?: string }> = [];
                      if (typeof o.hasil_lab_json === 'string' && o.hasil_lab_json) {
                        try {
                          parsedLab = JSON.parse(o.hasil_lab_json);
                        } catch {
                          parsedLab = [];
                        }
                      }
                      return (
                        <tr key={String(o.order_detail_id)}>
                          <td className="tabular-nums">{formatTanggalId(String(o.waktu_order ?? ''))}</td>
                          <td>
                            <strong>{String(o.nama_pasien ?? '-')}</strong>
                            <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              RM: {String(o.no_rm ?? '-')}
                            </div>
                          </td>
                          <td>
                            <span className="status-tag tag-info">{String(o.jenis ?? '')}</span>{' '}
                            <strong>{String(o.nama_layanan ?? '-')}</strong>
                          </td>
                          <td>
                            <span className={`status-tag ${o.status_detail === 'SELESAI' ? 'tag-ok' : 'tag-warn'}`}>
                              {String(o.status_detail ?? '')}
                            </span>
                          </td>
                          <td>
                            {parsedLab.length > 0 ? (
                              <ul style={{ listStyle: 'none', fontSize: '0.8rem' }}>
                                {parsedLab.map((pl, idx) => (
                                  <li key={idx} className="tabular-nums">
                                    {pl.nama_parameter}: <strong>{pl.nilai}</strong> {pl.satuan ?? ''} ({pl.flag})
                                  </li>
                                ))}
                              </ul>
                            ) : o.hasil_rad_kesan ? (
                              <div style={{ fontSize: '0.8rem', maxWidth: '280px' }}>
                                <div><strong>Temuan:</strong> {String(o.hasil_rad_temuan)}</div>
                                <div><strong>Kesan:</strong> {String(o.hasil_rad_kesan)}</div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--ink-muted)' }}>Menunggu hasil</span>
                            )}
                          </td>
                          {isKlinis && (
                            <td>
                              {o.jenis === 'LAB' ? (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={() => {
                                    setLabTarget(o);
                                    const matchParam =
                                      labParams.find((lp) => lp.layanan_id === o.layanan_id) ?? labParams[0];
                                    if (matchParam) setLabParamId(String(matchParam.parameter_id));
                                  }}
                                >
                                  Input Nilai Lab
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={() => setRadTarget(o)}
                                >
                                  Input Ekspertise
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={ordMeta}
                page={ordPage}
                perPage={ordPerPage}
                rowCount={ordRows.length}
                loading={ordLoading}
                onPageChange={setOrdPage}
                onPerPageChange={(n) => {
                  setOrdPerPage(n);
                  setOrdPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Modal Input SOAP RME */}
      <ModalDialog
        open={modalSoapOpen}
        title="Pencatatan Rekam Medis Elektronik (SOAP, Vital & Resep)"
        maxWidth="800px"
        onClose={() => setModalSoapOpen(false)}
      >
        <form onSubmit={handleSaveSoap}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="soap-pasien">
                Pasien *
              </label>
              <select
                id="soap-pasien"
                className="field-select"
                value={soapPasienId}
                onChange={(e) => setSoapPasienId(e.target.value)}
                required
              >
                {patients.map((p) => (
                  <option key={String(p.pasien_id)} value={String(p.pasien_id)}>
                    {String(p.nama)} (RM: {String(p.no_rm)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="soap-layanan">
                Tindakan Medis / Poliklinik
              </label>
              <select
                id="soap-layanan"
                className="field-select"
                value={soapLayananId}
                onChange={(e) => setSoapLayananId(e.target.value)}
              >
                {services.map((s) => (
                  <option key={String(s.layanan_id)} value={String(s.layanan_id)}>
                    {String(s.nama)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-4">
            <div className="field-group">
              <label className="field-label" htmlFor="v-sis">
                Sistolik (mmHg)
              </label>
              <input
                id="v-sis"
                type="number"
                className="field-input"
                value={soapSistolik}
                onChange={(e) => setSoapSistolik(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-dia">
                Diastolik (mmHg)
              </label>
              <input
                id="v-dia"
                type="number"
                className="field-input"
                value={soapDiastolik}
                onChange={(e) => setSoapDiastolik(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-nadi">
                Nadi (/menit)
              </label>
              <input
                id="v-nadi"
                type="number"
                className="field-input"
                value={soapNadi}
                onChange={(e) => setSoapNadi(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-suhu">
                Suhu (C)
              </label>
              <input
                id="v-suhu"
                type="number"
                step="0.1"
                className="field-input"
                value={soapSuhu}
                onChange={(e) => setSoapSuhu(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-grid-4">
            <div className="field-group">
              <label className="field-label" htmlFor="v-rr">
                Napas (/menit)
              </label>
              <input
                id="v-rr"
                type="number"
                className="field-input"
                value={soapNapas}
                onChange={(e) => setSoapNapas(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-spo2">
                SpO2 (%)
              </label>
              <input
                id="v-spo2"
                type="number"
                className="field-input"
                value={soapSpo2}
                onChange={(e) => setSoapSpo2(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-bb">
                Berat Badan (kg)
              </label>
              <input
                id="v-bb"
                type="number"
                step="0.1"
                className="field-input"
                value={soapBb}
                onChange={(e) => setSoapBb(Number(e.target.value))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="v-tb">
                Tinggi Badan (cm)
              </label>
              <input
                id="v-tb"
                type="number"
                className="field-input"
                value={soapTb}
                onChange={(e) => setSoapTb(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="soap-s">
                Subjektif / Keluhan Utama (S) *
              </label>
              <textarea
                id="soap-s"
                className="field-textarea"
                value={soapKeluhan}
                onChange={(e) => setSoapKeluhan(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="soap-o">
                Objektif / Pemeriksaan Fisik (O)
              </label>
              <textarea
                id="soap-o"
                className="field-textarea"
                value={soapFisik}
                onChange={(e) => setSoapFisik(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="soap-diag">
                Diagnosa ICD-10 Utama (A)
              </label>
              <select
                id="soap-diag"
                className="field-select"
                value={soapDiagId}
                onChange={(e) => setSoapDiagId(e.target.value)}
              >
                {diagnoses.map((d) => (
                  <option key={String(d.diagnosa_id)} value={String(d.diagnosa_id)}>
                    {String(d.kode_icd ?? '')} - {String(d.nama ?? '')}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="soap-a">
                Catatan Asesmen Tambahan
              </label>
              <input
                id="soap-a"
                type="text"
                className="field-input"
                value={soapAsesmen}
                onChange={(e) => setSoapAsesmen(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="soap-p">
              Plan / Rencana Terapi &amp; Edukasi (P)
            </label>
            <input
              id="soap-p"
              type="text"
              className="field-input"
              placeholder="Instruksi terapi, diet, atau kontrol poliklinik..."
              value={soapRencana}
              onChange={(e) => setSoapRencana(e.target.value)}
            />
          </div>

          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="soap-obat">
                E-Resep Obat (opsional)
              </label>
              <select
                id="soap-obat"
                className="field-select"
                value={soapObatId}
                onChange={(e) => setSoapObatId(e.target.value)}
              >
                <option value="">Tanpa resep obat</option>
                {drugs.map((ob) => (
                  <option key={String(ob.obat_id)} value={String(ob.obat_id)}>
                    {String(ob.nama_dagang ?? ob.nama_generik)} (Stok: {String(ob.stok_saat_ini ?? 0)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="soap-qty">
                Jumlah Obat
              </label>
              <input
                id="soap-qty"
                type="number"
                min={1}
                className="field-input"
                value={soapObatQty}
                onChange={(e) => setSoapObatQty(Number(e.target.value))}
                disabled={!soapObatId}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="soap-aturan">
                Aturan Pakai
              </label>
              <input
                id="soap-aturan"
                type="text"
                className="field-input"
                value={soapAturan}
                onChange={(e) => setSoapAturan(e.target.value)}
                disabled={!soapObatId}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalSoapOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy" disabled={savingSoap}>
              {savingSoap ? 'Menyimpan RME...' : 'Simpan Pemeriksaan RME'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Buat Order Penunjang */}
      <ModalDialog
        open={modalOrderOpen}
        title="Buat Order Pemeriksaan Laboratorium / Radiologi"
        onClose={() => setModalOrderOpen(false)}
      >
        <form onSubmit={handleCreateOrder}>
          <div className="field-group">
            <label className="field-label" htmlFor="no-kj">
              Kunjungan Pasien *
            </label>
            <select
              id="no-kj"
              className="field-select"
              value={newOrdKunjunganId}
              onChange={(e) => setNewOrdKunjunganId(e.target.value)}
              required
            >
              {visits.map((v) => (
                <option key={String(v.kunjungan_id)} value={String(v.kunjungan_id)}>
                  {String(v.nama_pasien)} (RM: {String(v.no_rm)}) • {String(v.nama_unit)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="no-jenis">
                Instalasi Tujuan *
              </label>
              <select
                id="no-jenis"
                className="field-select"
                value={newOrdJenis}
                onChange={(e) => setNewOrdJenis(e.target.value as 'LAB' | 'RADIOLOGI')}
              >
                <option value="LAB">Laboratorium Patologi Klinik</option>
                <option value="RADIOLOGI">Radiologi &amp; Pencitraan</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="no-lay">
                Panel / Tindakan Pemeriksaan *
              </label>
              <select
                id="no-lay"
                className="field-select"
                value={newOrdLayananId}
                onChange={(e) => setNewOrdLayananId(e.target.value)}
                required
              >
                {(filteredOrderServices.length > 0 ? filteredOrderServices : services).map((s) => (
                  <option key={String(s.layanan_id)} value={String(s.layanan_id)}>
                    {String(s.nama)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalOrderOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Kirim Order Penunjang
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Input Hasil Lab */}
      <ModalDialog
        open={labTarget !== null}
        title={`Input Hasil Laboratorium: ${String(labTarget?.nama_pasien ?? '')}`}
        subtitle={String(labTarget?.nama_layanan ?? '')}
        onClose={() => setLabTarget(null)}
      >
        <form onSubmit={handleSaveLab}>
          <div className="field-group">
            <label className="field-label" htmlFor="hl-param">
              Parameter Uji *
            </label>
            <select
              id="hl-param"
              className="field-select"
              value={labParamId}
              onChange={(e) => setLabParamId(e.target.value)}
              required
            >
              {labParams.map((lp) => (
                <option key={String(lp.parameter_id)} value={String(lp.parameter_id)}>
                  {String(lp.nama)} (Rujukan: {String(lp.nilai_rujukan_min)} s/d {String(lp.nilai_rujukan_maks)}{' '}
                  {String(lp.satuan ?? '')})
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="hl-nilai">
                Nilai Hasil Uji *
              </label>
              <input
                id="hl-nilai"
                type="text"
                className="field-input"
                placeholder="Contoh: 13.8"
                value={labNilai}
                onChange={(e) => setLabNilai(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="hl-flag">
                Interpretasi Flag *
              </label>
              <select
                id="hl-flag"
                className="field-select"
                value={labFlag}
                onChange={(e) => setLabFlag(e.target.value)}
              >
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH (Tinggi)</option>
                <option value="LOW">LOW (Rendah)</option>
                <option value="CRITICAL">CRITICAL (Kritis)</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setLabTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Hasil Lab
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Input Ekspertise Radiologi */}
      <ModalDialog
        open={radTarget !== null}
        title={`Input Ekspertise Radiologi: ${String(radTarget?.nama_pasien ?? '')}`}
        subtitle={String(radTarget?.nama_layanan ?? '')}
        onClose={() => setRadTarget(null)}
      >
        <form onSubmit={handleSaveRad}>
          <div className="field-group">
            <label className="field-label" htmlFor="hr-temuan">
              Deskripsi Temuan Pencitraan *
            </label>
            <textarea
              id="hr-temuan"
              className="field-textarea"
              placeholder="Contoh: Cor ukuran normal, sinus kostofrenikus kanan kiri tajam, pulmo tidak tampak infiltrat..."
              value={radTemuan}
              onChange={(e) => setRadTemuan(e.target.value)}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="hr-kesan">
              Kesan / Kesimpulan Radiolog *
            </label>
            <input
              id="hr-kesan"
              type="text"
              className="field-input"
              placeholder="Contoh: Cor dan pulmo dalam batas normal"
              value={radKesan}
              onChange={(e) => setRadKesan(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setRadTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Ekspertise
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
