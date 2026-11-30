import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { apiClient } from '../../../api/client';
import { RmeQueuePanel } from './RmeQueuePanel';
import { RmeSoapForm } from './RmeSoapForm';
import { RmeResepPanel } from './RmeResepPanel';
import { pesanErrorApi } from '../../../api/errors';
import {
  GUID_CLIENT_REGEX,
  MasterLayananRow,
  NotifyFn,
  RmeHandoff,
  resolvePatientRecord as resolvePatientRecordBase
} from '../helpers';

interface RmeInputViewProps {
  notify: NotifyFn;
  queue: any[];
  patients: any[];
  masterLayananList: MasterLayananRow[];
  masterObatList: Array<{ obat_id: string; nama_generik: string; harga_jual: number; satuan?: string }>;
  handoff?: RmeHandoff | null;
  onHandoffConsumed?: () => void;
}

export const RmeInputView: React.FC<RmeInputViewProps> = ({
  notify,
  queue,
  patients,
  masterLayananList,
  masterObatList,
  handoff,
  onHandoffConsumed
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
  const [rmeQueueFilter, setRmeQueueFilter] = useState<string>('');
  const [rmeLeftMode, setRmeLeftMode] = useState<'antrean' | 'pasien'>('antrean');
  const [selectedRmePatient, setSelectedRmePatient] = useState<any>(null);
  const [isSavingRme, setIsSavingRme] = useState<boolean>(false);
  const [rmeLayananId, setRmeLayananId] = useState<string>('');
  const [rmePickObatId, setRmePickObatId] = useState<string>('');
  const [rmePickObatQty, setRmePickObatQty] = useState<number>(1);
  const [rmeObatItems, setRmeObatItems] = useState<Array<{
    obat_id: string;
    nama: string;
    qty: number;
    harga_satuan: number;
  }>>([]);
  const [rmeForm, setRmeForm] = useState({
    tekanan_darah_sistolik: '',
    tekanan_darah_diastolik: '',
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

    const handleAddRmeObat = () => {
      if (!rmePickObatId) return;
      const found = masterObatList.find((o) => o.obat_id === rmePickObatId);
      if (!found) return;
      const qty = Math.max(1, Number(rmePickObatQty) || 1);
      setRmeObatItems((prev) => {
        const existingIdx = prev.findIndex((x) => x.obat_id === found.obat_id);
        if (existingIdx >= 0) {
          return prev.map((x, i) => (i === existingIdx ? { ...x, qty: x.qty + qty } : x));
        }
        return [
          ...prev,
          {
            obat_id: found.obat_id,
            nama: found.nama_generik,
            qty,
            harga_satuan: found.harga_jual
          }
        ];
      });
      setRmePickObatId('');
      setRmePickObatQty(1);
    };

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

      const obatSummaryText = rmeObatItems.map((o) => `${o.nama} (${o.qty}x)`).join(', ');
      const combinedPlan = [rmeForm.tindakan_resep.trim(), obatSummaryText ? `Resep: ${obatSummaryText}` : '']
        .filter(Boolean)
        .join(' | ');

      if (!combinedPlan) {
        notify('Isi rencana tindakan (P — Plan) atau tambahkan minimal satu resep obat.', 'error');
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

      try {
        await apiClient.post('/klinis/rme/simpan', {
          pasien_id: activePatient.pasien_id,
          layanan_id: validLayananId,
          diagnosa_id: validDiagnosaId,
          koreksi_dari_id: validKoreksiId,
          override_alergi: rmeOverrideAlergi,
          alasan_override: rmeOverrideAlergi ? rmeAlasanOverride.trim() : undefined,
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
            : `Pemeriksaan ${pasienNama} tersimpan, stok obat terpotong FEFO & tagihan otomatis diterbitkan.`,
          'success'
        );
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
  const isIdentityComplete = Boolean(
    activePatientView &&
      GUID_CLIENT_REGEX.test(activePatientView.pasien_id) &&
      activePatientView.nama.length >= 2 &&
      /^\d{16}$/.test(activePatientView.nik)
  );

  const selectedLayananObj = masterLayananList.find((l) => l.layanan_id === rmeLayananId);
  const layananTarif = selectedLayananObj?.harga || 0;
  const obatTotal = rmeObatItems.reduce((acc, o) => acc + o.harga_satuan * o.qty, 0);
  const autoBillEstimate = layananTarif + obatTotal;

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
            isIdentityComplete={isIdentityComplete}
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
            <span>Layanan: <strong>Rp {layananTarif.toLocaleString('id-ID')}</strong></span>
            <span>+</span>
            <span>Obat: <strong>Rp {obatTotal.toLocaleString('id-ID')}</strong></span>
            <span>=</span>
            <span style={{ fontSize: '0.85rem', color: '#0f172a' }}>
              Tagihan Kasir: <strong style={{ color: 'var(--color-primary-dark)', fontSize: '1rem' }}>Rp {autoBillEstimate.toLocaleString('id-ID')}</strong>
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
