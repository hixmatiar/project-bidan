import React from 'react';
import { MasterLayananRow } from '../helpers';

interface RmeSoapFormProps {
  activePatientView: any;
  isIdentityComplete: boolean;
  rmeForm: any;
  setRmeForm: React.Dispatch<React.SetStateAction<any>>;
  bpStatus: { label: string; bg: string; color: string; border: string } | null;
  masterDiagnosaList: Array<{ diagnosa_id: string; kode_icd: string; nama: string }>;
  rmeDiagnosaId: string;
  setRmeDiagnosaId: (v: string) => void;
  rmeLayananId: string;
  setRmeLayananId: (v: string) => void;
  masterLayananList: MasterLayananRow[];
}

export const RmeSoapForm: React.FC<RmeSoapFormProps> = ({
  activePatientView,
  isIdentityComplete,
  rmeForm,
  setRmeForm,
  bpStatus,
  masterDiagnosaList,
  rmeDiagnosaId,
  setRmeDiagnosaId,
  rmeLayananId,
  setRmeLayananId,
  masterLayananList,
}) => (
  <>
              {/* 1. Active Patient Identity Banner Card */}
              <div className="rme-identity-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', minWidth: 0 }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      background: activePatientView ? 'var(--color-primary)' : '#e2e8f0',
                      color: activePatientView ? '#ffffff' : '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '1rem',
                      flexShrink: 0
                    }}
                  >
                    {activePatientView?.nama ? activePatientView.nama.charAt(0).toUpperCase() : '?'}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        {activePatientView ? activePatientView.nama : 'Belum Ada Pasien Dipilih'}
                      </span>
                      {activePatientView && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '0.16rem 0.5rem',
                            borderRadius: '9999px',
                            background: isIdentityComplete ? '#ecfdf5' : '#fffbeb',
                            color: isIdentityComplete ? '#065f46' : '#92400e',
                            border: `1px solid ${isIdentityComplete ? '#a7f3d0' : '#fde68a'}`
                          }}
                        >
                          {isIdentityComplete ? 'Identitas Terverifikasi' : 'Periksa Kelengkapan Data'}
                        </span>
                      )}
                    </div>

                    {activePatientView ? (
                      <div className="tabular-nums" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 0.9rem', marginTop: '0.3rem', fontSize: '0.76rem', color: '#475569' }}>
                        <span>
                          No. RM: <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{activePatientView.no_rm || '-'}</strong>
                        </span>
                        <span>
                          NIK: <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{activePatientView.nik || 'Belum diisi'}</strong>
                        </span>
                        <span>
                          JK: <strong>{activePatientView.jenis_kelamin === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}</strong>
                        </span>
                        {activePatientView.tgl_lahir && (
                          <span>
                            Lahir: <strong>{new Date(activePatientView.tgl_lahir).toLocaleDateString('id-ID')}</strong>
                          </span>
                        )}
                        {activePatientView.no_antrean && (
                          <span style={{ color: 'var(--color-primary-dark)', fontWeight: 700 }}>
                            Antrean {activePatientView.no_antrean}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                        Klik nama pasien pada daftar antrean atau direktori di sebelah kiri untuk memulai pemeriksaan.
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', minWidth: '235px' }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Layanan Pemeriksaan
                  </label>
                  <select
                    className="dash-select"
                    style={{ padding: '0.45rem 0.7rem', fontSize: '0.8rem', fontWeight: 600 }}
                    value={rmeLayananId}
                    onChange={(e) => setRmeLayananId(e.target.value)}
                  >
                    <option value="">-- Pilih Layanan Medis --</option>
                    {masterLayananList.map((l) => (
                      <option key={l.layanan_id} value={l.layanan_id}>
                        {l.nama}{l.harga > 0 ? ` — Rp ${l.harga.toLocaleString('id-ID')}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. Section: Tanda Vital & Obstetri */}
              <div className="rme-section-box">
                <div className="rme-section-header">
                  <div style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0f172a' }}>
                    1. Tanda Vital &amp; Pemeriksaan Obstetri
                  </div>
                  {bpStatus ? (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.18rem 0.55rem',
                        borderRadius: '6px',
                        background: bpStatus.bg,
                        color: bpStatus.color,
                        border: `1px solid ${bpStatus.border}`
                      }}
                    >
                      {bpStatus.label}
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Tanda (*) wajib diisi</span>
                  )}
                </div>

                <div className="rme-vital-strip">
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Sistolik (mmHg) *</label>
                    <input
                      type="number"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="120"
                      value={rmeForm.tekanan_darah_sistolik}
                      onChange={(e) => setRmeForm({ ...rmeForm, tekanan_darah_sistolik: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Diastolik (mmHg) *</label>
                    <input
                      type="number"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="80"
                      value={rmeForm.tekanan_darah_diastolik}
                      onChange={(e) => setRmeForm({ ...rmeForm, tekanan_darah_diastolik: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Berat Badan (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="60"
                      value={rmeForm.berat_badan}
                      onChange={(e) => setRmeForm({ ...rmeForm, berat_badan: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Usia Hamil (mgg)</label>
                    <input
                      type="text"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="28"
                      value={rmeForm.usia_kehamilan}
                      onChange={(e) => setRmeForm({ ...rmeForm, usia_kehamilan: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>TFU (cm)</label>
                    <input
                      type="number"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="24"
                      value={rmeForm.tinggi_fundus}
                      onChange={(e) => setRmeForm({ ...rmeForm, tinggi_fundus: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>DJJ (dpm)</label>
                    <input
                      type="number"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem', fontWeight: 600 }}
                      placeholder="142"
                      value={rmeForm.djj}
                      onChange={(e) => setRmeForm({ ...rmeForm, djj: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Presentasi</label>
                    <input
                      type="text"
                      className="dash-input"
                      style={{ padding: '0.46rem 0.6rem', fontSize: '0.84rem' }}
                      placeholder="Kepala"
                      value={rmeForm.presentasi}
                      onChange={(e) => setRmeForm({ ...rmeForm, presentasi: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* 3. Section: Dokumentasi Klinis SOAP */}
              <div className="rme-section-box">
                <div className="rme-section-header">
                  <div style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0f172a' }}>
                    2. Catatan Pemeriksaan Klinis (SOAP)
                  </div>
                </div>

                <datalist id="rekomendasi-diagnosa-icd10">
                  <option value="Z34.8 - Pengawasan Kehamilan Normal" />
                  <option value="Z35.9 - Pengawasan Kehamilan Risiko Tinggi" />
                  <option value="O80 - Persalinan Tunggal Spontan" />
                  <option value="Z39.2 - Perawatan Masa Nifas Rutin" />
                  <option value="Z30.0 - Konseling & Pelayanan Kontrasepsi (KB)" />
                  <option value="Z76.2 - Pemantauan Tumbuh Kembang Bayi Sehat" />
                </datalist>

                <div className="dash-grid-2" style={{ gap: '0.9rem' }}>
                  <div>
                    <label className="dash-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
                      <span className="rme-soap-tag" style={{ background: '#ede9fe', color: '#5b21b6' }}>S</span>
                      <span>Subjektif (Keluhan Pasien) *</span>
                    </label>
                    <textarea
                      rows={2}
                      className="dash-textarea"
                      style={{ fontSize: '0.835rem', padding: '0.55rem 0.7rem' }}
                      placeholder="Tuliskan keluhan utama dan riwayat singkat pasien..."
                      value={rmeForm.keluhan}
                      onChange={(e) => setRmeForm({ ...rmeForm, keluhan: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
                      <span className="rme-soap-tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>O</span>
                      <span>Objektif (Pemeriksaan Fisik)</span>
                    </label>
                    <textarea
                      rows={2}
                      className="dash-textarea"
                      style={{ fontSize: '0.835rem', padding: '0.55rem 0.7rem' }}
                      placeholder="Keadaan umum, kesadaran, konjungtiva, ekstremitas..."
                      value={rmeForm.pemeriksaan_fisik}
                      onChange={(e) => setRmeForm({ ...rmeForm, pemeriksaan_fisik: e.target.value })}
                    />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
                      <label className="dash-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', margin: 0 }}>
                        <span className="rme-soap-tag" style={{ background: '#fef3c7', color: '#92400e' }}>A</span>
                        <span>Asesmen (Diagnosa Kebidanan) *</span>
                      </label>
                      <input
                        type="text"
                        list="rekomendasi-diagnosa-icd10"
                        className="dash-input"
                        style={{ width: '165px', padding: '0.24rem 0.55rem', fontSize: '0.72rem' }}
                        placeholder="Kode ICD-10 (opsional)"
                        value={rmeForm.kode_icd10}
                        onChange={(e) => setRmeForm({ ...rmeForm, kode_icd10: e.target.value })}
                      />
                    </div>
                    <select
                      className="dash-select"
                      style={{ marginBottom: '0.45rem', padding: '0.42rem 0.6rem', fontSize: '0.8rem' }}
                      value={rmeDiagnosaId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setRmeDiagnosaId(nextId);
                        const picked = masterDiagnosaList.find((d) => d.diagnosa_id === nextId);
                        if (picked) {
                          setRmeForm({
                            ...rmeForm,
                            kode_icd10: picked.kode_icd !== '-' ? picked.kode_icd : '',
                            diagnosa: picked.nama
                          });
                        }
                      }}
                    >
                      <option value="">-- Pilih dari Master Diagnosis ICD-10 (atau ketik baru di bawah) --</option>
                      {masterDiagnosaList.map((d) => (
                        <option key={d.diagnosa_id} value={d.diagnosa_id}>
                          [{d.kode_icd}] {d.nama}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      className="dash-textarea"
                      style={{ fontSize: '0.835rem', padding: '0.55rem 0.7rem' }}
                      placeholder="Contoh: Pengawasan Kehamilan Normal Rutin (ANC Terpadu)..."
                      value={rmeForm.diagnosa}
                      onChange={(e) => {
                        setRmeDiagnosaId('');
                        setRmeForm({ ...rmeForm, diagnosa: e.target.value });
                      }}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
                      <span className="rme-soap-tag" style={{ background: '#dcfce7', color: '#166534' }}>P</span>
                      <span>Plan (Tindakan &amp; Tata Laksana) *</span>
                    </label>
                    <textarea
                      rows={2}
                      className="dash-textarea"
                      style={{ fontSize: '0.835rem', padding: '0.55rem 0.7rem' }}
                      placeholder="Rencana asuhan, instruksi konsumsi obat, dan edukasi..."
                      value={rmeForm.tindakan_resep}
                      onChange={(e) => setRmeForm({ ...rmeForm, tindakan_resep: e.target.value })}
                    />
                  </div>
                </div>
              </div>

  </>
);

export default RmeSoapForm;
