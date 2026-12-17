import React, { useCallback, useEffect, useState } from 'react';
import { simrsApi } from '../../api/endpoints';
import { pesanErrorApi } from '../../api/errors';
import type { PaginationMeta, Ruangan, UnitPelayananItem } from '../../api/types';
import { AddressInput, EMPTY_ADDRESS, type StructuredAddressValue } from '../common/AddressInput';
import { ModalDialog } from '../common/ModalDialog';
import { PaginationBar } from '../common/PaginationBar';
import { StatePanel } from '../common/StatePanel';
import { TableSearch } from '../common/TableSearch';
import { barisCocok } from '../common/tableSearchUtils';
import { getRolePermissions } from '../../utils/rbac';
import {
  formatTanggalId,
  getMinBirthDateIsoWib,
  getTodayIsoWib,
  sanitizeNikInput,
  sanitizePhoneInput,
  validateBirthdate,
  validateEmail,
  validateNik,
  validateNoRegionDuplicationClient,
  validatePhone
} from '../../utils/validators';

interface AdmisiPasienViewProps {
  effectiveProfile: string;
}

export const AdmisiPasienView: React.FC<AdmisiPasienViewProps> = ({ effectiveProfile }) => {
  const perms = getRolePermissions(effectiveProfile);
  const [subtab, setSubtab] = useState<'pasien' | 'antrean' | 'jadwal'>(perms.admisiSubtabs[0] ?? 'antrean');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!perms.admisiSubtabs.includes(subtab)) {
      setSubtab(perms.admisiSubtabs[0] ?? 'antrean');
    }
  }, [subtab, perms.admisiSubtabs]);

  // Master Refs
  const [units, setUnits] = useState<UnitPelayananItem[]>([]);
  const [rooms, setRooms] = useState<Ruangan[]>([]);
  const [services, setServices] = useState<Record<string, unknown>[]>([]);
  const [penjamins, setPenjamins] = useState<Record<string, unknown>[]>([]);
  const [beds, setBeds] = useState<Record<string, unknown>[]>([]);

  // Tab 1: Pasien Server-Side Pagination
  const [pasienRows, setPasienRows] = useState<Record<string, unknown>[]>([]);
  const [pasienMeta, setPasienMeta] = useState<PaginationMeta | null>(null);
  const [pasienPage, setPasienPage] = useState(1);
  const [pasienPerPage, setPasienPerPage] = useState(10);
  const [pasienQuery, setPasienQuery] = useState('');
  const [pasienLoading, setPasienLoading] = useState(false);
  const [pasienError, setPasienError] = useState<string | null>(null);

  // Modal Tambah / Edit Pasien
  const [modalPasienOpen, setModalPasienOpen] = useState(false);
  const [editingPasienId, setEditingPasienId] = useState<string | null>(null);
  const [legacyAlamat, setLegacyAlamat] = useState<string | null>(null);
  const [pNik, setPNik] = useState('');
  const [pNama, setPNama] = useState('');
  const [pJk, setPJk] = useState<'L' | 'P'>('L');
  const [pDob, setPDob] = useState('');
  const [pPob, setPPob] = useState('');
  const [pHp, setPHp] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pGolDarah, setPGolDarah] = useState('');
  const [pBayar, setPBayar] = useState<'MANDIRI' | 'BPJS' | 'ASURANSI'>('MANDIRI');
  const [pAddress, setPAddress] = useState<StructuredAddressValue>({ ...EMPTY_ADDRESS });
  const [savingPasien, setSavingPasien] = useState(false);
  const [formPasienErr, setFormPasienErr] = useState<string | null>(null);

  // Modal Admisi Kunjungan RS (Poli / IGD / Rawat Inap)
  const [admisiTarget, setAdmisiTarget] = useState<Record<string, unknown> | null>(null);
  const [admJenis, setAdmJenis] = useState<'RAWAT_JALAN' | 'IGD' | 'RAWAT_INAP'>('RAWAT_JALAN');
  const [admUnitId, setAdmUnitId] = useState('');
  const [admLayananId, setAdmLayananId] = useState('');
  const [admPenjaminId, setAdmPenjaminId] = useState('');
  const [admTriaseLevel, setAdmTriaseLevel] = useState<'P1' | 'P2' | 'P3' | 'P4' | 'P5'>('P3');
  const [admKeluhan, setAdmKeluhan] = useState('');
  const [admBedId, setAdmBedId] = useState('');
  const [savingAdmisi, setSavingAdmisi] = useState(false);

  // Tab 2: Antrean & Reservasi Server-Side Pagination
  const [rsvRows, setRsvRows] = useState<Record<string, unknown>[]>([]);
  const [rsvMeta, setRsvMeta] = useState<PaginationMeta | null>(null);
  const [rsvPage, setRsvPage] = useState(1);
  const [rsvPerPage, setRsvPerPage] = useState(10);
  const [rsvStatus, setRsvStatus] = useState('');
  const [rsvQuery, setRsvQuery] = useState('');
  const [rsvLoading, setRsvLoading] = useState(false);
  const [rsvError, setRsvError] = useState<string | null>(null);

  // Tab 3: Jadwal Praktik
  const [jadwalRows, setJadwalRows] = useState<Record<string, unknown>[]>([]);
  const [jadwalMeta, setJadwalMeta] = useState<PaginationMeta | null>(null);
  const [jadwalPage, setJadwalPage] = useState(1);
  const [jadwalPerPage, setJadwalPerPage] = useState(10);
  const [jadwalLoading, setJadwalLoading] = useState(false);
  const [jadwalError, setJadwalError] = useState<string | null>(null);
  const [stafMedisList, setStafMedisList] = useState<Record<string, unknown>[]>([]);
  const [modalJadwalOpen, setModalJadwalOpen] = useState(false);
  const [jdStafId, setJdStafId] = useState('');
  const [jdUnitId, setJdUnitId] = useState('');
  const [jdRuanganId, setJdRuanganId] = useState('');
  const [jdTanggal, setJdTanggal] = useState(getTodayIsoWib());
  const [jdMulai, setJdMulai] = useState('08:00');
  const [jdSelesai, setJdSelesai] = useState('12:00');
  const [jdKuota, setJdKuota] = useState(20);
  const [jdDurasi, setJdDurasi] = useState(15);
  const [editingJadwalId, setEditingJadwalId] = useState<string | null>(null);
  const [jdStafNama, setJdStafNama] = useState('');
  const [jdUnitNama, setJdUnitNama] = useState('');
  const [jdRuanganNama, setJdRuanganNama] = useState('');
  const [jadwalQuery, setJadwalQuery] = useState('');
  const [savingJadwal, setSavingJadwal] = useState(false);

  const canWalkIn = perms.canWalkInPasien;
  const canManageJadwal = perms.canManageJadwal;

  const loadMasterRefs = useCallback(async () => {
    try {
      const [uRes, rRes, lRes, bedRes] = await Promise.all([
        simrsApi.listUnit({ limit: 100 }),
        simrsApi.listRuangan({ limit: 100 }),
        simrsApi.listLayananMaster({ limit: 150 }),
        simrsApi.listTempatTidur()
      ]);
      const uData = uRes.data.data ?? [];
      const rData = rRes.data.data ?? [];
      const lData = lRes.data.data ?? [];
      const bData = bedRes.data.data ?? [];
      setUnits(uData);
      setRooms(rData);
      setServices(lData);
      setBeds(bData);
      if (uData[0]) {
        setAdmUnitId((prev) => prev || uData[0]!.unit_id);
        setJdUnitId((prev) => prev || uData[0]!.unit_id);
      }
      if (rData[0]) setJdRuanganId((prev) => prev || rData[0]!.ruangan_id);
      if (lData[0]) setAdmLayananId((prev) => prev || String(lData[0]!.layanan_id ?? ''));

      simrsApi
        .listPenjamin()
        .then((pj) => {
          const rows = pj.data.data ?? [];
          setPenjamins(rows);
          if (rows[0]) setAdmPenjaminId((prev) => prev || String(rows[0]!.penjamin_id ?? ''));
        })
        .catch(() => {});

      if (canManageJadwal) {
        simrsApi
          .listStaf({ page: 1, limit: 100 })
          .then((st) => {
            const rows = st.data.data ?? [];
            setStafMedisList(rows);
            if (rows[0]) setJdStafId((prev) => prev || String(rows[0]!.staf_id ?? ''));
          })
          .catch(() => {});
      }
    } catch {
      // Referensi opsional dimuat sesuai izin peran
    }
  }, [canManageJadwal]);

  useEffect(() => {
    void loadMasterRefs();
  }, [loadMasterRefs]);

  const loadPasien = useCallback(async () => {
    setPasienLoading(true);
    setPasienError(null);
    try {
      const res = await simrsApi.listPasienIdentitas({
        page: pasienPage,
        limit: pasienPerPage,
        ...(pasienQuery.trim() ? { q: pasienQuery.trim() } : {})
      });
      setPasienRows(res.data.data ?? []);
      setPasienMeta(res.data.meta ?? null);
    } catch (err) {
      setPasienError(pesanErrorApi(err, 'Gagal memuat data master pasien.'));
    } finally {
      setPasienLoading(false);
    }
  }, [pasienPage, pasienPerPage, pasienQuery]);

  const loadReservasi = useCallback(async () => {
    setRsvLoading(true);
    setRsvError(null);
    try {
      const res = await simrsApi.listReservasi({
        page: rsvPage,
        limit: rsvPerPage,
        ...(rsvStatus ? { status: rsvStatus } : {}),
        ...(rsvQuery.trim() ? { q: rsvQuery.trim() } : {})
      });
      setRsvRows(res.data.data ?? []);
      setRsvMeta(res.data.meta ?? null);
    } catch (err) {
      setRsvError(pesanErrorApi(err, 'Gagal memuat daftar reservasi poliklinik.'));
    } finally {
      setRsvLoading(false);
    }
  }, [rsvPage, rsvPerPage, rsvStatus, rsvQuery]);

  const loadJadwal = useCallback(async () => {
    setJadwalLoading(true);
    setJadwalError(null);
    try {
      const res = await simrsApi.listJadwalInternal({
        page: jadwalPage,
        limit: jadwalPerPage
      });
      setJadwalRows(res.data.data ?? []);
      setJadwalMeta(res.data.meta ?? null);
    } catch (err) {
      setJadwalError(pesanErrorApi(err, 'Gagal memuat jadwal praktik dokter.'));
    } finally {
      setJadwalLoading(false);
    }
  }, [jadwalPage, jadwalPerPage]);

  useEffect(() => {
    if (subtab === 'pasien') void loadPasien();
    if (subtab === 'antrean') void loadReservasi();
    if (subtab === 'jadwal') void loadJadwal();
  }, [subtab, loadPasien, loadReservasi, loadJadwal]);

  const openTambahPasien = () => {
    setEditingPasienId(null);
    setLegacyAlamat(null);
    setPNik('');
    setPNama('');
    setPJk('L');
    setPDob('');
    setPPob('');
    setPHp('');
    setPEmail('');
    setPGolDarah('');
    setPBayar('MANDIRI');
    setPAddress({ ...EMPTY_ADDRESS });
    setFormPasienErr(null);
    setModalPasienOpen(true);
  };

  const openEditPasien = (row: Record<string, unknown>) => {
    setEditingPasienId(String(row.pasien_id ?? ''));
    setLegacyAlamat(typeof row.alamat === 'string' ? row.alamat : null);
    setPNik(String(row.nik ?? '').trim());
    setPNama(String(row.nama ?? ''));
    setPJk(row.jenis_kelamin === 'P' ? 'P' : 'L');
    setPDob(String(row.tgl_lahir ?? '').slice(0, 10));
    setPPob(String(row.tempat_lahir ?? ''));
    setPHp(sanitizePhoneInput(String(row.no_telepon ?? '')));
    setPEmail(String(row.email ?? ''));
    setPGolDarah(String(row.gol_darah ?? ''));
    const jb = String(row.jenis_pembayaran ?? 'MANDIRI').toUpperCase();
    setPBayar(jb === 'BPJS' ? 'BPJS' : jb === 'ASURANSI' ? 'ASURANSI' : 'MANDIRI');
    setPAddress({
      province_id: String(row.province_id ?? ''),
      regency_id: String(row.regency_id ?? ''),
      district_id: String(row.district_id ?? ''),
      village_id: String(row.village_id ?? ''),
      province_name: String(row.province_name ?? ''),
      regency_name: String(row.regency_name ?? ''),
      district_name: String(row.district_name ?? ''),
      village_name: String(row.village_name ?? ''),
      street_address: String(row.street_address ?? ''),
      house_number: String(row.house_number ?? ''),
      rt: String(row.rt ?? ''),
      rw: String(row.rw ?? ''),
      postal_code: String(row.postal_code ?? ''),
      alamat: String(row.alamat ?? '')
    });
    setFormPasienErr(null);
    setModalPasienOpen(true);
  };

  const handleSavePasien = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormPasienErr(null);

    const nikErr = validateNik(pNik);
    if (nikErr) {
      setFormPasienErr(nikErr);
      return;
    }
    if (!pNama.trim()) {
      setFormPasienErr('Nama lengkap pasien wajib diisi.');
      return;
    }
    const dobErr = validateBirthdate(pDob, true);
    if (dobErr) {
      setFormPasienErr(dobErr);
      return;
    }
    const hpErr = validatePhone(pHp);
    if (hpErr) {
      setFormPasienErr(hpErr);
      return;
    }
    const emErr = validateEmail(pEmail, false);
    if (emErr) {
      setFormPasienErr(emErr);
      return;
    }

    const hasStructured = Boolean(pAddress.province_id || pAddress.street_address.trim());
    if (!editingPasienId || hasStructured) {
      if (!pAddress.province_id || !pAddress.regency_id || !pAddress.district_id || !pAddress.village_id) {
        setFormPasienErr('Lengkapi pilihan Provinsi, Kabupaten/Kota, Kecamatan, dan Kelurahan/Desa.');
        return;
      }
      if (!pAddress.street_address.trim() || !pAddress.rt.trim() || !pAddress.rw.trim()) {
        setFormPasienErr('Nama jalan, RT, dan RW wajib diisi.');
        return;
      }
      const dup = validateNoRegionDuplicationClient(pAddress.street_address, pAddress.house_number, {
        provinceName: pAddress.province_name,
        regencyName: pAddress.regency_name,
        districtName: pAddress.district_name,
        villageName: pAddress.village_name
      });
      if (dup.length > 0) {
        setFormPasienErr(dup[0] ?? 'Perbaiki duplikasi wilayah pada alamat.');
        return;
      }
    }

    const payload: Record<string, unknown> = {
      nik: pNik.trim(),
      nama: pNama.trim(),
      jenis_kelamin: pJk,
      tgl_lahir: pDob,
      ...(pPob.trim() ? { tempat_lahir: pPob.trim() } : {}),
      no_telepon: pHp.trim(),
      ...(pEmail.trim() ? { email: pEmail.trim().toLowerCase() } : {}),
      ...(pGolDarah ? { gol_darah: pGolDarah } : {}),
      jenis_pembayaran: pBayar
    };

    if (hasStructured) {
      payload.province_id = pAddress.province_id;
      payload.regency_id = pAddress.regency_id;
      payload.district_id = pAddress.district_id;
      payload.village_id = pAddress.village_id;
      payload.street_address = pAddress.street_address.trim();
      payload.house_number = pAddress.house_number.trim() || null;
      payload.rt = pAddress.rt.trim();
      payload.rw = pAddress.rw.trim();
      payload.postal_code = pAddress.postal_code.trim() || null;
    }

    setSavingPasien(true);
    try {
      if (editingPasienId) {
        await simrsApi.updatePasien(editingPasienId, payload);
        setFeedback({ type: 'ok', text: `Data pasien ${pNama.trim()} berhasil diperbarui.` });
      } else {
        await simrsApi.walkInPasien(payload);
        setFeedback({ type: 'ok', text: `Pasien baru ${pNama.trim()} berhasil didaftarkan ke rekam medis.` });
      }
      setModalPasienOpen(false);
      await loadPasien();
    } catch (err) {
      setFormPasienErr(pesanErrorApi(err, 'Gagal menyimpan data pasien.'));
    } finally {
      setSavingPasien(false);
    }
  };

  const handleSaveAdmisi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admisiTarget) return;
    setSavingAdmisi(true);
    setFeedback(null);
    try {
      await simrsApi.admisiKunjunganRs({
        pasien_id: String(admisiTarget.pasien_id),
        unit_id: admUnitId,
        jenis_kunjungan: admJenis,
        ...(admPenjaminId ? { penjamin_id: admPenjaminId } : {}),
        ...(admLayananId ? { layanan_id: admLayananId } : {}),
        ...(admJenis === 'IGD'
          ? {
              triase_level: admTriaseLevel,
              keluhan_utama: admKeluhan.trim() || 'Pasien masuk melalui Instalasi Gawat Darurat',
              keputusan_triase: 'OBSERVASI_IGD'
            }
          : {}),
        ...(admJenis === 'RAWAT_INAP' && admBedId ? { bed_id: admBedId } : {})
      });
      setFeedback({
        type: 'ok',
        text: `Kunjungan ${admJenis} untuk ${String(admisiTarget.nama ?? '')} berhasil dibuat.`
      });
      setAdmisiTarget(null);
      await loadMasterRefs();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal mendaftarkan kunjungan rumah sakit.') });
    } finally {
      setSavingAdmisi(false);
    }
  };

  const [cancelRsvTarget, setCancelRsvTarget] = useState<Record<string, unknown> | null>(null);
  const [cancelingRsv, setCancelingRsv] = useState(false);

  const handleUpdateReservasiStatus = async (id: string, nextStatus: string) => {
    setFeedback(null);
    try {
      await simrsApi.ubahStatusReservasi(id, nextStatus);
      setFeedback({ type: 'ok', text: `Status antrean diperbarui menjadi ${nextStatus}.` });
      await loadReservasi();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal memperbarui status antrean.') });
    }
  };

  const handleConfirmCancelReservasi = async () => {
    if (!cancelRsvTarget) return;
    setCancelingRsv(true);
    setFeedback(null);
    try {
      await simrsApi.batalkanReservasi(String(cancelRsvTarget.reservasi_id));
      setFeedback({
        type: 'ok',
        text: `Antrean #${String(cancelRsvTarget.nomor_antrean ?? '')} (${String(cancelRsvTarget.nama_pasien ?? cancelRsvTarget.pasien_nama ?? '')}) berhasil dibatalkan.`
      });
      setCancelRsvTarget(null);
      await loadReservasi();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal membatalkan antrean reservasi.') });
    } finally {
      setCancelingRsv(false);
    }
  };

  const openTambahJadwal = () => {
    setEditingJadwalId(null);
    setJdStafId('');
    setJdUnitId('');
    setJdRuanganId('');
    setJdStafNama('');
    setJdUnitNama('');
    setJdRuanganNama('');
    setJdTanggal(getTodayIsoWib());
    setJdMulai('08:00');
    setJdSelesai('12:00');
    setJdKuota(20);
    setJdDurasi(15);
    setModalJadwalOpen(true);
  };

  const openEditJadwal = (row: Record<string, unknown>) => {
    setEditingJadwalId(String(row.jadwal_id));
    setJdTanggal(String(row.tanggal ?? '').slice(0, 10));
    setJdMulai(String(row.jam_mulai ?? '').slice(0, 5));
    setJdSelesai(String(row.jam_selesai ?? '').slice(0, 5));
    setJdKuota(Number(row.kuota_maks ?? 0));
    setJdDurasi(Number(row.durasi_per_pasien ?? 15));
    setJdStafId(String(row.staf_id ?? ''));
    setJdUnitId(String(row.unit_id ?? ''));
    setJdRuanganId(String(row.ruangan_id ?? ''));
    setJdStafNama(String(row.staf_nama ?? '—'));
    setJdUnitNama(String(row.unit_nama ?? '—'));
    setJdRuanganNama(String(row.ruangan_nama ?? '—'));
    setModalJadwalOpen(true);
  };

  const handleSimpanJadwal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingJadwal(true);
    setFeedback(null);
    try {
      if (editingJadwalId) {
        await simrsApi.ubahJadwal(editingJadwalId, {
          tanggal: jdTanggal,
          jam_mulai: jdMulai,
          jam_selesai: jdSelesai,
          kuota_maks: Number(jdKuota),
          durasi_per_pasien: Number(jdDurasi)
        });
        setFeedback({ type: 'ok', text: 'Sesi jadwal praktik berhasil diperbarui.' });
      } else {
        await simrsApi.buatJadwal({
          staf_id: jdStafId,
          unit_id: jdUnitId,
          ruangan_id: jdRuanganId,
          tanggal: jdTanggal,
          jam_mulai: jdMulai,
          jam_selesai: jdSelesai,
          kuota_maks: Number(jdKuota),
          durasi_per_pasien: Number(jdDurasi),
          aktif: true
        });
        setFeedback({ type: 'ok', text: 'Sesi jadwal praktik dokter berhasil ditambahkan.' });
      }
      setModalJadwalOpen(false);
      setEditingJadwalId(null);
      await loadJadwal();
    } catch (err) {
      setFeedback({ type: 'err', text: pesanErrorApi(err, 'Gagal menyimpan sesi jadwal praktik.') });
    } finally {
      setSavingJadwal(false);
    }
  };

  const emptyBeds = beds.filter((b) => b.status === 'KOSONG');
  const jadwalTampil = jadwalRows.filter((j) =>
    barisCocok(j, jadwalQuery, ['staf_nama', 'unit_nama', 'ruangan_nama', 'tanggal', 'jam_mulai', 'jam_selesai'])
  );

  return (
    <div>
      <div className="simrs-subtabs" role="tablist" aria-label="Submodul admisi dan rawat jalan">
        {perms.admisiSubtabs.includes('pasien') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'pasien'}
            onClick={() => setSubtab('pasien')}
          >
            Pasien &amp; Walk-In
          </button>
        )}
        {perms.admisiSubtabs.includes('antrean') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'antrean'}
            onClick={() => setSubtab('antrean')}
          >
            Antrean &amp; Reservasi Poliklinik
          </button>
        )}
        {perms.admisiSubtabs.includes('jadwal') && (
          <button
            type="button"
            role="tab"
            className="subtab-btn"
            aria-selected={subtab === 'jadwal'}
            onClick={() => setSubtab('jadwal')}
          >
            Jadwal Praktik Spesialis
          </button>
        )}
      </div>

      {feedback && (
        <div className={`banner-alert ${feedback.type === 'ok' ? 'banner-ok' : 'banner-error'}`}>
          {feedback.text}
        </div>
      )}

      {subtab === 'pasien' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
              <label htmlFor="search-pasien-rs" className="field-label" style={{ marginRight: '0.25rem' }}>
                Cari Pasien:
              </label>
              <input
                id="search-pasien-rs"
                type="text"
                className="field-input"
                style={{ maxWidth: '320px', minHeight: '40px' }}
                placeholder="Nama, No. RM, atau NIK..."
                value={pasienQuery}
                onChange={(e) => {
                  setPasienQuery(e.target.value);
                  setPasienPage(1);
                }}
              />
            </div>
            {canWalkIn && (
              <button type="button" className="btn btn-navy btn-sm" onClick={openTambahPasien}>
                Tambah Pasien Baru
              </button>
            )}
          </div>

          {pasienLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat daftar pasien dari server..." />
            </div>
          ) : pasienError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Data Pasien" description={pasienError} onRetry={loadPasien} />
            </div>
          ) : pasienRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Tidak ada data pasien yang sesuai pencarian." />
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>No. RM &amp; NIK</th>
                      <th>Nama Pasien</th>
                      <th>JK / Tgl Lahir</th>
                      <th>Telepon &amp; Alamat</th>
                      <th>Aksi Pelayanan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pasienRows.map((p) => (
                      <tr key={String(p.pasien_id)}>
                        <td className="tabular-nums">
                          <strong>{String(p.no_rm ?? '-')}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{String(p.nik ?? '-')}</div>
                        </td>
                        <td>
                          <strong>{String(p.nama ?? '-')}</strong>
                        </td>
                        <td className="tabular-nums">
                          {String(p.jenis_kelamin ?? '-')} • {formatTanggalId(String(p.tgl_lahir ?? ''))}
                        </td>
                        <td>
                          <div className="tabular-nums">{String(p.no_telepon ?? '-')}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', maxWidth: '300px' }}>
                            {String(p.alamat ?? 'Alamat belum dilengkapi')}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditPasien(p)}
                            >
                              Edit Profil
                            </button>
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() => {
                                setAdmisiTarget(p);
                                setAdmKeluhan('');
                                if (emptyBeds[0]) setAdmBedId(String(emptyBeds[0].bed_id));
                              }}
                            >
                              Admisi RS
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={pasienMeta}
                page={pasienPage}
                perPage={pasienPerPage}
                rowCount={pasienRows.length}
                loading={pasienLoading}
                onPageChange={setPasienPage}
                onPerPageChange={(n) => {
                  setPasienPerPage(n);
                  setPasienPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {subtab === 'antrean' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label htmlFor="rsv-filter-status" className="field-label">
                Status:
              </label>
              <select
                id="rsv-filter-status"
                className="field-select"
                style={{ width: 'auto', minHeight: '40px' }}
                value={rsvStatus}
                onChange={(e) => {
                  setRsvStatus(e.target.value);
                  setRsvPage(1);
                }}
              >
                <option value="">Semua Status</option>
                <option value="MENUNGGU">MENUNGGU</option>
                <option value="DIPANGGIL">DIPANGGIL</option>
                <option value="DILAYANI">DILAYANI</option>
                <option value="SELESAI">SELESAI</option>
                <option value="BATAL">BATAL</option>
              </select>
              <input
                type="text"
                aria-label="Cari pasien pada daftar antrean"
                className="field-input"
                style={{ width: '240px', minHeight: '40px' }}
                placeholder="Cari nama pasien / No. RM..."
                value={rsvQuery}
                onChange={(e) => {
                  setRsvQuery(e.target.value);
                  setRsvPage(1);
                }}
              />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadReservasi}>
              Segarkan Antrean
            </button>
          </div>

          {rsvLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat antrean reservasi poliklinik..." />
            </div>
          ) : rsvError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Antrean" description={rsvError} onRetry={loadReservasi} />
            </div>
          ) : rsvRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Tidak ada antrean reservasi pada filter saat ini." />
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>No. Antrean</th>
                      <th>Tanggal &amp; Estimasi</th>
                      <th>Pasien</th>
                      <th>Layanan</th>
                      <th>Status</th>
                      <th>Kendali Loket / Poli</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rsvRows.map((r) => {
                      const st = String(r.status ?? '');
                      return (
                        <tr key={String(r.reservasi_id)}>
                          <td className="tabular-nums">
                            <strong>#{String(r.nomor_antrean ?? '-')}</strong>
                          </td>
                          <td className="tabular-nums">
                            {formatTanggalId(String(r.tanggal_antrean ?? r.tanggal ?? ''))}
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {String(r.estimasi_jam ?? '').slice(0, 5)} WIB ({String(r.metode_daftar ?? '')})
                            </div>
                          </td>
                          <td>
                            <strong>{String(r.nama_pasien ?? r.pasien_nama ?? '-')}</strong>
                            <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {String(r.no_rm ?? '')}
                            </div>
                          </td>
                          <td>{String(r.nama_layanan ?? r.layanan_nama ?? '-')}</td>
                          <td>
                            <span
                              className={`status-tag ${
                                st === 'SELESAI'
                                  ? 'tag-ok'
                                  : st === 'BATAL'
                                    ? 'tag-danger'
                                    : st === 'DIPANGGIL' || st === 'DILAYANI'
                                      ? 'tag-warn'
                                      : 'tag-info'
                              }`}
                            >
                              {st}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                              {st === 'MENUNGGU' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleUpdateReservasiStatus(String(r.reservasi_id), 'DIPANGGIL')}
                                >
                                  Panggil
                                </button>
                              )}
                              {(st === 'MENUNGGU' || st === 'DIPANGGIL') && (
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={() => handleUpdateReservasiStatus(String(r.reservasi_id), 'DILAYANI')}
                                >
                                  Layani
                                </button>
                              )}
                              {st === 'DILAYANI' && (
                                <button
                                  type="button"
                                  className="btn btn-navy btn-sm"
                                  onClick={() => handleUpdateReservasiStatus(String(r.reservasi_id), 'SELESAI')}
                                >
                                  Selesai
                                </button>
                              )}
                              {perms.canCancelReservasi && (st === 'MENUNGGU' || st === 'DIPANGGIL' || st === 'DILAYANI') && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{ color: '#b91c1c', borderColor: 'rgba(185,28,28,0.35)' }}
                                  onClick={() => setCancelRsvTarget(r)}
                                >
                                  Batalkan
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                meta={rsvMeta}
                page={rsvPage}
                perPage={rsvPerPage}
                rowCount={rsvRows.length}
                loading={rsvLoading}
                onPageChange={setRsvPage}
                onPerPageChange={(n) => {
                  setRsvPerPage(n);
                  setRsvPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {subtab === 'jadwal' && (
        <div className="surface-card">
          <div className="surface-card-header">
            <h2 style={{ fontSize: '1.08rem' }}>Jadwal Praktik Poliklinik Rumah Sakit</h2>
            {canManageJadwal && (
              <button type="button" className="btn btn-navy btn-sm" onClick={openTambahJadwal}>
                Tambah Sesi Jadwal
              </button>
            )}
          </div>

          {jadwalLoading ? (
            <div className="surface-card-body">
              <StatePanel kind="loading" title="Memuat sesi jadwal praktik..." />
            </div>
          ) : jadwalError ? (
            <div className="surface-card-body">
              <StatePanel kind="error" title="Gagal Memuat Jadwal" description={jadwalError} onRetry={loadJadwal} />
            </div>
          ) : jadwalRows.length === 0 ? (
            <div className="surface-card-body">
              <StatePanel kind="empty" title="Belum ada jadwal praktik terdaftar." />
            </div>
          ) : (
            <>
              <div style={{ padding: '0.75rem 1.25rem 0' }}>
                <TableSearch
                  value={jadwalQuery}
                  onChange={setJadwalQuery}
                  placeholder="Cari dokter, poli, ruangan, atau tanggal..."
                  ariaLabel="Cari jadwal praktik"
                />
              </div>
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Dokter</th>
                      <th>Poli</th>
                      <th>Ruangan</th>
                      <th>Tanggal</th>
                      <th>Jam Praktik</th>
                      <th>Kuota Maksimal</th>
                      <th>Durasi</th>
                      <th>Status Sesi</th>
                      {canManageJadwal && <th>Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {jadwalTampil.length === 0 ? (
                      <tr>
                        <td colSpan={canManageJadwal ? 9 : 8} style={{ textAlign: 'center' }}>
                          Tidak ada data yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      jadwalTampil.map((j) => {
                        const aktif = Boolean(j.aktif ?? j.is_active);
                        return (
                          <tr key={String(j.jadwal_id)}>
                            <td>{String(j.staf_nama ?? '—')}</td>
                            <td>{String(j.unit_nama ?? '—')}</td>
                            <td>{String(j.ruangan_nama ?? '—')}</td>
                            <td className="tabular-nums">
                              <strong>{formatTanggalId(String(j.tanggal ?? ''))}</strong>
                            </td>
                            <td className="tabular-nums">
                              {String(j.jam_mulai ?? '').slice(0, 5)} s/d {String(j.jam_selesai ?? '').slice(0, 5)} WIB
                            </td>
                            <td className="tabular-nums">{String(j.kuota_maks ?? 0)} pasien</td>
                            <td className="tabular-nums">{String(j.durasi_per_pasien ?? 0)} mnt</td>
                            <td>
                              <span className={`status-tag ${aktif ? 'tag-ok' : 'tag-neutral'}`}>
                                {aktif ? 'AKTIF' : 'NONAKTIF'}
                              </span>
                            </td>
                            {canManageJadwal && (
                              <td>
                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => openEditJadwal(j)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={async () => {
                                      try {
                                        await simrsApi.ubahJadwal(String(j.jadwal_id), { aktif: !aktif });
                                        await loadJadwal();
                                      } catch (err) {
                                        setFeedback({
                                          type: 'err',
                                          text: pesanErrorApi(err, 'Gagal mengubah status jadwal.')
                                        });
                                      }
                                    }}
                                  >
                                    {aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                  </button>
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
              <PaginationBar
                meta={jadwalMeta}
                page={jadwalPage}
                perPage={jadwalPerPage}
                rowCount={jadwalRows.length}
                loading={jadwalLoading}
                onPageChange={setJadwalPage}
                onPerPageChange={(n) => {
                  setJadwalPerPage(n);
                  setJadwalPage(1);
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Modal Tambah / Edit Pasien */}
      <ModalDialog
        open={modalPasienOpen}
        title={editingPasienId ? 'Perbarui Data Rekam Medis Pasien' : 'Registrasi Pasien Baru (Walk-In)'}
        subtitle="Dilengkapi validasi usia maksimal 130 tahun dan wilayah administratif Indonesia bertingkat."
        maxWidth="780px"
        onClose={() => setModalPasienOpen(false)}
      >
        {formPasienErr && <div className="banner-alert banner-error">{formPasienErr}</div>}
        <form onSubmit={handleSavePasien}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="mp-nik">
                NIK Pasien (16 digit) *
              </label>
              <input
                id="mp-nik"
                type="text"
                inputMode="numeric"
                className="field-input"
                value={pNik}
                onChange={(e) => setPNik(sanitizeNikInput(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-nama">
                Nama Lengkap Pasien *
              </label>
              <input
                id="mp-nama"
                type="text"
                className="field-input"
                value={pNama}
                onChange={(e) => setPNama(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid-4">
            <div className="field-group">
              <label className="field-label" htmlFor="mp-jk">
                Jenis Kelamin *
              </label>
              <select
                id="mp-jk"
                className="field-select"
                value={pJk}
                onChange={(e) => setPJk(e.target.value as 'L' | 'P')}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-dob">
                Tanggal Lahir *
              </label>
              <input
                id="mp-dob"
                type="date"
                className="field-input"
                min={getMinBirthDateIsoWib()}
                max={getTodayIsoWib()}
                value={pDob}
                onChange={(e) => setPDob(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-gol">
                Golongan Darah
              </label>
              <select
                id="mp-gol"
                className="field-select"
                value={pGolDarah}
                onChange={(e) => setPGolDarah(e.target.value)}
              >
                <option value="">Tidak diketahui</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="AB">AB</option>
                <option value="O">O</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-bayar">
                Penjamin Utama
              </label>
              <select
                id="mp-bayar"
                className="field-select"
                value={pBayar}
                onChange={(e) => setPBayar(e.target.value as 'MANDIRI' | 'BPJS' | 'ASURANSI')}
              >
                <option value="MANDIRI">Mandiri</option>
                <option value="BPJS">BPJS Kesehatan</option>
                <option value="ASURANSI">Asuransi</option>
              </select>
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="mp-pob">
                Tempat Lahir
              </label>
              <input
                id="mp-pob"
                type="text"
                className="field-input"
                value={pPob}
                onChange={(e) => setPPob(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-hp">
                Nomor Telepon *
              </label>
              <input
                id="mp-hp"
                type="tel"
                inputMode="numeric"
                className="field-input"
                value={pHp}
                onChange={(e) => setPHp(sanitizePhoneInput(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="mp-email">
                Email (opsional)
              </label>
              <input
                id="mp-email"
                type="email"
                className="field-input"
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
              />
            </div>
          </div>

          <AddressInput
            value={pAddress}
            onChange={setPAddress}
            required={!editingPasienId}
            legacyAddress={legacyAlamat}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalPasienOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy" disabled={savingPasien}>
              {savingPasien ? 'Menyimpan...' : editingPasienId ? 'Simpan Perubahan' : 'Simpan Pasien Baru'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Admisi Kunjungan RS */}
      <ModalDialog
        open={admisiTarget !== null}
        title={`Admisi Kunjungan RS: ${String(admisiTarget?.nama ?? '')}`}
        subtitle={`No. RM ${String(admisiTarget?.no_rm ?? '-')}`}
        onClose={() => setAdmisiTarget(null)}
      >
        <form onSubmit={handleSaveAdmisi}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="adm-jenis">
                Jalur Kunjungan *
              </label>
              <select
                id="adm-jenis"
                className="field-select"
                value={admJenis}
                onChange={(e) => setAdmJenis(e.target.value as 'RAWAT_JALAN' | 'IGD' | 'RAWAT_INAP')}
              >
                <option value="RAWAT_JALAN">Rawat Jalan (Poliklinik Spesialis)</option>
                <option value="IGD">Instalasi Gawat Darurat (IGD 24 Jam)</option>
                <option value="RAWAT_INAP">Admisi Langsung Rawat Inap</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="adm-unit">
                Unit Tujuan *
              </label>
              <select
                id="adm-unit"
                className="field-select"
                value={admUnitId}
                onChange={(e) => setAdmUnitId(e.target.value)}
                required
              >
                {units.map((u) => (
                  <option key={u.unit_id} value={u.unit_id}>
                    {u.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="adm-layanan">
                Tindakan / Konsultasi Awal
              </label>
              <select
                id="adm-layanan"
                className="field-select"
                value={admLayananId}
                onChange={(e) => setAdmLayananId(e.target.value)}
              >
                <option value="">Tanpa tagihan tindakan awal</option>
                {services.map((s) => (
                  <option key={String(s.layanan_id)} value={String(s.layanan_id)}>
                    {String(s.nama)}
                  </option>
                ))}
              </select>
            </div>
            {penjamins.length > 0 && (
              <div className="field-group">
                <label className="field-label" htmlFor="adm-penjamin">
                  Penjamin Biaya
                </label>
                <select
                  id="adm-penjamin"
                  className="field-select"
                  value={admPenjaminId}
                  onChange={(e) => setAdmPenjaminId(e.target.value)}
                >
                  {penjamins.map((pj) => (
                    <option key={String(pj.penjamin_id)} value={String(pj.penjamin_id)}>
                      {String(pj.nama)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {admJenis === 'IGD' && (
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="adm-triase">
                  Prioritas Triase Awal *
                </label>
                <select
                  id="adm-triase"
                  className="field-select"
                  value={admTriaseLevel}
                  onChange={(e) => setAdmTriaseLevel(e.target.value as 'P1' | 'P2' | 'P3' | 'P4' | 'P5')}
                >
                  <option value="P1">P1 - Resusitasi Segera (Kritis)</option>
                  <option value="P2">P2 - Gawat Darurat Mayor</option>
                  <option value="P3">P3 - Mendesak Sedang</option>
                  <option value="P4">P4 - Kurang Mendesak</option>
                  <option value="P5">P5 - Non-Darurat</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="adm-keluhan">
                  Keluhan Utama IGD *
                </label>
                <input
                  id="adm-keluhan"
                  type="text"
                  className="field-input"
                  placeholder="Contoh: Sesak napas akut dan nyeri dada"
                  value={admKeluhan}
                  onChange={(e) => setAdmKeluhan(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {admJenis === 'RAWAT_INAP' && (
            <div className="field-group">
              <label className="field-label" htmlFor="adm-bed">
                Pilih Tempat Tidur Tersedia ({emptyBeds.length} bed kosong) *
              </label>
              <select
                id="adm-bed"
                className="field-select"
                value={admBedId}
                onChange={(e) => setAdmBedId(e.target.value)}
                required
              >
                <option value="">Pilih tempat tidur</option>
                {emptyBeds.map((b) => (
                  <option key={String(b.bed_id)} value={String(b.bed_id)}>
                    Bed {String(b.no_bed)} • {String(b.ruangan)} ({String(b.kelas_nama ?? b.kelas)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setAdmisiTarget(null)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy" disabled={savingAdmisi}>
              {savingAdmisi ? 'Mendaftarkan...' : 'Buat Kunjungan'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Tambah / Edit Jadwal */}
      <ModalDialog
        open={modalJadwalOpen}
        title={editingJadwalId ? 'Edit Sesi Jadwal Praktik' : 'Tambah Sesi Jadwal Praktik Spesialis'}
        onClose={() => setModalJadwalOpen(false)}
      >
        <form onSubmit={handleSimpanJadwal}>
          <div className="field-group">
            <label className="field-label" htmlFor="jd-staf">
              Dokter / Tenaga Medis *
            </label>
            {editingJadwalId ? (
              <input id="jd-staf" type="text" className="field-input" value={jdStafNama} readOnly />
            ) : (
              <select
                id="jd-staf"
                className="field-select"
                value={jdStafId}
                onChange={(e) => setJdStafId(e.target.value)}
                required
              >
                {stafMedisList.map((s) => (
                  <option key={String(s.staf_id)} value={String(s.staf_id)}>
                    {String(s.nama)} ({String(s.jabatan ?? s.profesi_nama ?? '')})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="jd-unit">
                Unit Poliklinik *
              </label>
              {editingJadwalId ? (
                <input id="jd-unit" type="text" className="field-input" value={jdUnitNama} readOnly />
              ) : (
                <select
                  id="jd-unit"
                  className="field-select"
                  value={jdUnitId}
                  onChange={(e) => setJdUnitId(e.target.value)}
                  required
                >
                  {units.map((u) => (
                    <option key={u.unit_id} value={u.unit_id}>
                      {u.nama}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="jd-ruang">
                Ruangan Praktik *
              </label>
              {editingJadwalId ? (
                <input id="jd-ruang" type="text" className="field-input" value={jdRuanganNama} readOnly />
              ) : (
                <select
                  id="jd-ruang"
                  className="field-select"
                  value={jdRuanganId}
                  onChange={(e) => setJdRuanganId(e.target.value)}
                  required
                >
                  {rooms.map((r) => (
                    <option key={r.ruangan_id} value={r.ruangan_id}>
                      {r.nama}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="jd-tgl">
                Tanggal *
              </label>
              <input
                id="jd-tgl"
                type="date"
                className="field-input"
                value={jdTanggal}
                onChange={(e) => setJdTanggal(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="jd-mulai">
                Jam Mulai *
              </label>
              <input
                id="jd-mulai"
                type="time"
                className="field-input"
                value={jdMulai}
                onChange={(e) => setJdMulai(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="jd-selesai">
                Jam Selesai *
              </label>
              <input
                id="jd-selesai"
                type="time"
                className="field-input"
                value={jdSelesai}
                onChange={(e) => setJdSelesai(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="jd-kuota">
                Kuota *
              </label>
              <input
                id="jd-kuota"
                type="number"
                min={1}
                max={100}
                className="field-input"
                value={jdKuota}
                onChange={(e) => setJdKuota(Number(e.target.value))}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="jd-durasi">
                Durasi per Pasien (menit) *
              </label>
              <input
                id="jd-durasi"
                type="number"
                min={5}
                max={240}
                className="field-input"
                value={jdDurasi}
                onChange={(e) => setJdDurasi(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalJadwalOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-navy" disabled={savingJadwal}>
              {savingJadwal ? 'Menyimpan...' : editingJadwalId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={cancelRsvTarget !== null}
        title="Konfirmasi Pembatalan Antrean / Reservasi"
        onClose={() => {
          if (!cancelingRsv) setCancelRsvTarget(null);
        }}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, lineHeight: 1.55 }}>
            Batalkan antrean <strong>#{String(cancelRsvTarget?.nomor_antrean ?? '-')}</strong> atas nama{' '}
            <strong>{String(cancelRsvTarget?.nama_pasien ?? cancelRsvTarget?.pasien_nama ?? '-')}</strong>?
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            Status antrean dan kunjungan terkait yang belum dilayani akan diubah menjadi <strong>BATAL</strong> dan kuota jadwal akan dikembalikan.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={cancelingRsv}
              onClick={() => setCancelRsvTarget(null)}
            >
              Tutup
            </button>
            <button
              type="button"
              className="btn btn-navy"
              style={{ background: '#b91c1c', borderColor: '#b91c1c' }}
              disabled={cancelingRsv}
              onClick={() => void handleConfirmCancelReservasi()}
            >
              {cancelingRsv ? 'Membatalkan...' : 'Ya, Batalkan Antrean'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
