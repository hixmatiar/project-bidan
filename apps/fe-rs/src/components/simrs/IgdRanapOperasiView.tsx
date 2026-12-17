import React, { useCallback, useEffect, useState } from 'react';
import { simrsApi } from '../../api/endpoints';
import { pesanErrorApi } from '../../api/errors';
import type { AmbulansItem, PaginationMeta, Ruangan } from '../../api/types';
import { ModalDialog } from '../common/ModalDialog';
import { PaginationBar } from '../common/PaginationBar';
import { StatePanel } from '../common/StatePanel';
import { TableSearch } from '../common/TableSearch';
import { barisCocok } from '../common/tableSearchUtils';
import { getRolePermissions } from '../../utils/rbac';
import { formatTanggalId, getTodayIsoWib } from '../../utils/validators';

interface IgdRanapOperasiViewProps {
  effectiveProfile: string;
}

export const IgdRanapOperasiView: React.FC<IgdRanapOperasiViewProps> = ({ effectiveProfile }) => {
  const perms = getRolePermissions(effectiveProfile);
  const [subtab, setSubtab] = useState<'igd' | 'ranap' | 'operasi' | 'ambulans'>(
    perms.igdRanapSubtabs[0] ?? 'igd'
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!perms.igdRanapSubtabs.includes(subtab)) {
      setSubtab(perms.igdRanapSubtabs[0] ?? 'igd');
    }
  }, [subtab, perms.igdRanapSubtabs]);

  const isKlinis = perms.canViewTriaseQueue;
  const isDokter = perms.canScheduleOperasi;
  const canAdmisiBed = perms.canAdmisiBed;
  const canPindahBed = perms.canPindahBed;
  const canAmbulansAdmin = perms.canManageAmbulans;
  const canAmbulansTrip = perms.canDispatchAmbulans;

  // Shared refs
  const [beds, setBeds] = useState<Record<string, unknown>[]>([]);
  const [rooms, setRooms] = useState<Ruangan[]>([]);
  const [services, setServices] = useState<Record<string, unknown>[]>([]);
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);

  // Subtab 1: IGD & Kunjungan Aktif
  const [igdQueue, setIgdQueue] = useState<Record<string, unknown>[]>([]);
  const [triaseQuery, setTriaseQuery] = useState('');
  const [kjRows, setKjRows] = useState<Record<string, unknown>[]>([]);
  const [kjMeta, setKjMeta] = useState<PaginationMeta | null>(null);
  const [kjPage, setKjPage] = useState(1);
  const [kjPerPage, setKjPerPage] = useState(10);
  const [kjJenis, setKjJenis] = useState<'' | 'IGD' | 'RAWAT_INAP' | 'RAWAT_JALAN'>('');
  const [kjStatus, setKjStatus] = useState<'' | 'AKTIF' | 'MENUNGGU' | 'SELESAI' | 'BATAL'>('');
  const [kjQuery, setKjQuery] = useState('');
  const [kjLoading, setKjLoading] = useState(false);
  const [kjError, setKjError] = useState<string | null>(null);
  const [cancelKjTarget, setCancelKjTarget] = useState<Record<string, unknown> | null>(null);
  const [cancelKjAlasan, setCancelKjAlasan] = useState('');
  const [cancelingKj, setCancelingKj] = useState(false);

  // Triase Modal
  const [triaseTarget, setTriaseTarget] = useState<Record<string, unknown> | null>(null);
  const [trLevel, setTrLevel] = useState<'P1' | 'P2' | 'P3' | 'P4' | 'P5'>('P2');
  const [trKeluhan, setTrKeluhan] = useState('');
  const [trKeputusan, setTrKeputusan] = useState('OBSERVASI_IGD');

  // Alokasi Bed Modal
  const [bedAllocTarget, setBedAllocTarget] = useState<Record<string, unknown> | null>(null);
  const [allocBedId, setAllocBedId] = useState('');

  // Subtab 2: Rawat Inap Actions
  const [ranapLoading, setRanapLoading] = useState(false);
  const [ranapError, setRanapError] = useState<string | null>(null);
  const [bedIgdQuery, setBedIgdQuery] = useState('');
  const [visiteTarget, setVisiteTarget] = useState<Record<string, unknown> | null>(null);
  const [visiteText, setVisiteText] = useState('');
  const [pindahTarget, setPindahTarget] = useState<Record<string, unknown> | null>(null);
  const [pindahBedId, setPindahBedId] = useState('');
  const [pindahAlasan, setPindahAlasan] = useState('');
  const [pulangTarget, setPulangTarget] = useState<Record<string, unknown> | null>(null);
  const [pulangCara, setPulangCara] = useState<'SEMBUH' | 'DIRUJUK' | 'APS' | 'MENINGGAL'>('SEMBUH');
  const [pulangCatatan, setPulangCatatan] = useState('');

  // Subtab 3: Operasi
  const [opRows, setOpRows] = useState<Record<string, unknown>[]>([]);
  const [opLoading, setOpLoading] = useState(false);
  const [opError, setOpError] = useState<string | null>(null);
  const [operasiQuery, setOperasiQuery] = useState('');
  const [modalOpOpen, setModalOpOpen] = useState(false);
  const [opKunjunganId, setOpKunjunganId] = useState('');
  const [opLayananId, setOpLayananId] = useState('');
  const [opRuanganId, setOpRuanganId] = useState('');
  const [opAnestesi, setOpAnestesi] = useState('GENERAL_ANESTHESIA');
  const [opTanggal, setOpTanggal] = useState(getTodayIsoWib());
  const [opJam, setOpJam] = useState('10:00');

  // Subtab 4: Ambulans
  const [ambRows, setAmbRows] = useState<AmbulansItem[]>([]);
  const [tripRows, setTripRows] = useState<Record<string, unknown>[]>([]);
  const [ambLoading, setAmbLoading] = useState(false);
  const [ambError, setAmbError] = useState<string | null>(null);
  const [ambulansQuery, setAmbulansQuery] = useState('');
  const [logAmbulansQuery, setLogAmbulansQuery] = useState('');
  const [modalAmbOpen, setModalAmbOpen] = useState(false);
  const [ambPlat, setAmbPlat] = useState('');
  const [ambJenis, setAmbJenis] = useState('ADVANCE_LIFE_SUPPORT');
  const [ambTahun, setAmbTahun] = useState(2025);
  const [ambKapasitas, setAmbKapasitas] = useState(2);
  const [ambKir, setAmbKir] = useState('2027-12-31');

  const [tripAmbTarget, setTripAmbTarget] = useState<AmbulansItem | null>(null);
  const [tripPasienId, setTripPasienId] = useState('');
  const [tripLayananId, setTripLayananId] = useState('');
  const [tripAsal, setTripAsal] = useState('Lokasi Rujukan / Domisili Pasien');
  const [tripTujuan, setTripTujuan] = useState('IGD FTSD Medical Center');
  const [tripJarak, setTripJarak] = useState(12);

  const loadRefs = useCallback(async () => {
    try {
      const [bRes, rRes, sRes, pRes] = await Promise.all([
        simrsApi.listTempatTidur(),
        simrsApi.listRuangan({ limit: 100 }),
        simrsApi.listLayananMaster({ limit: 150 }),
        simrsApi.listPasienIdentitas({ page: 1, limit: 100 })
      ]);
      const bList = bRes.data.data ?? [];
      const rList = rRes.data.data ?? [];
      const sList = sRes.data.data ?? [];
      const pList = pRes.data.data ?? [];
      setBeds(bList);
      setRooms(rList);
      setServices(sList);
      setPatients(pList);

      const okRoom = rList.find((r) => r.jenis === 'OK' || r.kode.includes('OK')) ?? rList[0];
      if (okRoom) setOpRuanganId((prev) => prev || okRoom.ruangan_id);

      const opSvc = sList.find((s) => String(s.kategori ?? '') === 'OPERASI') ?? sList[0];
      if (opSvc) setOpLayananId((prev) => prev || String(opSvc.layanan_id));

      const ambSvc = sList.find((s) => String(s.kategori ?? '') === 'AMBULANS') ?? sList[0];
      if (ambSvc) setTripLayananId((prev) => prev || String(ambSvc.layanan_id));

      if (pList[0]) setTripPasienId((prev) => prev || String(pList[0]!.pasien_id));
    } catch {
      // Abaikan bila sebagian referensi dibatasi peran
    }
  }, []);

  useEffect(() => {
    void loadRefs();
  }, [loadRefs]);

  const loadIgdAndVisits = useCallback(async () => {
    setKjLoading(true);
    setKjError(null);
    try {
      const kjPromise = simrsApi.listKunjungan({
        page: kjPage,
        limit: kjPerPage,
        ...(kjJenis ? { jenis_kunjungan: kjJenis } : {}),
        ...(kjStatus ? { status: kjStatus } : {}),
        ...(kjQuery.trim() ? { q: kjQuery.trim() } : {})
      });
      const igdPromise = isKlinis ? simrsApi.listIgdAntrean() : Promise.resolve(null);
      const [kjRes, igdRes] = await Promise.all([kjPromise, igdPromise]);
      const rows = kjRes.data.data ?? [];
      setKjRows(rows);
      setKjMeta(kjRes.data.meta ?? null);
      if (rows[0]) setOpKunjunganId((prev) => prev || String(rows[0]!.kunjungan_id));
      if (igdRes) setIgdQueue(igdRes.data.data ?? []);
    } catch (err) {
      setKjError(pesanErrorApi(err, 'Gagal memuat data kunjungan IGD & rumah sakit.'));
    } finally {
      setKjLoading(false);
    }
  }, [kjPage, kjPerPage, kjJenis, kjStatus, kjQuery, isKlinis]);

  const handleConfirmCancelKunjungan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelKjTarget) return;
    setCancelingKj(true);
    setFeedback(null);
    try {
      await simrsApi.batalkanKunjungan(
        String(cancelKjTarget.kunjungan_id),
        cancelKjAlasan.trim() || undefined
      );
      setFeedback({
        type: 'ok',
        text: `Kunjungan ${String(cancelKjTarget.nama_pasien ?? '')} (${String(cancelKjTarget.no_rm ?? '')}) berhasil dibatalkan.`
      });
      setCancelKjTarget(null);
      setCancelKjAlasan('');
      await Promise.all([loadIgdAndVisits(), loadRefs()]);
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal membatalkan kunjungan.') });
    } finally {
      setCancelingKj(false);
    }
  };

  const loadRanapBeds = useCallback(async () => {
    setRanapLoading(true);
    setRanapError(null);
    try {
      const res = await simrsApi.listTempatTidur();
      setBeds(res.data.data ?? []);
    } catch (err) {
      setRanapError(pesanErrorApi(err, 'Gagal memuat papan tempat tidur rawat inap.'));
    } finally {
      setRanapLoading(false);
    }
  }, []);

  const loadOperasi = useCallback(async () => {
    setOpLoading(true);
    setOpError(null);
    try {
      const res = await simrsApi.listOperasi();
      setOpRows(res.data.data ?? []);
    } catch (err) {
      setOpError(pesanErrorApi(err, 'Gagal memuat jadwal kamar operasi.'));
    } finally {
      setOpLoading(false);
    }
  }, []);

  const loadAmbulans = useCallback(async () => {
    setAmbLoading(true);
    setAmbError(null);
    try {
      const ambRes = await simrsApi.listAmbulans();
      setAmbRows(ambRes.data.data ?? []);
      if (canAmbulansTrip) {
        const trRes = await simrsApi.listPerjalananAmbulans();
        setTripRows(trRes.data.data ?? []);
      }
    } catch (err) {
      setAmbError(pesanErrorApi(err, 'Gagal memuat data armada ambulans.'));
    } finally {
      setAmbLoading(false);
    }
  }, [canAmbulansTrip]);

  useEffect(() => {
    if (subtab === 'igd') void loadIgdAndVisits();
    if (subtab === 'ranap') void loadRanapBeds();
    if (subtab === 'operasi') void loadOperasi();
    if (subtab === 'ambulans') void loadAmbulans();
  }, [subtab, loadIgdAndVisits, loadRanapBeds, loadOperasi, loadAmbulans]);

  const emptyBeds = beds.filter((b) => b.status === 'KOSONG');

  const handleSubmitTriase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!triaseTarget) return;
    try {
      await simrsApi.simpanTriase(String(triaseTarget.kunjungan_id), {
        level: trLevel,
        keluhan_utama: trKeluhan.trim(),
        keputusan: trKeputusan
      });
      setFeedback({ type: 'ok', text: `Triase ${trLevel} berhasil disimpan.` });
      setTriaseTarget(null);
      await loadIgdAndVisits();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan triase IGD.') });
    }
  };

  const handleSubmitAllocBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedAllocTarget || !allocBedId) return;
    try {
      await simrsApi.admisiRawatInap(String(bedAllocTarget.kunjungan_id), { bed_id: allocBedId });
      setFeedback({ type: 'ok', text: 'Pasien berhasil dialokasikan ke tempat tidur rawat inap.' });
      setBedAllocTarget(null);
      await Promise.all([loadIgdAndVisits(), loadRanapBeds()]);
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal mengalokasikan tempat tidur.') });
    }
  };

  const handleSubmitVisite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visiteTarget || !visiteText.trim()) return;
    try {
      await simrsApi.catatVisite(String(visiteTarget.kunjungan_id), visiteText.trim());
      setFeedback({ type: 'ok', text: `Catatan visite untuk ${String(visiteTarget.nama_pasien ?? '')} tersimpan.` });
      setVisiteTarget(null);
      setVisiteText('');
      await loadRanapBeds();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan catatan visite.') });
    }
  };

  const handleSubmitPindah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pindahTarget || !pindahBedId) return;
    try {
      await simrsApi.pindahKamar(String(pindahTarget.rawat_inap_id), {
        bed_id: pindahBedId,
        ...(pindahAlasan.trim() ? { alasan_pindah: pindahAlasan.trim() } : {})
      });
      setFeedback({ type: 'ok', text: 'Mutasi pindah tempat tidur pasien berhasil diproses.' });
      setPindahTarget(null);
      setPindahAlasan('');
      await loadRanapBeds();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal memindahkan tempat tidur pasien.') });
    }
  };

  const handleSubmitPulang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pulangTarget) return;
    try {
      await simrsApi.pulangkanRawatInap(String(pulangTarget.rawat_inap_id), {
        cara_keluar: pulangCara,
        ...(pulangCatatan.trim() ? { catatan_pulang: pulangCatatan.trim() } : {})
      });
      setFeedback({ type: 'ok', text: 'Pasien rawat inap berhasil dipulangkan dan tempat tidur dibebaskan.' });
      setPulangTarget(null);
      setPulangCatatan('');
      await loadRanapBeds();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal memproses kepulangan rawat inap.') });
    }
  };

  const handleCreateOperasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opKunjunganId || !opLayananId || !opRuanganId) return;
    try {
      await simrsApi.jadwalkanOperasi(opKunjunganId, {
        layanan_id: opLayananId,
        ruangan_id: opRuanganId,
        jenis_anestesi: opAnestesi,
        jadwal_mulai: `${opTanggal} ${opJam}:00`
      });
      setFeedback({ type: 'ok', text: 'Jadwal tindakan operasi berhasil disimpan.' });
      setModalOpOpen(false);
      await loadOperasi();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menjadwalkan operasi.') });
    }
  };

  const handleCreateAmbulans = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await simrsApi.tambahAmbulans({
        plat_nomor: ambPlat.trim().toUpperCase(),
        jenis: ambJenis,
        tahun: Number(ambTahun),
        kapasitas: Number(ambKapasitas),
        status: 'SIAP',
        tgl_kir_berikutnya: ambKir
      });
      setFeedback({ type: 'ok', text: `Armada ambulans ${ambPlat.toUpperCase()} berhasil didaftarkan.` });
      setModalAmbOpen(false);
      setAmbPlat('');
      await loadAmbulans();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menambahkan armada ambulans.') });
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripAmbTarget || !tripPasienId || !tripLayananId) return;
    try {
      await simrsApi.catatPerjalananAmbulans(tripAmbTarget.ambulans_id, {
        pasien_id: tripPasienId,
        layanan_id: tripLayananId,
        asal: tripAsal.trim(),
        tujuan: tripTujuan.trim(),
        jarak_km: Number(tripJarak)
      });
      setFeedback({ type: 'ok', text: `Penugasan perjalanan ambulans ${tripAmbTarget.plat_nomor} tercatat.` });
      setTripAmbTarget(null);
      await loadAmbulans();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal mencatat perjalanan ambulans.') });
    }
  };

  const triaseTampil = igdQueue.filter((t) =>
    barisCocok(t, triaseQuery, ['level', 'nama_pasien', 'no_rm', 'keluhan_utama', 'keputusan', 'dpjp_nama'])
  );
  const bedTampil = beds.filter((b) =>
    barisCocok(b, bedIgdQuery, [
      'no_bed',
      'ruangan',
      'kelas_nama',
      'kelas',
      'status',
      'nama_pasien',
      'no_rm',
      'visite_terakhir'
    ])
  );
  const operasiTampil = opRows.filter((op) =>
    barisCocok(op, operasiQuery, [
      'nama_pasien',
      'no_rm',
      'nama_layanan',
      'ruangan',
      'jenis_anestesi',
      'status'
    ])
  );
  const ambulansTampil = ambRows.filter((a) =>
    barisCocok({ ...a }, ambulansQuery, ['plat_nomor', 'jenis', 'tahun', 'kapasitas', 'status'])
  );
  const logAmbulansTampil = tripRows.filter((tr) =>
    barisCocok(tr, logAmbulansQuery, ['plat_nomor', 'nama_pasien', 'asal', 'tujuan', 'status'])
  );

  return (
    <div>
      <div className="simrs-subtabs" role="tablist" aria-label="Submodul instalasi rumah sakit">
        {perms.igdRanapSubtabs.includes('igd') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'igd'}
            onClick={() => setSubtab('igd')}
          >
            {perms.canViewTriaseQueue ? 'IGD 24 Jam & Kunjungan' : 'Kunjungan & Admisi'}
          </button>
        )}
        {perms.igdRanapSubtabs.includes('ranap') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'ranap'}
            onClick={() => setSubtab('ranap')}
          >
            Bangsal &amp; Tempat Tidur Rawat Inap
          </button>
        )}
        {perms.igdRanapSubtabs.includes('operasi') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'operasi'}
            onClick={() => setSubtab('operasi')}
          >
            Kamar Operasi (IBS)
          </button>
        )}
        {perms.igdRanapSubtabs.includes('ambulans') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'ambulans'}
            onClick={() => setSubtab('ambulans')}
          >
            Armada &amp; Evakuasi Ambulans
          </button>
        )}
      </div>

      {feedback && (
        <div className={`banner-alert ${feedback.type === 'ok' ? 'banner-ok' : 'banner-error'}`}>
          {feedback.text}
        </div>
      )}

      {subtab === 'igd' && (
        <div>
          {isKlinis && (
            <div className="surface-card">
              <div className="surface-card-header">
                <div>
                  <h2 style={{ fontSize: '1.08rem' }}>Papan Prioritas Triase IGD Aktif</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    Diurutkan menurut prioritas kegawatdaruratan P1 (Resusitasi) hingga P5.
                  </p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={loadIgdAndVisits}>
                  Segarkan Triase
                </button>
              </div>
              {igdQueue.length === 0 ? (
                <div className="surface-card-body">
                  <StatePanel kind="empty" title="Tidak ada antrean triase IGD yang menunggu penanganan." />
                </div>
              ) : (
                <>
                  <div style={{ padding: '0.75rem 1.25rem 0' }}>
                    <TableSearch
                      value={triaseQuery}
                      onChange={setTriaseQuery}
                      placeholder="Cari pasien, No. RM, level, atau keluhan..."
                      ariaLabel="Cari antrean triase IGD"
                    />
                  </div>
                  <div className="table-scroll">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Level Triase</th>
                          <th>Pasien &amp; No. RM</th>
                          <th>Keluhan Utama</th>
                          <th>Keputusan Triase</th>
                          <th>DPJP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {triaseTampil.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center' }}>
                              Tidak ada data yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          triaseTampil.map((t) => (
                            <tr key={String(t.triase_id)}>
                              <td>
                                <span
                                  className={`status-tag ${
                                    t.level === 'P1' || t.level === 'P2' ? 'tag-danger' : 'tag-warn'
                                  }`}
                                >
                                  {String(t.level)}
                                </span>
                              </td>
                              <td>
                                <strong>{String(t.nama_pasien ?? '-')}</strong>
                                <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                                  {String(t.no_rm ?? '')}
                                </div>
                              </td>
                              <td>{String(t.keluhan_utama ?? '-')}</td>
                              <td>{String(t.keputusan ?? '-')}</td>
                              <td>{String(t.dpjp_nama ?? '-')}</td>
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

          <div className="surface-card">
            <div className="surface-card-header">
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <label htmlFor="filter-kj-jenis" className="field-label">
                  Jalur:
                </label>
                <select
                  id="filter-kj-jenis"
                  className="field-select"
                  style={{ width: 'auto', minHeight: '40px' }}
                  value={kjJenis}
                  onChange={(e) => {
                    setKjJenis(e.target.value as '' | 'IGD' | 'RAWAT_INAP' | 'RAWAT_JALAN');
                    setKjPage(1);
                  }}
                >
                  <option value="">Semua Kunjungan RS</option>
                  <option value="IGD">IGD 24 Jam</option>
                  <option value="RAWAT_INAP">Rawat Inap</option>
                  <option value="RAWAT_JALAN">Rawat Jalan</option>
                </select>
                <select
                  aria-label="Filter status kunjungan"
                  className="field-select"
                  style={{ width: 'auto', minHeight: '40px' }}
                  value={kjStatus}
                  onChange={(e) => {
                    setKjStatus(e.target.value as '' | 'AKTIF' | 'MENUNGGU' | 'SELESAI' | 'BATAL');
                    setKjPage(1);
                  }}
                >
                  <option value="">Semua Status</option>
                  <option value="AKTIF">AKTIF</option>
                  <option value="MENUNGGU">MENUNGGU</option>
                  <option value="SELESAI">SELESAI</option>
                  <option value="BATAL">BATAL</option>
                </select>
                <input
                  type="text"
                  aria-label="Cari kunjungan pasien"
                  className="field-input"
                  style={{ width: '240px', minHeight: '40px' }}
                  placeholder="Cari nama pasien / No. RM..."
                  value={kjQuery}
                  onChange={(e) => {
                    setKjQuery(e.target.value);
                    setKjPage(1);
                  }}
                />
              </div>
            </div>

            {kjLoading ? (
              <div className="surface-card-body">
                <StatePanel kind="loading" title="Memuat kunjungan pasien..." />
              </div>
            ) : kjError ? (
              <div className="surface-card-body">
                <StatePanel kind="error" title="Gagal Memuat Kunjungan" description={kjError} onRetry={loadIgdAndVisits} />
              </div>
            ) : kjRows.length === 0 ? (
              <div className="surface-card-body">
                <StatePanel kind="empty" title="Tidak ada kunjungan pada filter ini." />
              </div>
            ) : (
              <>
                <div className="table-scroll">
                  <table className="clinical-table">
                    <thead>
                      <tr>
                        <th>Tgl Masuk</th>
                        <th>Pasien</th>
                        <th>Jalur &amp; Unit</th>
                        <th>Status</th>
                        <th>Tindakan Instalasi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kjRows.map((k) => (
                        <tr key={String(k.kunjungan_id)}>
                          <td className="tabular-nums">{formatTanggalId(String(k.tgl_masuk ?? ''))}</td>
                          <td>
                            <strong>{String(k.nama_pasien ?? '-')}</strong>
                            <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              No. RM: {String(k.no_rm ?? '-')}
                            </div>
                          </td>
                          <td>
                            <span className={`status-tag ${k.jenis_kunjungan === 'IGD' ? 'tag-warn' : 'tag-info'}`}>
                              {String(k.jenis_kunjungan ?? '')}
                            </span>{' '}
                            <span>{String(k.nama_unit ?? '')}</span>
                          </td>
                          <td>
                            <span
                              className={`status-tag ${
                                k.status === 'SELESAI'
                                  ? 'tag-ok'
                                  : k.status === 'BATAL'
                                    ? 'tag-danger'
                                    : k.status === 'AKTIF'
                                      ? 'tag-info'
                                      : 'tag-neutral'
                              }`}
                            >
                              {String(k.status ?? '')}
                            </span>
                            {Boolean(k.no_bed) && (
                              <div style={{ fontSize: '0.76rem', color: 'var(--brand-teal)' }}>
                                Bed {String(k.no_bed)}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {isKlinis && k.status !== 'SELESAI' && k.status !== 'BATAL' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    setTriaseTarget(k);
                                    setTrKeluhan(String(k.triase_keluhan ?? ''));
                                  }}
                                >
                                  Catat Triase
                                </button>
                              )}
                              {canAdmisiBed && !k.rawat_inap_id && k.status !== 'SELESAI' && k.status !== 'BATAL' && (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={() => {
                                    setBedAllocTarget(k);
                                    if (emptyBeds[0]) setAllocBedId(String(emptyBeds[0].bed_id));
                                  }}
                                >
                                  Masuk Ranap
                                </button>
                              )}
                              {perms.canCancelKunjungan && k.status !== 'SELESAI' && k.status !== 'BATAL' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{ color: '#b91c1c', borderColor: 'rgba(185,28,28,0.35)' }}
                                  onClick={() => {
                                    setCancelKjTarget(k);
                                    setCancelKjAlasan('');
                                  }}
                                >
                                  Batalkan
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  meta={kjMeta}
                  page={kjPage}
                  perPage={kjPerPage}
                  rowCount={kjRows.length}
                  loading={kjLoading}
                  onPageChange={setKjPage}
                  onPerPageChange={(n) => {
                    setKjPerPage(n);
                    setKjPage(1);
                  }}
                />
              </>
            )}
          </div>
        </div>
      )}

      {subtab === 'ranap' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div>
              <h2 style={{ fontSize: '1.08rem' }}>Manajemen Tempat Tidur, Visite &amp; Kepulangan Rawat Inap</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                Tersedia {emptyBeds.length} tempat tidur kosong dari total {beds.length} bed terdaftar.
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadRanapBeds}>
              Segarkan Bed
            </button>
          </div>

          {ranapLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat matriks tempat tidur rawat inap..." />
            </div>
          ) : ranapError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Tempat Tidur" description={ranapError} onRetry={loadRanapBeds} />
            </div>
          ) : beds.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada tempat tidur terdaftar." />
            </div>
          ) : (
            <>
              <div style={{ padding: '0.75rem 1.25rem 0' }}>
                <TableSearch
                  value={bedIgdQuery}
                  onChange={setBedIgdQuery}
                  placeholder="Cari no. bed, bangsal, kelas, pasien, atau status..."
                  ariaLabel="Cari tempat tidur rawat inap"
                />
              </div>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>No. Bed &amp; Bangsal</th>
                      <th>Kelas</th>
                      <th>Status Bed</th>
                      <th>Pasien Dirawat</th>
                      <th>Visite Terakhir</th>
                      <th>Kendali Rawat Inap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bedTampil.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center' }}>
                          Tidak ada data yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                    bedTampil.map((b) => {
                    const st = String(b.status ?? '');
                    const occupied = st === 'TERISI' && Boolean(b.rawat_inap_id);
                    return (
                      <tr key={String(b.bed_id)}>
                        <td>
                          <strong>{String(b.no_bed)}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                            {String(b.ruangan ?? '-')} {b.lantai ? `(Lt. ${String(b.lantai)})` : ''}
                          </div>
                        </td>
                        <td>{String(b.kelas_nama ?? b.kelas ?? '-')}</td>
                        <td>
                          <span
                            className={`status-tag ${
                              st === 'KOSONG' ? 'tag-ok' : st === 'TERISI' ? 'tag-info' : 'tag-warn'
                            }`}
                          >
                            {st}
                          </span>
                        </td>
                        <td>
                          {occupied ? (
                            <div>
                              <strong>{String(b.nama_pasien ?? '-')}</strong>
                              <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                                RM: {String(b.no_rm ?? '-')} • Masuk {formatTanggalId(String(b.tgl_masuk ?? ''))}
                              </div>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--ink-muted)' }}>Siap ditempati</span>
                          )}
                        </td>
                        <td>
                          {occupied ? (
                            <div style={{ fontSize: '0.8rem', maxWidth: '240px' }}>
                              <div>
                                <strong>{Number(b.jumlah_visite ?? 0)}x visite</strong>
                              </div>
                              <div style={{ color: 'var(--ink-secondary)' }}>
                                {String(b.visite_terakhir ?? 'Belum ada catatan visite')}
                              </div>
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {occupied && perms.canVisiteDanPulang && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setVisiteTarget(b);
                                  setVisiteText('');
                                }}
                              >
                                Visite
                              </button>
                            )}
                            {occupied && canPindahBed && emptyBeds.length > 0 && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setPindahTarget(b);
                                  setPindahBedId(String(emptyBeds[0]!.bed_id));
                                }}
                              >
                                Pindah Bed
                              </button>
                            )}
                            {occupied && perms.canVisiteDanPulang && (
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => setPulangTarget(b)}
                              >
                                Pulangkan
                              </button>
                            )}
                            {!occupied && st !== 'KOSONG' && perms.canBedMaintenance && (
                              <button
                                type="button"
                                className="btn btn-teal btn-sm"
                                onClick={async () => {
                                  try {
                                    await simrsApi.ubahStatusTempatTidur(String(b.bed_id), 'KOSONG');
                                    await loadRanapBeds();
                                  } catch (err) {
                                    setFeedback({
                                      type: 'err',
                                      text: pesanErrorApi(err, 'Gagal menandai bed siap pakai.')
                                    });
                                  }
                                }}
                              >
                                Tandai Siap Pakai
                              </button>
                            )}
                          </div>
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

      {subtab === 'operasi' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <h2 style={{ fontSize: '1.08rem' }}>Jadwal Tindakan Instalasi Bedah Sentral (Kamar Operasi)</h2>
            {isDokter && (
              <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalOpOpen(true)}>
                Jadwalkan Operasi Baru
              </button>
            )}
          </div>

          {opLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat jadwal kamar operasi..." />
            </div>
          ) : opError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Jadwal Operasi" description={opError} onRetry={loadOperasi} />
            </div>
          ) : opRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada jadwal tindakan operasi tercatat." />
            </div>
          ) : (
            <>
              <div style={{ padding: '0.75rem 1.25rem 0' }}>
                <TableSearch
                  value={operasiQuery}
                  onChange={setOperasiQuery}
                  placeholder="Cari pasien, No. RM, tindakan, ruangan, atau status..."
                  ariaLabel="Cari jadwal operasi"
                />
              </div>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Jadwal Mulai</th>
                      <th>Pasien</th>
                      <th>Tindakan &amp; Kamar OK</th>
                      <th>Anestesi</th>
                      <th>Status</th>
                      {perms.canUpdateOperasi && <th>Pembaruan Status</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {operasiTampil.length === 0 ? (
                      <tr>
                        <td colSpan={perms.canUpdateOperasi ? 6 : 5} style={{ textAlign: 'center' }}>
                          Tidak ada data yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                    operasiTampil.map((op) => {
                    const st = String(op.status ?? '');
                    return (
                      <tr key={String(op.operasi_id)}>
                        <td className="tabular-nums">{formatTanggalId(String(op.jadwal_mulai ?? ''))}</td>
                        <td>
                          <strong>{String(op.nama_pasien ?? '-')}</strong>
                          <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            {String(op.no_rm ?? '')}
                          </div>
                        </td>
                        <td>
                          <strong>{String(op.nama_layanan ?? 'Tindakan Bedah')}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                            {String(op.ruangan ?? '-')}
                          </div>
                        </td>
                        <td>{String(op.jenis_anestesi ?? '-')}</td>
                        <td>
                          <span className={`status-tag ${st === 'SELESAI' ? 'tag-ok' : st === 'BATAL' ? 'tag-danger' : 'tag-warn'}`}>
                            {st}
                          </span>
                        </td>
                        {perms.canUpdateOperasi && (
                          <td>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                              {st === 'DIJADWALKAN' && (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={async () => {
                                    await simrsApi.ubahStatusOperasi(String(op.operasi_id), { status: 'BERLANGSUNG' });
                                    await loadOperasi();
                                  }}
                                >
                                  Mulai Operasi
                                </button>
                              )}
                              {(st === 'DIJADWALKAN' || st === 'BERLANGSUNG') && (
                                <button
                                  type="button"
                                  className="btn btn-navy btn-sm"
                                  onClick={async () => {
                                    await simrsApi.ubahStatusOperasi(String(op.operasi_id), {
                                      status: 'SELESAI',
                                      laporan: 'Tindakan operasi selesai tanpa komplikasi intraoperatif.'
                                    });
                                    await loadOperasi();
                                  }}
                                >
                                  Tandai Selesai
                                </button>
                              )}
                            </div>
                          </td>
                        )}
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

      {subtab === 'ambulans' && (
        <div>
          <div className="surface-card">
            <div className="surface-card-header">
              <h2 style={{ fontSize: '1.08rem' }}>Armada Ambulans Rumah Sakit</h2>
              {canAmbulansAdmin && (
                <button type="button" className="btn btn-navy btn-sm" onClick={() => setModalAmbOpen(true)}>
                  Tambah Armada
                </button>
              )}
            </div>

            {ambLoading ? (
              <div className="surface-card-body">
                <StatePanel kind="loading" title="Memuat armada ambulans..." />
              </div>
            ) : ambError ? (
              <div className="surface-card-body">
                <StatePanel kind="error" title="Gagal Memuat Ambulans" description={ambError} onRetry={loadAmbulans} />
              </div>
            ) : ambRows.length === 0 ? (
              <div className="surface-card-body">
                <StatePanel kind="empty" title="Belum ada armada ambulans terdaftar." />
              </div>
            ) : (
              <>
                <div style={{ padding: '0.75rem 1.25rem 0' }}>
                  <TableSearch
                    value={ambulansQuery}
                    onChange={setAmbulansQuery}
                    placeholder="Cari plat nomor, jenis, tahun, atau status..."
                    ariaLabel="Cari armada ambulans"
                  />
                </div>
                <div className="table-scroll">
                  <table className="clinical-table">
                    <thead>
                      <tr>
                        <th>Plat Nomor</th>
                        <th>Jenis &amp; Tahun</th>
                        <th>Kapasitas</th>
                        <th>Uji KIR Berikutnya</th>
                        <th>Status</th>
                        {canAmbulansTrip && <th>Aksi Evakuasi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {ambulansTampil.length === 0 ? (
                        <tr>
                          <td colSpan={canAmbulansTrip ? 6 : 5} style={{ textAlign: 'center' }}>
                            Tidak ada data yang cocok dengan pencarian.
                          </td>
                        </tr>
                      ) : (
                      ambulansTampil.map((a) => (
                      <tr key={a.ambulans_id}>
                        <td>
                          <strong>{a.plat_nomor}</strong>
                        </td>
                        <td>
                          {a.jenis} ({a.tahun})
                        </td>
                        <td className="tabular-nums">{a.kapasitas} pasien</td>
                        <td className="tabular-nums">{formatTanggalId(String(a.tgl_kir_berikutnya ?? ''))}</td>
                        <td>
                          <span className={`status-tag ${a.status === 'SIAP' ? 'tag-ok' : 'tag-warn'}`}>{a.status}</span>
                        </td>
                        {canAmbulansTrip && (
                          <td>
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() => setTripAmbTarget(a)}
                            >
                              Catat Perjalanan
                            </button>
                          </td>
                        )}
                      </tr>
                      ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {canAmbulansTrip && (
            <div className="surface-card">
              <div className="surface-card-header">
                <h2 style={{ fontSize: '1.08rem' }}>Log Perjalanan &amp; Rujukan Ambulans</h2>
              </div>
              {tripRows.length === 0 ? (
                <div className="surface-card-body">
                  <StatePanel kind="empty" title="Belum ada riwayat perjalanan ambulans." />
                </div>
              ) : (
                <>
                  <div style={{ padding: '0.75rem 1.25rem 0' }}>
                    <TableSearch
                      value={logAmbulansQuery}
                      onChange={setLogAmbulansQuery}
                      placeholder="Cari armada, pasien, asal, tujuan, atau status..."
                      ariaLabel="Cari log perjalanan ambulans"
                    />
                  </div>
                  <div className="table-scroll">
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Waktu Berangkat</th>
                          <th>Armada</th>
                          <th>Pasien</th>
                          <th>Rute (Asal ke Tujuan)</th>
                          <th>Jarak</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logAmbulansTampil.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center' }}>
                              Tidak ada data yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                        logAmbulansTampil.map((tr) => (
                          <tr key={String(tr.perjalanan_id)}>
                            <td className="tabular-nums">{formatTanggalId(String(tr.waktu_berangkat ?? ''))}</td>
                            <td>
                              <strong>{String(tr.plat_nomor ?? '-')}</strong>
                            </td>
                            <td>{String(tr.nama_pasien ?? '-')}</td>
                            <td>
                              {String(tr.asal ?? '')} ke {String(tr.tujuan ?? '')}
                            </td>
                            <td className="tabular-nums">{String(tr.jarak_km ?? 0)} km</td>
                            <td>
                              <span className="status-tag tag-info">{String(tr.status ?? '')}</span>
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

      {/* Modal Triase */}
      <ModalDialog
        open={triaseTarget !== null}
        title={`Input Triase IGD: ${String(triaseTarget?.nama_pasien ?? '')}`}
        onClose={() => setTriaseTarget(null)}
      >
        <form onSubmit={handleSubmitTriase}>
          <div className="field-group">
            <label className="field-label" htmlFor="tr-lvl">
              Skala Prioritas Triase *
            </label>
            <select
              id="tr-lvl"
              className="field-select"
              value={trLevel}
              onChange={(e) => setTrLevel(e.target.value as 'P1' | 'P2' | 'P3' | 'P4' | 'P5')}
            >
              <option value="P1">P1 - Resusitasi Segera</option>
              <option value="P2">P2 - Gawat Darurat</option>
              <option value="P3">P3 - Mendesak</option>
              <option value="P4">P4 - Semi Mendesak</option>
              <option value="P5">P5 - Non-Darurat</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="tr-kel">
              Keluhan Utama Klinis *
            </label>
            <textarea
              id="tr-kel"
              className="field-textarea"
              value={trKeluhan}
              onChange={(e) => setTrKeluhan(e.target.value)}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="tr-kep">
              Keputusan Tindak Lanjut *
            </label>
            <select
              id="tr-kep"
              className="field-select"
              value={trKeputusan}
              onChange={(e) => setTrKeputusan(e.target.value)}
            >
              <option value="RESUSITASI_IGD">Tindakan Resusitasi IGD</option>
              <option value="OBSERVASI_IGD">Observasi Ruang Tindakan IGD</option>
              <option value="RAWAT_INAP">Rencana Rawat Inap / ICU</option>
              <option value="RAWAT_JALAN">Boleh Pulang / Kontrol Poli</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setTriaseTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Triase
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Alokasi Bed */}
      <ModalDialog
        open={bedAllocTarget !== null}
        title={`Admisi Tempat Tidur: ${String(bedAllocTarget?.nama_pasien ?? '')}`}
        onClose={() => setBedAllocTarget(null)}
      >
        <form onSubmit={handleSubmitAllocBed}>
          <div className="field-group">
            <label className="field-label" htmlFor="alloc-bed-sel">
              Pilih Tempat Tidur Kosong *
            </label>
            <select
              id="alloc-bed-sel"
              className="field-select"
              value={allocBedId}
              onChange={(e) => setAllocBedId(e.target.value)}
              required
            >
              <option value="">Pilih bed kosong</option>
              {emptyBeds.map((b) => (
                <option key={String(b.bed_id)} value={String(b.bed_id)}>
                  {String(b.no_bed)} • {String(b.ruangan)} ({String(b.kelas_nama ?? b.kelas)})
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setBedAllocTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Alokasikan Bed
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Visite */}
      <ModalDialog
        open={visiteTarget !== null}
        title={`Catatan Visite Rawat Inap: ${String(visiteTarget?.nama_pasien ?? '')}`}
        subtitle={`Bed ${String(visiteTarget?.no_bed ?? '')} (${String(visiteTarget?.ruangan ?? '')})`}
        onClose={() => setVisiteTarget(null)}
      >
        <form onSubmit={handleSubmitVisite}>
          <div className="field-group">
            <label className="field-label" htmlFor="visite-note">
              Perkembangan Klinis &amp; Instruksi DPJP *
            </label>
            <textarea
              id="visite-note"
              className="field-textarea"
              placeholder="Tuliskan hasil evaluasi tanda vital, respons terapi, dan instruksi perawatan..."
              value={visiteText}
              onChange={(e) => setVisiteText(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setVisiteTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Visite
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Pindah Bed */}
      <ModalDialog
        open={pindahTarget !== null}
        title={`Mutasi Tempat Tidur: ${String(pindahTarget?.nama_pasien ?? '')}`}
        onClose={() => setPindahTarget(null)}
      >
        <form onSubmit={handleSubmitPindah}>
          <div className="field-group">
            <label className="field-label" htmlFor="pindah-bed-sel">
              Tempat Tidur Tujuan *
            </label>
            <select
              id="pindah-bed-sel"
              className="field-select"
              value={pindahBedId}
              onChange={(e) => setPindahBedId(e.target.value)}
              required
            >
              {emptyBeds.map((b) => (
                <option key={String(b.bed_id)} value={String(b.bed_id)}>
                  {String(b.no_bed)} • {String(b.ruangan)} ({String(b.kelas_nama ?? b.kelas)})
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="pindah-alasan">
              Alasan Pindah Kamar
            </label>
            <input
              id="pindah-alasan"
              type="text"
              className="field-input"
              placeholder="Contoh: Step-down dari ICU ke Bangsal Kelas I"
              value={pindahAlasan}
              onChange={(e) => setPindahAlasan(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setPindahTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Proses Mutasi Bed
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Pulang Rawat Inap */}
      <ModalDialog
        open={pulangTarget !== null}
        title={`Pemulangan Pasien Rawat Inap: ${String(pulangTarget?.nama_pasien ?? '')}`}
        onClose={() => setPulangTarget(null)}
      >
        <form onSubmit={handleSubmitPulang}>
          <div className="field-group">
            <label className="field-label" htmlFor="pulang-cara">
              Cara Keluar Rumah Sakit *
            </label>
            <select
              id="pulang-cara"
              className="field-select"
              value={pulangCara}
              onChange={(e) => setPulangCara(e.target.value as 'SEMBUH' | 'DIRUJUK' | 'APS' | 'MENINGGAL')}
            >
              <option value="SEMBUH">Sembuh / Perbaikan Klinis</option>
              <option value="DIRUJUK">Dirujuk ke Fasilitas Lain</option>
              <option value="APS">Atas Permintaan Sendiri (APS)</option>
              <option value="MENINGGAL">Meninggal Dunia</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="pulang-catatan">
              Resume Medis Kepulangan &amp; Instruksi Kontrol
            </label>
            <textarea
              id="pulang-catatan"
              className="field-textarea"
              placeholder="Ringkasan kondisi pulang dan jadwal kontrol poliklinik..."
              value={pulangCatatan}
              onChange={(e) => setPulangCatatan(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setPulangTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Konfirmasi Pulangkan Pasien
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Jadwal Operasi */}
      <ModalDialog
        open={modalOpOpen}
        title="Jadwalkan Tindakan Kamar Operasi (IBS)"
        onClose={() => setModalOpOpen(false)}
      >
        <form onSubmit={handleCreateOperasi}>
          <div className="field-group">
            <label className="field-label" htmlFor="op-kj">
              Kunjungan Pasien *
            </label>
            <select
              id="op-kj"
              className="field-select"
              value={opKunjunganId}
              onChange={(e) => setOpKunjunganId(e.target.value)}
              required
            >
              <option value="">Pilih kunjungan aktif</option>
              {kjRows.map((k) => (
                <option key={String(k.kunjungan_id)} value={String(k.kunjungan_id)}>
                  {String(k.nama_pasien)} (RM: {String(k.no_rm)}) • {String(k.jenis_kunjungan)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="op-lay">
                Tindakan Pembedahan *
              </label>
              <select
                id="op-lay"
                className="field-select"
                value={opLayananId}
                onChange={(e) => setOpLayananId(e.target.value)}
                required
              >
                {services.map((s) => (
                  <option key={String(s.layanan_id)} value={String(s.layanan_id)}>
                    {String(s.nama)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="op-rg">
                Kamar Operasi *
              </label>
              <select
                id="op-rg"
                className="field-select"
                value={opRuanganId}
                onChange={(e) => setOpRuanganId(e.target.value)}
                required
              >
                {rooms.map((r) => (
                  <option key={r.ruangan_id} value={r.ruangan_id}>
                    {r.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="op-anes">
                Jenis Anestesi *
              </label>
              <select
                id="op-anes"
                className="field-select"
                value={opAnestesi}
                onChange={(e) => setOpAnestesi(e.target.value)}
              >
                <option value="GENERAL_ANESTHESIA">General Anesthesia</option>
                <option value="REGIONAL_SPINAL">Regional / Spinal</option>
                <option value="LOCAL_ANESTHESIA">Lokal</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="op-tgl">
                Tanggal *
              </label>
              <input
                id="op-tgl"
                type="date"
                className="field-input"
                value={opTanggal}
                onChange={(e) => setOpTanggal(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="op-jam">
                Jam Mulai *
              </label>
              <input
                id="op-jam"
                type="time"
                className="field-input"
                value={opJam}
                onChange={(e) => setOpJam(e.target.value)}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Jadwal Operasi
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tambah Ambulans */}
      <ModalDialog
        open={modalAmbOpen}
        title="Registrasi Armada Ambulans Baru"
        onClose={() => setModalAmbOpen(false)}
      >
        <form onSubmit={handleCreateAmbulans}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="amb-plat">
                Nomor Polisi / Plat *
              </label>
              <input
                id="amb-plat"
                type="text"
                className="field-input"
                placeholder="AD 9120 XC"
                value={ambPlat}
                onChange={(e) => setAmbPlat(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="amb-jenis">
                Kategori Armada *
              </label>
              <select
                id="amb-jenis"
                className="field-select"
                value={ambJenis}
                onChange={(e) => setAmbJenis(e.target.value)}
              >
                <option value="ADVANCE_LIFE_SUPPORT">Advance Life Support</option>
                <option value="TRANSPORT_MEDIS">Transportasi Medis</option>
                <option value="JENAZAH">Mobil Jenazah</option>
              </select>
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="amb-thn">
                Tahun *
              </label>
              <input
                id="amb-thn"
                type="number"
                className="field-input"
                value={ambTahun}
                onChange={(e) => setAmbTahun(Number(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="amb-kap">
                Kapasitas *
              </label>
              <input
                id="amb-kap"
                type="number"
                min={1}
                className="field-input"
                value={ambKapasitas}
                onChange={(e) => setAmbKapasitas(Number(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="amb-kir">
                Uji KIR Berikutnya *
              </label>
              <input
                id="amb-kir"
                type="date"
                className="field-input"
                value={ambKir}
                onChange={(e) => setAmbKir(e.target.value)}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalAmbOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Simpan Armada
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Perjalanan Ambulans */}
      <ModalDialog
        open={tripAmbTarget !== null}
        title={`Penugasan Perjalanan Ambulans: ${tripAmbTarget?.plat_nomor ?? ''}`}
        onClose={() => setTripAmbTarget(null)}
      >
        <form onSubmit={handleCreateTrip}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="trp-pasien">
                Pasien *
              </label>
              <select
                id="trp-pasien"
                className="field-select"
                value={tripPasienId}
                onChange={(e) => setTripPasienId(e.target.value)}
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
              <label className="field-label" htmlFor="trp-lay">
                Layanan Ambulans *
              </label>
              <select
                id="trp-lay"
                className="field-select"
                value={tripLayananId}
                onChange={(e) => setTripLayananId(e.target.value)}
                required
              >
                {services.map((s) => (
                  <option key={String(s.layanan_id)} value={String(s.layanan_id)}>
                    {String(s.nama)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="trp-asal">
                Lokasi Asal *
              </label>
              <input
                id="trp-asal"
                type="text"
                className="field-input"
                value={tripAsal}
                onChange={(e) => setTripAsal(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="trp-tujuan">
                Lokasi Tujuan *
              </label>
              <input
                id="trp-tujuan"
                type="text"
                className="field-input"
                value={tripTujuan}
                onChange={(e) => setTripTujuan(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="trp-jarak">
                Estimasi Jarak (km) *
              </label>
              <input
                id="trp-jarak"
                type="number"
                min={0}
                className="field-input"
                value={tripJarak}
                onChange={(e) => setTripJarak(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setTripAmbTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy">
              Berangkatkan Ambulans
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={cancelKjTarget !== null}
        title="Konfirmasi Pembatalan Kunjungan"
        onClose={() => {
          if (!cancelingKj) setCancelKjTarget(null);
        }}
      >
        <form onSubmit={handleConfirmCancelKunjungan}>
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <p style={{ margin: 0, lineHeight: 1.55 }}>
              Anda akan membatalkan kunjungan <strong>{String(cancelKjTarget?.jenis_kunjungan ?? '')}</strong> untuk
              pasien <strong>{String(cancelKjTarget?.nama_pasien ?? '-')}</strong> (No. RM:{' '}
              {String(cancelKjTarget?.no_rm ?? '-')}).
            </p>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Status kunjungan dan tagihan belum lunas akan diubah menjadi <strong>BATAL</strong>, serta tempat tidur
              rawat inap (jika ada) otomatis dibebaskan kembali.
            </p>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="batal-kj-alasan">
                Alasan Pembatalan (Opsional)
              </label>
              <input
                id="batal-kj-alasan"
                type="text"
                className="field-input"
                maxLength={255}
                placeholder="Contoh: Pasien membatalkan pemeriksaan / salah input poli"
                value={cancelKjAlasan}
                onChange={(e) => setCancelKjAlasan(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={cancelingKj}
                onClick={() => setCancelKjTarget(null)}
              >
                Tutup
              </button>
              <button
                type="submit"
                className="btn btn-navy"
                style={{ background: '#b91c1c', borderColor: '#b91c1c' }}
                disabled={cancelingKj}
              >
                {cancelingKj ? 'Membatalkan...' : 'Ya, Batalkan Kunjungan'}
              </button>
            </div>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
