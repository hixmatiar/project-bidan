import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { apiClient } from '../../../api/client';
import { RmeQueuePanel } from './RmeQueuePanel';
import { RmeSoapForm } from './RmeSoapForm';
import { RmeResepPanel } from './RmeResepPanel';
import { pesanErrorApi } from '../../../api/errors';
import {
  formatReadableLabel,
  GUID_CLIENT_REGEX,
  MasterLayananRow,
  NotifyFn,
  RmeHandoff,
  resolvePatientRecord as resolvePatientRecordBase,
  todayIsoWib
} from '../helpers';

interface RmeInputViewProps {
  notify: NotifyFn;
  queue: any[];
  patients: any[];
  masterLayananList: MasterLayananRow[];
  masterObatList: Array<{
    obat_id: string;
    nama_generik: string;
    harga_jual: number;
    satuan?: string;
    kategori?: string;
    golongan?: string;
    stok_saat_ini?: number;
  }>;
  handoff?: RmeHandoff | null;
  onHandoffConsumed?: () => void;
  onSaved?: () => void;
}

export const RmeInputView: React.FC<RmeInputViewProps> = ({
  notify,
  queue,
  patients,
  masterLayananList,
  masterObatList,
  handoff,
  onHandoffConsumed,
  onSaved
}) => {
  const [masterDiagnosaList, setMasterDiagnosaList] = useState<Array<{
    diagnosa_id: string;
    kode_icd: string;
    nama: string;
  }>>([]);
  const [rmeDiagnosaId, setRmeDiagnosaId] = useState<string>('');
  const [rmeKoreksiDariId, setRmeKoreksiDariId] = useState<string | null>(null);
  const [rmeKoreksiLabel, setRmeKoreksiLabel] = useState<string | null>(null);
  const [rmeAlergiWarning, setRmeAlergiWarning] = useState<string | null>(null);
  const [rmeOverrideAlergi, setRmeOverrideAlergi] = useState<boolean>(false);
  const [rmeAlasanOverride, setRmeAlasanOverride] = useState<string>('');
  const [alergiBaruList, setAlergiBaruList] = useState<Array<{
    kategori: string;
    nama: string;
    obat_id?: string | null;
    obat_nama?: string;
    keterangan?: string | null;
  }>>([]);
  const [alergiNonaktifIds, setAlergiNonaktifIds] = useState<string[]>([]);
  const [existingAlergi, setExistingAlergi] = useState<Array<{
    alergi_id: string;
    kategori: string;
    nama: string;
    keterangan?: string | null;
    aktif?: boolean | number;
    kunjungan_waktu?: string | null;
    kunjungan_tanggal?: string | null;
    created_at?: string | null;
  }>>([]);
  const [alergiLoading, setAlergiLoading] = useState(false);
  const [alergiReloadKey, setAlergiReloadKey] = useState(0);
  const [alergiDraft, setAlergiDraft] = useState({
    kategori: 'ALERGI_OBAT',
    nama: '',
    obat_id: '',
    keterangan: ''
  });
  const [rmeQueueFilter, setRmeQueueFilter] = useState<string>('');
  const [rmeLeftMode, setRmeLeftMode] = useState<'antrean' | 'pasien'>('antrean');
  const [selectedRmePatient, setSelectedRmePatient] = useState<any>(null);
  const [isSavingRme, setIsSavingRme] = useState<boolean>(false);
  const [rmeLayananId, setRmeLayananId] = useState<string>('');
  const [rmePickObatId, setRmePickObatId] = useState<string>('');
  const [rmePickObatQty, setRmePickObatQty] = useState<number>(1);
  const [checkingStock, setCheckingStock] = useState<boolean>(false);
  const [resepStockFeedback, setResepStockFeedback] = useState<{
    type: 'success' | 'warning' | 'info';
    message: string;
  } | null>(null);
  const [rmeObatItems, setRmeObatItems] = useState<Array<{
    obat_id: string;
    nama: string;
    qty: number;
    harga_satuan: number;
    satuan?: string;
    kategori?: string;
    golongan?: string;
    stok_tersedia?: number;
    ketersediaan_status?: 'CUKUP' | 'SEBAGIAN' | 'TIDAK_TERSEDIA';
    pesan_ketersediaan?: string;
  }>>([]);
  const [rmeForm, setRmeForm] = useState({
    tekanan_darah_sistolik: '',
    tekanan_darah_diastolik: '',
    nadi: '',
    suhu: '',
    frekuensi_napas: '',
    spo2: '',
    tinggi_fundus: '',
    djj: '',
    berat_badan: '',
    usia_kehamilan: '',
    presentasi: '',
    keluhan: '',
    pemeriksaan_fisik: '',
    diagnosa: '',
    kode_icd10: '',
    tindakan_resep: '',
    protokol_tambahan: '',
    catatan_edukasi: '',
    tgl_kontrol_ulang: ''
  });

  const queueList = queue;
  const registeredPatients = patients;
  const resolvePatientRecord = (raw: any) => resolvePatientRecordBase(raw, registeredPatients, queueList);

  useEffect(() => {
    apiClient
      .post('/master/diagnosa/list', { limit: 200 })
      .then((res) => {
        if (Array.isArray(res.data?.data)) {
          setMasterDiagnosaList(
            res.data.data.map((d: any) => ({
              diagnosa_id: String(d.diagnosa_id || ''),
              kode_icd: String(d.kode_icd || '-'),
              nama: String(d.nama || '')
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const selectPatientForRme = (patient: any, _switchView = false) => {
    const resolved = resolvePatientRecord(patient);
    if (!resolved) return;
    setSelectedRmePatient(resolved);
    if (resolved.layanan_id && GUID_CLIENT_REGEX.test(resolved.layanan_id)) {
      setRmeLayananId(resolved.layanan_id);
    }
  };

  useEffect(() => {
    if (!handoff) return;
    selectPatientForRme(handoff.patient);
    if (handoff.koreksiDariId !== undefined) setRmeKoreksiDariId(handoff.koreksiDariId);
    if (handoff.koreksiLabel !== undefined) setRmeKoreksiLabel(handoff.koreksiLabel);
    if (handoff.prefill) setRmeForm((prev) => ({ ...prev, ...handoff.prefill }));
    onHandoffConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoff]);

    const handleAddRmeObat = async () => {
      if (!rmePickObatId) return;
      const found = masterObatList.find((o) => o.obat_id === rmePickObatId);
      if (!found) return;
      const qtyAdd = Math.max(1, Number(rmePickObatQty) || 1);

      let stokTersedia = Number(found.stok_saat_ini ?? 0);
      let satuan = (found.satuan || 'unit').toLowerCase();

      setCheckingStock(true);
      try {
        const res = await apiClient.post('/inventaris/list', { obat_id: found.obat_id, limit: 1 });
        const row = Array.isArray(res.data?.data) ? res.data.data[0] : null;
        if (row) {
          stokTersedia = Math.max(0, Number(row.stok_saat_ini !== undefined ? row.stok_saat_ini : row.stok_total ?? stokTersedia));
          if (row.satuan) satuan = String(row.satuan).toLowerCase();
        }
      } catch {
        // Fallback memakai cache masterObatList bila permintaan jaringan gagal
      } finally {
        setCheckingStock(false);
      }

      const existingItem = rmeObatItems.find((x) => x.obat_id === found.obat_id);
      const totalDiminta = (existingItem?.qty ?? 0) + qtyAdd;

      let ketersediaanStatus: 'CUKUP' | 'SEBAGIAN' | 'TIDAK_TERSEDIA' = 'CUKUP';
      let feedbackType: 'success' | 'warning' | 'info' = 'success';
      let pesan = `${found.nama_generik} tersedia. Stok PMB: ${stokTersedia} ${satuan}.`;

      if (stokTersedia <= 0) {
        ketersediaanStatus = 'TIDAK_TERSEDIA';
        feedbackType = 'warning';
        pesan = `${found.nama_generik} tidak tersedia di PMB. Pasien dapat menebus resep di apotek luar.`;
      } else if (stokTersedia < totalDiminta) {
        ketersediaanStatus = 'SEBAGIAN';
        feedbackType = 'warning';
        pesan = `${found.nama_generik} tersedia sebagian. Dibutuhkan ${totalDiminta} ${satuan}, stok PMB tersedia ${stokTersedia} ${satuan}.`;
      }

      setResepStockFeedback({ type: feedbackType, message: pesan });
      notify(pesan, feedbackType === 'success' ? 'success' : 'info');

      setRmeObatItems((prev) => {
        const existingIdx = prev.findIndex((x) => x.obat_id === found.obat_id);
        if (existingIdx >= 0) {
          return prev.map((x, i) =>
            i === existingIdx
              ? {
                  ...x,
                  qty: totalDiminta,
                  stok_tersedia: stokTersedia,
                  ketersediaan_status: ketersediaanStatus,
                  pesan_ketersediaan: pesan
                }
              : x
          );
        }
        return [
          ...prev,
          {
            obat_id: found.obat_id,
            nama: found.nama_generik,
            qty: totalDiminta,
            harga_satuan: found.harga_jual,
            satuan: found.satuan,
            kategori: found.kategori,
            golongan: found.golongan,
            stok_tersedia: stokTersedia,
            ketersediaan_status: ketersediaanStatus,
            pesan_ketersediaan: pesan
          }
        ];
      });
      setRmePickObatId('');
      setRmePickObatQty(1);
    };

    useEffect(() => {
      const pid = selectedRmePatient?.pasien_id;
      setAlergiBaruList([]);
      setAlergiNonaktifIds([]);
      setExistingAlergi([]);
      if (!pid || !GUID_CLIENT_REGEX.test(String(pid))) return;
      let active = true;
      setAlergiLoading(true);
      apiClient
        .post(`/pasien/${encodeURIComponent(String(pid))}/rme/detail`, {})
        .then((res) => {
          if (active) setExistingAlergi(Array.isArray(res.data?.data?.alergi) ? res.data.data.alergi : []);
        })
        .catch(() => {
          if (active) setExistingAlergi([]);
        })
        .finally(() => {
          if (active) setAlergiLoading(false);
        });
      return () => {
        active = false;
      };
    }, [selectedRmePatient?.pasien_id, alergiReloadKey]);

    const handleSaveRme = async () => {
      const activePatient = resolvePatientRecord(selectedRmePatient);
      if (!activePatient) {
        notify('Pilih pasien dari daftar antrean atau daftar pasien di panel kiri terlebih dahulu.', 'error');
        return;
      }

      // Validasi kelengkapan identitas dari record pasien aktif (bukan input NIK terpisah)
      const missingIdentityFields: string[] = [];
      if (!activePatient.pasien_id || !GUID_CLIENT_REGEX.test(activePatient.pasien_id)) {
        missingIdentityFields.push('ID Rekam Medis (UUID)');
      }
      if (!activePatient.nama || activePatient.nama.trim().length < 2) {
        missingIdentityFields.push('Nama Lengkap');
      }
      if (!activePatient.nik || !/^\d{16}$/.test(activePatient.nik)) {
        missingIdentityFields.push('NIK (16 digit angka)');
      }
      if (missingIdentityFields.length > 0) {
        notify(
          `Data pasien terpilih (${activePatient.nama || 'Pasien'}) belum lengkap pada field: ${missingIdentityFields.join(', ')}.`,
          'error'
        );
        return;
      }

      const sistolik = Number(rmeForm.tekanan_darah_sistolik);
      const diastolik = Number(rmeForm.tekanan_darah_diastolik);
      if (!sistolik || sistolik < 50 || sistolik > 260) {
        notify('Tekanan darah Sistolik wajib diisi (50 - 260 mmHg).', 'error');
        return;
      }
      if (!diastolik || diastolik < 30 || diastolik > 160) {
        notify('Tekanan darah Diastolik wajib diisi (30 - 160 mmHg).', 'error');
        return;
      }
      if (!rmeForm.keluhan || rmeForm.keluhan.trim().length < 3) {
        notify('Keluhan pasien (S — Subjektif) wajib diisi minimal 3 karakter.', 'error');
        return;
      }
      if (!rmeForm.diagnosa || rmeForm.diagnosa.trim().length < 3) {
        notify('Diagnosa klinis (A — Asesmen) wajib diisi minimal 3 karakter.', 'error');
        return;
      }

      const planText = rmeForm.tindakan_resep.trim();
      const combinedPlan = planText || (rmeObatItems.length > 0 ? 'Pemberian terapi obat sesuai resep' : '');

      if (!combinedPlan) {
        notify('Isi rencana tindakan (P — Plan) atau tambahkan minimal satu resep obat.', 'error');
        return;
      }

      if (rmeForm.tgl_kontrol_ulang && rmeForm.tgl_kontrol_ulang < todayIsoWib()) {
        notify('Tanggal kontrol ulang tidak boleh di masa lalu.', 'error');
        return;
      }

      setIsSavingRme(true);
      const pasienNama = activePatient.nama;
      const validLayananId =
        rmeLayananId && GUID_CLIENT_REGEX.test(rmeLayananId.trim()) ? rmeLayananId.trim() : undefined;
      const validDiagnosaId =
        rmeDiagnosaId && GUID_CLIENT_REGEX.test(rmeDiagnosaId.trim()) ? rmeDiagnosaId.trim() : undefined;
      const validKoreksiId =
        rmeKoreksiDariId && GUID_CLIENT_REGEX.test(rmeKoreksiDariId.trim()) ? rmeKoreksiDariId.trim() : undefined;
      const validReservasiId =
        activePatient.reservasi_id && GUID_CLIENT_REGEX.test(String(activePatient.reservasi_id).trim())
          ? String(activePatient.reservasi_id).trim()
          : undefined;
      const validKunjunganId =
        activePatient.kunjungan_id && GUID_CLIENT_REGEX.test(String(activePatient.kunjungan_id).trim())
          ? String(activePatient.kunjungan_id).trim()
          : undefined;

      try {
        await apiClient.post('/klinis/rme/simpan', {
          pasien_id: activePatient.pasien_id,
          reservasi_id: validReservasiId,
          kunjungan_id: validKunjunganId,
          layanan_id: validLayananId,
          diagnosa_id: validDiagnosaId,
          koreksi_dari_id: validKoreksiId,
          override_alergi: rmeOverrideAlergi,
          alasan_override: rmeOverrideAlergi ? rmeAlasanOverride.trim() : undefined,
          alergi_baru: alergiBaruList.map((a) => ({
            kategori: a.kategori,
            nama: a.nama,
            obat_id: a.obat_id || undefined,
            keterangan: a.keterangan || undefined
          })),
          alergi_nonaktif: alergiNonaktifIds,
          keluhan: rmeForm.keluhan.trim(),
          pemeriksaan_fisik: [
            rmeForm.pemeriksaan_fisik.trim() || 'Kondisi umum baik',
            rmeForm.presentasi.trim() ? `Presentasi: ${rmeForm.presentasi.trim()}` : ''
          ]
            .filter(Boolean)
            .join(' | '),
          asesmen: rmeForm.diagnosa.trim(),
          rencana: combinedPlan,
          diagnosa: rmeForm.diagnosa.trim(),
          tindakan_resep: combinedPlan,
          protokol_tambahan: rmeForm.protokol_tambahan || undefined,
          sistolik,
          diastolik,
          nadi: rmeForm.nadi ? Number(rmeForm.nadi) : undefined,
          suhu: rmeForm.suhu ? Number(rmeForm.suhu) : undefined,
          frekuensi_napas: rmeForm.frekuensi_napas ? Number(rmeForm.frekuensi_napas) : undefined,
          spo2: rmeForm.spo2 ? Number(rmeForm.spo2) : undefined,
          tinggi_fundus: rmeForm.tinggi_fundus ? Number(rmeForm.tinggi_fundus) : undefined,
          djj: rmeForm.djj ? Number(rmeForm.djj) : undefined,
          berat_badan: rmeForm.berat_badan ? Number(rmeForm.berat_badan) : undefined,
          usia_kehamilan: rmeForm.usia_kehamilan || undefined,
          kode_icd10: rmeForm.kode_icd10 || undefined,
          catatan_edukasi: rmeForm.catatan_edukasi || undefined,
          tgl_kontrol_ulang: rmeForm.tgl_kontrol_ulang || undefined,
          resep_obat: rmeObatItems
            .filter((item) => GUID_CLIENT_REGEX.test(String(item.obat_id || '').trim()))
            .map((item) => ({
              obat_id: item.obat_id.trim(),
              qty: item.qty,
              harga_satuan: item.harga_satuan
            }))
        });



        notify(
          validKoreksiId
            ? `Koreksi pemeriksaan ${pasienNama} berhasil disimpan secara append-only.`
            : `Pemeriksaan ${pasienNama} tersimpan. Resep tercatat terpisah untuk proses penyerahan obat di PMB atau apotek luar.`,
          'success'
        );
        onSaved?.();
        setRmeObatItems([]);
        setResepStockFeedback(null);
        setRmeDiagnosaId('');
        setRmeKoreksiDariId(null);
        setRmeKoreksiLabel(null);
        setRmeAlergiWarning(null);
        setRmeOverrideAlergi(false);
        setRmeAlasanOverride('');
        setAlergiBaruList([]);
        setAlergiNonaktifIds([]);
        setAlergiReloadKey((key) => key + 1);
        setRmeForm({
          tekanan_darah_sistolik: '',
          tekanan_darah_diastolik: '',
          nadi: '',
          suhu: '',
          frekuensi_napas: '',
          spo2: '',
          tinggi_fundus: '',
          djj: '',
          berat_badan: '',
          usia_kehamilan: '',
          presentasi: '',
          keluhan: '',
          pemeriksaan_fisik: '',
          diagnosa: '',
          kode_icd10: '',
          tindakan_resep: '',
          protokol_tambahan: '',
          catatan_edukasi: '',
          tgl_kontrol_ulang: ''
        });
      } catch (err) {
        if (axios.isAxiosError(err)) {
          const errBody = err.response?.data as {
            error?: { errorId?: string; message?: string; details?: { obat_alergi?: string[] } };
          } | undefined;
          const errId = errBody?.error?.errorId;
          if (errId === 'ERR-RME-01' || errId === 'ERR-RME-02') {
            const daftar = errBody?.error?.details?.obat_alergi?.join(', ');
            setRmeAlergiWarning(
              daftar
                ? `${errBody?.error?.message || 'Peringatan alergi obat'}: ${daftar}`
                : errBody?.error?.message || 'Peringatan: obat pada resep tercatat sebagai alergi pasien.'
            );
          }
        }
        // Seluruh isian formulir tetap utuh bila gagal (mis. stok tidak mencukupi / ERR-INV-01)!
        notify(pesanErrorApi(err, 'Gagal menyimpan pemeriksaan RME.'), 'error');
      } finally {
        setIsSavingRme(false);
      }
    };

  const activePatientView = resolvePatientRecord(selectedRmePatient);

  const selectedLayananObj = masterLayananList.find((l) => l.layanan_id === rmeLayananId);
  const layananTarif = selectedLayananObj?.harga || 0;
  const obatTotal = rmeObatItems.reduce((acc, o) => acc + o.harga_satuan * o.qty, 0);

  const sisNum = Number(rmeForm.tekanan_darah_sistolik) || 0;
  const diaNum = Number(rmeForm.tekanan_darah_diastolik) || 0;
  const bpStatus =
    sisNum >= 140 || diaNum >= 90
      ? { label: `${sisNum}/${diaNum} mmHg • Waspada Hipertensi`, bg: '#fef2f2', color: '#991b1b', border: '#fecaca' }
      : sisNum > 0 && diaNum > 0
      ? { label: `${sisNum}/${diaNum} mmHg • Tekanan Darah Normal`, bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0' }
      : null;

  return (
    <div className="rme-workspace">
      <RmeQueuePanel
        queue={queueList}
        patients={registeredPatients}
        rmeQueueFilter={rmeQueueFilter}
        setRmeQueueFilter={setRmeQueueFilter}
        rmeLeftMode={rmeLeftMode}
        setRmeLeftMode={setRmeLeftMode}
        selectedRmePatient={selectedRmePatient}
        onSelectPatient={(p) => selectPatientForRme(p)}
        notify={notify}
      />

      {/* RIGHT PANEL: REDESIGNED STRUCTURED CLINICAL SOAP WORKSPACE */}
      <div className="rme-form-panel">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <RmeSoapForm
            activePatientView={activePatientView}
            rmeForm={rmeForm}
            setRmeForm={setRmeForm}
            bpStatus={bpStatus}
            masterDiagnosaList={masterDiagnosaList}
            rmeDiagnosaId={rmeDiagnosaId}
            setRmeDiagnosaId={setRmeDiagnosaId}
            rmeLayananId={rmeLayananId}
            setRmeLayananId={setRmeLayananId}
            masterLayananList={masterLayananList}
          />
          <RmeResepPanel
            rmeForm={rmeForm}
            setRmeForm={setRmeForm}
            rmeObatItems={rmeObatItems}
            setRmeObatItems={setRmeObatItems}
            masterObatList={masterObatList}
            rmePickObatId={rmePickObatId}
            setRmePickObatId={setRmePickObatId}
            rmePickObatQty={rmePickObatQty}
            setRmePickObatQty={setRmePickObatQty}
            handleAddRmeObat={handleAddRmeObat}
            resepStockFeedback={resepStockFeedback}
            checkingStock={checkingStock}
          />
        </div>

        {/* Banner Mode Koreksi Kunjungan Append-Only */}
        {rmeKoreksiDariId && (
          <div
            style={{
              marginBottom: '0.85rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e3a8a',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap'
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
              Mode Koreksi Kunjungan Append-Only ({rmeKoreksiLabel || rmeKoreksiDariId.slice(0, 8)}) — entri asal tidak diubah.
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setRmeKoreksiDariId(null);
                setRmeKoreksiLabel(null);
              }}
              style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
            >
              Batalkan Mode Koreksi
            </button>
          </div>
        )}

        {/* Alergi & Kondisi Khusus Pasien (Disimpan Atomik Bersama RME) */}
        <div style={{ marginBottom: '1rem', padding: '0.95rem 1rem', borderRadius: '10px', border: '1px solid #fed7aa', background: '#fffbeb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: '#9a3412' }}>
              Alergi &amp; Kondisi Khusus Pasien
            </h4>
            {/* <span style={{ fontSize: '0.73rem', color: '#9a3412' }}>
              Disimpan atomik bersama pemeriksaan &amp; divalidasi langsung terhadap resep
            </span> */}
          </div>

          {alergiLoading ? (
            <p style={{ fontSize: '0.78rem', color: '#78350f', margin: '0 0 0.6rem' }}>Memuat riwayat alergi pasien...</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.4rem', marginBottom: '0.75rem' }}>
              {existingAlergi.filter((a) => a.aktif !== false && a.aktif !== 0 && !alergiNonaktifIds.includes(a.alergi_id)).length === 0 &&
                alergiBaruList.length === 0 && (
                  <p style={{ fontSize: '0.78rem', color: '#78350f', margin: 0 }}>
                    Belum ada alergi atau kondisi khusus aktif tercatat untuk pasien ini.
                  </p>
                )}
              {existingAlergi
                .filter((a) => a.aktif !== false && a.aktif !== 0 && !alergiNonaktifIds.includes(a.alergi_id))
                .map((a) => (
                    <div
                      key={a.alergi_id}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.7rem', background: '#ffffff', borderRadius: '6px', border: '1px solid #fde68a', fontSize: '0.78rem' }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <strong style={{ color: '#9a3412' }}>{a.nama}</strong>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9a3412', background: '#ffedd5', padding: '0.1rem 0.45rem', borderRadius: '9999px', flexShrink: 0 }}>
                            {formatReadableLabel(a.kategori)}
                          </span>
                        </div>
                        {a.keterangan && (
                          <div style={{ color: '#78350f', marginTop: '0.15rem' }}>{a.keterangan}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem', color: '#dc2626', flexShrink: 0 }}
                        onClick={() => setAlergiNonaktifIds((prev) => [...prev, a.alergi_id])}
                      >
                        Nonaktifkan
                      </button>
                    </div>
                  ))}
              {alergiBaruList.map((a, idx) => (
                <div
                  key={`new-${idx}`}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', padding: '0.5rem 0.75rem', background: '#fef3c7', borderRadius: '6px', border: '1px dashed #d97706', fontSize: '0.78rem' }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <strong style={{ color: '#92400e' }}>{a.nama}{a.obat_nama ? ` (${a.obat_nama})` : ''}</strong>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#92400e', background: '#fde68a', padding: '0.1rem 0.45rem', borderRadius: '9999px', flexShrink: 0 }}>
                        {formatReadableLabel(a.kategori)}
                      </span>
                    </div>
                    {a.keterangan && (
                      <div style={{ color: '#78350f', marginTop: '0.15rem' }}>{a.keterangan}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                    onClick={() => setAlergiBaruList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Batal
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.5rem', alignItems: 'end' }}>
            <div>
              <label className="dash-label" style={{ fontSize: '0.72rem' }}>Kategori</label>
              <select
                className="dash-select"
                value={alergiDraft.kategori}
                onChange={(e) => setAlergiDraft({ ...alergiDraft, kategori: e.target.value })}
              >
                <option value="ALERGI_OBAT">Alergi Obat</option>
                <option value="KEHAMILAN_RISIKO_TINGGI">Kehamilan Risiko Tinggi</option>
                <option value="PENYAKIT_BAWAAN">Penyakit Bawaan</option>
              </select>
            </div>
            <div>
              <label className="dash-label" style={{ fontSize: '0.72rem' }}>Nama Alergi / Kondisi (Maks 100)</label>
              <input
                type="text"
                maxLength={100}
                className="dash-input"
                placeholder="cth: Amoxicillin / Pre-eklampsia"
                value={alergiDraft.nama}
                onChange={(e) => setAlergiDraft({ ...alergiDraft, nama: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label" style={{ fontSize: '0.72rem' }}>Obat Terkait (Opsional)</label>
              <select
                className="dash-select"
                value={alergiDraft.obat_id}
                onChange={(e) => setAlergiDraft({ ...alergiDraft, obat_id: e.target.value })}
              >
                <option value="">-- Tidak Spesifik / Lainnya --</option>
                {masterObatList.map((o) => (
                  <option key={o.obat_id} value={o.obat_id}>{o.nama_generik}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="dash-label" style={{ fontSize: '0.72rem' }}>Keterangan (Opsional)</label>
              <input
                type="text"
                maxLength={255}
                className="dash-input"
                placeholder="Reaksi / catatan"
                value={alergiDraft.keterangan}
                onChange={(e) => setAlergiDraft({ ...alergiDraft, keterangan: e.target.value })}
              />
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.52rem 0.75rem', fontSize: '0.78rem', fontWeight: 700 }}
                onClick={() => {
                  const namaClean = alergiDraft.nama.trim();
                  if (!namaClean) {
                    notify('Isi nama alergi atau kondisi khusus terlebih dahulu.', 'error');
                    return;
                  }
                  const obatObj = masterObatList.find((o) => o.obat_id === alergiDraft.obat_id);
                  setAlergiBaruList((prev) => [
                    ...prev,
                    {
                      kategori: alergiDraft.kategori,
                      nama: namaClean,
                      obat_id: alergiDraft.obat_id || null,
                      obat_nama: obatObj?.nama_generik,
                      keterangan: alergiDraft.keterangan.trim() || null
                    }
                  ]);
                  setAlergiDraft({ kategori: 'ALERGI_OBAT', nama: '', obat_id: '', keterangan: '' });
                }}
              >
                Tambah Alergi
              </button>
            </div>
          </div>
        </div>

        {/* Banner Peringatan Red-Flag Alergi Obat (ERR-RME-01 / ERR-RME-02) */}
        {rmeAlergiWarning && (
          <div
            role="alert"
            style={{
              marginBottom: '0.85rem',
              padding: '0.85rem 1rem',
              borderRadius: '8px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b'
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.45rem' }}>
              {rmeAlergiWarning}
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', marginBottom: '0.45rem' }}>
              <input
                type="checkbox"
                checked={rmeOverrideAlergi}
                onChange={(e) => setRmeOverrideAlergi(e.target.checked)}
              />
              <span>Saya sudah membaca peringatan alergi obat pasien ini</span>
            </label>
            {rmeOverrideAlergi && (
              <input
                type="text"
                className="dash-input"
                placeholder="Wajib isi alasan klinis pemberian obat..."
                value={rmeAlasanOverride}
                onChange={(e) => setRmeAlasanOverride(e.target.value)}
                style={{ fontSize: '0.78rem', padding: '0.4rem 0.65rem', background: '#ffffff' }}
              />
            )}
          </div>
        )}

        {/* Bottom Auto-Billing Summary & Action Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', paddingTop: '0.95rem', borderTop: '1px solid #e2e8f0' }}>
          <div className="tabular-nums" style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.85rem' }}>
            <span>Tindakan Layanan: <strong>Rp {layananTarif.toLocaleString('id-ID')}</strong></span>
            <span>&bull;</span>
            <span>Estimasi Obat (jika ditebus di PMB): <strong>Rp {obatTotal.toLocaleString('id-ID')}</strong></span>
            <span>&bull;</span>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              Obat masuk tagihan kasir hanya saat diserahkan PMB
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              disabled={isSavingRme}
              onClick={() => {
                setRmeObatItems([]);
                setRmeDiagnosaId('');
                setRmeKoreksiDariId(null);
                setRmeKoreksiLabel(null);
                setRmeAlergiWarning(null);
                setRmeOverrideAlergi(false);
                setRmeAlasanOverride('');
                setRmeForm({
                  tekanan_darah_sistolik: '',
                  tekanan_darah_diastolik: '',
                  nadi: '',
                  suhu: '',
                  frekuensi_napas: '',
                  spo2: '',
                  tinggi_fundus: '',
                  djj: '',
                  berat_badan: '',
                  usia_kehamilan: '',
                  presentasi: '',
                  keluhan: '',
                  pemeriksaan_fisik: '',
                  diagnosa: '',
                  kode_icd10: '',
                  tindakan_resep: '',
                  protokol_tambahan: '',
                  catatan_edukasi: '',
                  tgl_kontrol_ulang: ''
                });
              }}
              className="btn btn-secondary"
              style={{ padding: '0.62rem 1rem', fontSize: '0.8rem', borderRadius: '8px' }}
            >
              Bersihkan Form
            </button>
            <button
              type="button"
              disabled={isSavingRme}
              onClick={handleSaveRme}
              className="btn btn-primary"
              style={{ padding: '0.65rem 1.4rem', fontSize: '0.84rem', fontWeight: 700, borderRadius: '8px' }}
            >
              {isSavingRme ? 'Menyimpan Pemeriksaan...' : 'Simpan RME & Kirim ke Kasir'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RmeInputView;
