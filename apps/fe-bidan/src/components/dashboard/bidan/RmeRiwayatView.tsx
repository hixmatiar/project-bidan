import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import {
  formatKategoriObat,
  formatReadableLabel,
  formatWaktuWib,
  mapRmeRow,
  RmeSavedRow
} from '../helpers';
import { Pagination } from '../../common/Pagination';

interface RmeRiwayatViewProps {
  onStartKoreksi: (item: RmeSavedRow) => void;
  refreshToken?: number;
}

interface RmeDetailData {
  pemeriksaan_id: string;
  kunjungan_id: string;
  no_dokumen: string | null;
  status_kelengkapan: 'LENGKAP' | 'BELUM_LENGKAP' | string;
  waktu_pemeriksaan: string | null;
  waktu_diperbarui?: string | null;
  pasien: {
    pasien_id: string;
    no_rm: string;
    nik: string;
    nama: string;
    jenis_kelamin: string | null;
    tgl_lahir: string | null;
    no_telepon: string | null;
    alamat: string | null;
    jenis_pembayaran: string | null;
  };
  sudah_dikoreksi: boolean;
  tenaga_medis: {
    staf_id: string | null;
    nama: string;
    profesi: string;
    unit_nama: string;
  };
  tanda_vital: {
    sistolik: number | null;
    diastolik: number | null;
    nadi: number | null;
    suhu: number | null;
    frekuensi_napas: number | null;
    spo2: number | null;
    berat_badan: number | null;
    tinggi_badan: number | null;
  };
  pemeriksaan: {
    keluhan: string | null;
    pemeriksaan_fisik: string | null;
    asesmen: string | null;
    rencana: string | null;
    catatan_bebas: string | null;
    djj: number | null;
    tinggi_fundus: number | null;
    protokol_tambahan: string | null;
    catatan_edukasi: string | null;
    tgl_kontrol_ulang: string | null;
  };
  diagnosa_list: Array<{ diagnosa_id?: string; nama: string; kode_icd?: string | null; jenis?: string | null; keterangan?: string | null }>;
  alergi_list: Array<{
    alergi_id: string;
    kategori: string;
    nama: string;
    keterangan?: string | null;
    aktif?: boolean | number;
    obat_id?: string | null;
    nama_obat?: string | null;
    created_at?: string | null;
    kunjungan_id?: string | null;
  }>;
  tindakan_list: Array<{ tindakan_id?: string; nama: string; kode?: string | null; kategori?: string | null; qty?: number | null; waktu?: string | null; pelaksana?: string | null }>;
  resep_list: Array<{
    nama_obat: string;
    kode_obat?: string | null;
    kategori?: string | null;
    golongan?: string | null;
    bentuk?: string | null;
    satuan?: string | null;
    jumlah: number;
    qty_diserahkan?: number;
    qty_ditebus_luar?: number;
    item_status_penyerahan?: string | null;
    sumber_pemenuhan?: string | null;
    aturan_pakai?: string | null;
    status?: string | null;
  }>;
  catatan_list: Array<{ isi: string; jenis?: string | null; waktu?: string | null; penulis?: string | null }>;
}

const hitungUmurPasien = (rawTgl: string | null | undefined): string => {
  if (!rawTgl) return '-';
  const birth = new Date(rawTgl);
  if (Number.isNaN(birth.getTime())) return '-';
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '-';
  return years > 0 ? `${years} tahun` : `${months} bulan`;
};

const bersihkanRencanaDariResep = (rencana: string | null | undefined, hasResep: boolean): string => {
  const raw = String(rencana || '').trim();
  if (!raw) return '';
  if (!hasResep) return raw;
  return raw
    .replace(/\s*\|\s*Resep:\s*.+$/i, '')
    .replace(/^Resep:\s*.+$/i, '')
    .trim();
};

const KvRow: React.FC<{ label: string; value: React.ReactNode; compact?: boolean }> = ({
  label,
  value,
  compact = false
}) => (
  <div className={compact ? 'rme-kv-row rme-kv-row-compact' : 'rme-kv-row'}>
    <span className="rme-kv-label">{label}</span>
    <span className="rme-kv-colon">:</span>
    <span className="rme-kv-value">{value}</span>
  </div>
);

export const RmeRiwayatView: React.FC<RmeRiwayatViewProps> = ({ onStartKoreksi, refreshToken = 0 }) => {
  const [rmeSavedList, setRmeSavedList] = useState<RmeSavedRow[]>([]);
  const [rmeSearchTerm, setRmeSearchTerm] = useState<string>('');
  const [rmeCurrentPage, setRmeCurrentPage] = useState<number>(1);
  const [selectedRow, setSelectedRow] = useState<RmeSavedRow | null>(null);
  const [detailData, setDetailData] = useState<RmeDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string>('');
  const [listLoading, setListLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string>('');
  const [listReloadKey, setListReloadKey] = useState<number>(0);

  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError('');
    apiClient
      .post('/klinis/rme/list', { limit: 100 })
      .then((res) => {
        if (!active) return;
        if (res.data?.data && Array.isArray(res.data.data)) {
          setRmeSavedList(res.data.data.map((item: any) => mapRmeRow(item)));
        } else {
          setRmeSavedList([]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setListError(pesanErrorApi(err, 'Gagal memuat riwayat pemeriksaan RME.'));
        setRmeSavedList([]);
      })
      .finally(() => {
        if (active) setListLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshToken, listReloadKey]);

  const handleOpenDetail = async (item: RmeSavedRow) => {
    const targetId = item.pemeriksaan_id || item.kunjungan_id;
    setSelectedRow(item);
    setDetailData(null);
    setDetailError('');

    if (!targetId) {
      setDetailError('ID pemeriksaan tidak tersedia untuk catatan RME ini.');
      return;
    }

    setDetailLoading(true);
    try {
      const res = await apiClient.post(`/klinis/rme/${encodeURIComponent(targetId)}/detail`, {});
      if (res.data?.data) {
        setDetailData(res.data.data as RmeDetailData);
      } else {
        setDetailError('Data rincian RME tidak ditemukan di server.');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || 'Gagal memuat rincian RME dari server.';
      setDetailError(msg);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedRow(null);
    setDetailData(null);
    setDetailError('');
  };

  const filteredRme = rmeSavedList.filter((item) => {
    if (!rmeSearchTerm.trim()) return true;
    const q = rmeSearchTerm.toLowerCase();
    return (
      item.id.toLowerCase().includes(q) ||
      item.pasien_nama.toLowerCase().includes(q) ||
      item.nik.toLowerCase().includes(q) ||
      item.diagnosa.toLowerCase().includes(q) ||
      item.tindakan.toLowerCase().includes(q)
    );
  });
  const rmeTotalPages = Math.max(1, Math.ceil(filteredRme.length / 10));
  const pagedRme = filteredRme.slice((rmeCurrentPage - 1) * 10, rmeCurrentPage * 10);

  return (
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>Riwayat Pemeriksaan RME</h3>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', minWidth: '260px' }}>
          <input
            type="text"
            className="dash-input"
            placeholder="Cari nama, NIK, diagnosa..."
            value={rmeSearchTerm}
            onChange={(e) => {
              setRmeSearchTerm(e.target.value);
              setRmeCurrentPage(1);
            }}
          />
        </div>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>No. Dokumen</th>
              <th>Waktu Pemeriksaan</th>
              <th>Nama Pasien</th>
              <th>NIK</th>
              <th>Tanda Vital</th>
              <th>Diagnosa</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {listLoading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                  Memuat riwayat pemeriksaan...
                </td>
              </tr>
            ) : listError ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#b91c1c' }}>
                  <div style={{ marginBottom: '0.75rem' }}>{listError}</div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.78rem' }}
                    onClick={() => setListReloadKey((key) => key + 1)}
                  >
                    Coba Lagi
                  </button>
                </td>
              </tr>
            ) : pagedRme.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                  Belum ada riwayat pemeriksaan tercatat.
                </td>
              </tr>
            ) : (
              pagedRme.map((item) => {
                const isLengkap = item.status_kelengkapan !== 'BELUM_LENGKAP';
                return (
                  <tr key={item.pemeriksaan_id || item.id}>
                    <td style={{ fontWeight: 700, color: 'var(--color-primary-dark)', whiteSpace: 'nowrap' }}>{item.id}</td>
                    <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{item.waktu}</td>
                    <td style={{ fontWeight: 600 }}>{item.pasien_nama}</td>
                    <td style={{ fontFamily: 'monospace' }}>{item.nik}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                      TD: <strong>{item.tekanan_darah}</strong>
                      {item.djj && item.djj !== '-' ? ` | DJJ: ${item.djj}` : ''}
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.diagnosa}</td>
                    <td>
                      <span
                        className={`dash-badge ${isLengkap ? 'dash-badge-success' : 'dash-badge-warning'}`}
                        style={{ fontSize: '0.7rem' }}
                      >
                        {isLengkap ? 'Lengkap' : 'Belum Lengkap'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.26rem 0.65rem', fontSize: '0.73rem' }}
                          onClick={() => handleOpenDetail(item)}
                        >
                          Lihat Rincian
                        </button>
                        {item.sudah_dikoreksi ? (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>Telah Dikoreksi</span>
                        ) : item.kunjungan_id ? (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '0.26rem 0.6rem', fontSize: '0.73rem' }}
                            onClick={() => onStartKoreksi(item)}
                          >
                            Buat Koreksi
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 1.25rem', borderTop: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#64748b', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span>
          Halaman {rmeCurrentPage} dari {rmeTotalPages} ({filteredRme.length} catatan)
        </span>
        <Pagination
          currentPage={rmeCurrentPage}
          totalPages={rmeTotalPages}
          onPageChange={setRmeCurrentPage}
        />
      </div>

      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rincian Rekam Medis Elektronik"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '1rem',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.3)',
              border: '1px solid #e2e8f0'
            }}
          >
            <div style={{ padding: '1.15rem 1.4rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Rincian Rekam Medis Elektronik
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Nomor Dokumen: <strong>{detailData?.no_dokumen || selectedRow.id}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                aria-label="Tutup rincian RME"
                style={{ width: '32px', height: '32px', borderRadius: '50%', border: 'none', background: '#f1f5f9', color: '#475569', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: '1.25rem 1.4rem' }}>
              {detailLoading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                  Memuat rincian rekam medis dari database...
                </div>
              ) : detailError ? (
                <div style={{ padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '0.75rem', color: '#b91c1c', fontSize: '0.85rem' }}>
                  {detailError}
                </div>
              ) : detailData ? (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {/* 1. Identitas Pasien & Pemeriksaan */}
                  <div className="rme-detail-top-grid">
                    <section className="rme-detail-card">
                      <h4 className="rme-detail-heading">Identitas Pasien</h4>
                      <div className="rme-kv-list">
                        <KvRow label="Nama" value={detailData.pasien.nama || '-'} />
                        <KvRow label="Umur" value={hitungUmurPasien(detailData.pasien.tgl_lahir)} />
                        <KvRow
                          label="NIK"
                          value={<span style={{ fontFamily: 'monospace' }}>{detailData.pasien.nik || '-'}</span>}
                        />
                        <KvRow
                          label="Nomor RM"
                          value={<span style={{ fontFamily: 'monospace' }}>{detailData.pasien.no_rm || '-'}</span>}
                        />
                        <KvRow
                          label="Penjamin"
                          value={formatReadableLabel(detailData.pasien.jenis_pembayaran || 'MANDIRI')}
                        />
                        <KvRow label="Alamat" value={detailData.pasien.alamat || '-'} />
                      </div>
                    </section>

                    <section className="rme-detail-card">
                      <h4 className="rme-detail-heading">Pemeriksaan</h4>
                      <div className="rme-kv-list">
                        <KvRow
                          label="Waktu Pemeriksaan"
                          value={
                            detailData.waktu_pemeriksaan
                              ? formatWaktuWib(detailData.waktu_pemeriksaan)
                              : selectedRow.waktu
                          }
                        />
                        {detailData.waktu_diperbarui && (
                          <KvRow
                            label="Terakhir Diperbarui"
                            value={formatWaktuWib(detailData.waktu_diperbarui)}
                          />
                        )}
                        <KvRow label="Tenaga Medis" value={detailData.tenaga_medis.nama || '-'} />
                        <KvRow
                          label="Status Koreksi"
                          value={detailData.sudah_dikoreksi ? 'Sudah Dikoreksi' : 'Asli'}
                        />
                      </div>
                    </section>
                  </div>

                  {/* 2. Alergi */}
                  <section className="rme-detail-card rme-detail-card-alergi">
                    <h4 className="rme-detail-heading" style={{ color: '#9a3412', borderBottomColor: '#fed7aa' }}>
                      Alergi &amp; Kondisi Khusus
                    </h4>
                    {(() => {
                      const alergiTampil = detailData.alergi_list.filter(
                        (a) => a.aktif !== false && a.aktif !== 0
                      );
                      if (alergiTampil.length === 0) {
                        return (
                          <div style={{ fontSize: '0.84rem', color: '#9a3412' }}>
                            Tidak ada alergi atau kondisi khusus tercatat.
                          </div>
                        );
                      }
                      return (
                        <div style={{ display: 'grid', gap: '0.55rem' }}>
                          {alergiTampil.map((a) => {
                            const deskripsiParts = [
                              a.nama_obat ? `Obat terkait: ${a.nama_obat}` : '',
                              a.keterangan || ''
                            ].filter(Boolean);
                            return (
                              <div key={a.alergi_id} className="rme-alergi-card">
                                <div className="rme-alergi-top">
                                  <div className="rme-alergi-name">{a.nama}</div>
                                  <span className="rme-alergi-category">
                                    {formatReadableLabel(a.kategori)}
                                  </span>
                                </div>
                                {deskripsiParts.length > 0 && (
                                  <div className="rme-alergi-desc">{deskripsiParts.join(' — ')}</div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </section>

                  {/* 3. Hasil */}
                  <section className="rme-detail-card rme-detail-card-hasil">
                    <h4 className="rme-detail-heading" style={{ color: '#166534', borderBottomColor: '#bbf7d0' }}>
                      Hasil
                    </h4>
                    <div className="rme-hasil-grid">
                      <KvRow
                        compact
                        label="Tekanan Darah"
                        value={
                          detailData.tanda_vital.sistolik != null && detailData.tanda_vital.diastolik != null
                            ? `${detailData.tanda_vital.sistolik}/${detailData.tanda_vital.diastolik} mmHg`
                            : '-'
                        }
                      />
                      <KvRow
                        compact
                        label="Nadi"
                        value={detailData.tanda_vital.nadi != null ? `${detailData.tanda_vital.nadi} x/mnt` : '-'}
                      />
                      <KvRow
                        compact
                        label="Respirasi"
                        value={
                          detailData.tanda_vital.frekuensi_napas != null
                            ? `${detailData.tanda_vital.frekuensi_napas} x/mnt`
                            : '-'
                        }
                      />
                      <KvRow
                        compact
                        label="Suhu"
                        value={detailData.tanda_vital.suhu != null ? `${detailData.tanda_vital.suhu} °C` : '-'}
                      />
                      <KvRow
                        compact
                        label="SpO2"
                        value={detailData.tanda_vital.spo2 != null ? `${detailData.tanda_vital.spo2}%` : '-'}
                      />
                      <KvRow
                        compact
                        label="Berat Badan"
                        value={detailData.tanda_vital.berat_badan != null ? `${detailData.tanda_vital.berat_badan} kg` : '-'}
                      />
                      <KvRow
                        compact
                        label="Tinggi Badan"
                        value={detailData.tanda_vital.tinggi_badan != null ? `${detailData.tanda_vital.tinggi_badan} cm` : '-'}
                      />
                      <KvRow
                        compact
                        label="DJJ"
                        value={detailData.pemeriksaan.djj != null ? `${detailData.pemeriksaan.djj} dpm` : '-'}
                      />
                      <KvRow
                        compact
                        label="Tinggi Fundus"
                        value={
                          detailData.pemeriksaan.tinggi_fundus != null
                            ? `${detailData.pemeriksaan.tinggi_fundus} cm`
                            : '-'
                        }
                      />
                    </div>
                  </section>

                  {/* 4. Catatan Pemeriksaan (SOAP) */}
                  <section className="rme-detail-card">
                    <h4 className="rme-detail-heading">Catatan Pemeriksaan (SOAP)</h4>
                    <div className="rme-kv-list">
                      <KvRow label="Subjektif" value={detailData.pemeriksaan.keluhan || '-'} />
                      <KvRow label="Objektif" value={detailData.pemeriksaan.pemeriksaan_fisik || '-'} />
                      <KvRow
                        label="Asesmen"
                        value={
                          detailData.diagnosa_list.length > 0 ? (
                            <div style={{ display: 'grid', gap: '0.2rem' }}>
                              {detailData.diagnosa_list.map((d, idx) => (
                                <div key={idx}>
                                  {d.nama}
                                  {d.kode_icd && d.kode_icd !== '-' ? ` (${d.kode_icd})` : ''}
                                </div>
                              ))}
                            </div>
                          ) : (
                            detailData.pemeriksaan.asesmen || '-'
                          )
                        }
                      />
                      <KvRow
                        label="Rencana Tindakan"
                        value={(() => {
                          const rencanaBersih = bersihkanRencanaDariResep(
                            detailData.pemeriksaan.rencana,
                            detailData.resep_list.length > 0
                          );
                          const adaTindakan = detailData.tindakan_list.length > 0;
                          if (!rencanaBersih && !adaTindakan) return '-';
                          return (
                            <div style={{ display: 'grid', gap: '0.25rem' }}>
                              {rencanaBersih && <div>{rencanaBersih}</div>}
                              {adaTindakan &&
                                detailData.tindakan_list.map((t, idx) => (
                                  <div key={idx}>
                                    &bull; {t.nama}
                                    {t.pelaksana ? ` — ${t.pelaksana}` : ''}
                                  </div>
                                ))}
                            </div>
                          );
                        })()}
                      />
                      {detailData.pemeriksaan.tgl_kontrol_ulang && (
                        <KvRow label="Kontrol Ulang" value={detailData.pemeriksaan.tgl_kontrol_ulang} />
                      )}
                      {detailData.pemeriksaan.protokol_tambahan && (
                        <KvRow label="Protokol" value={detailData.pemeriksaan.protokol_tambahan} />
                      )}
                      {detailData.pemeriksaan.catatan_edukasi && (
                        <KvRow label="Catatan Edukasi" value={detailData.pemeriksaan.catatan_edukasi} />
                      )}
                      {detailData.pemeriksaan.catatan_bebas && (
                        <KvRow label="Catatan Lainnya" value={detailData.pemeriksaan.catatan_bebas} />
                      )}
                    </div>
                  </section>

                  {/* 5. Bagian Resep */}
                  <section className="rme-detail-card">
                    <h4 className="rme-detail-heading">Resep</h4>
                    {detailData.resep_list.length === 0 ? (
                      <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                        Tidak ada resep obat tercatat.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {detailData.resep_list.map((r, idx) => {
                          const satuanClean = String(r.satuan || 'unit').toLowerCase();
                          const kategoriClean = formatKategoriObat(r.kategori, r.golongan);
                          const stItem = String(r.item_status_penyerahan || 'BELUM_DISERAHKAN');
                          const stLabel =
                            stItem === 'SUDAH_DISERAHKAN'
                              ? 'Sudah Diserahkan (PMB)'
                              : stItem === 'DISERAHKAN_SEBAGIAN'
                              ? `Diserahkan Sebagian (${Number(r.qty_diserahkan || 0)} PMB / ${Number(r.qty_ditebus_luar || 0)} Luar)`
                              : stItem === 'DITEBUS_LUAR'
                              ? 'Ditebus Apotek Luar'
                              : 'Belum Diserahkan';
                          const stStyle =
                            stItem === 'SUDAH_DISERAHKAN'
                              ? { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46' }
                              : stItem === 'DISERAHKAN_SEBAGIAN'
                              ? { bg: '#fffbeb', border: '#fde68a', color: '#92400e' }
                              : stItem === 'DITEBUS_LUAR'
                              ? { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' }
                              : { bg: '#f8fafc', border: '#e2e8f0', color: '#475569' };
                          return (
                            <div key={idx} className="rme-resep-row" style={{ flexWrap: 'wrap', gap: '0.45rem' }}>
                              <div className="rme-resep-left">
                                <strong>{r.nama_obat}</strong>{' '}
                                <span style={{ color: '#475569', fontWeight: 500 }}>
                                  ({r.jumlah} {satuanClean})
                                </span>
                              </div>
                              <div className="rme-resep-right" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    padding: '0.16rem 0.5rem',
                                    borderRadius: '6px',
                                    background: stStyle.bg,
                                    border: `1px solid ${stStyle.border}`,
                                    color: stStyle.color
                                  }}
                                >
                                  {stLabel}
                                </span>
                                <span className="rme-resep-cat">{kategoriClean}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 6. Catatan Medis Lainnya */}
                  {detailData.catatan_list.length > 0 && (
                    <section className="rme-detail-card" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
                      <h4 className="rme-detail-heading" style={{ color: '#92400e', borderBottomColor: '#fde68a' }}>
                        Catatan Medis Lainnya
                      </h4>
                      <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.84rem', color: '#78350f' }}>
                        {detailData.catatan_list.map((c, idx) => (
                          <div key={idx}>
                            &bull; {c.isi}
                            {c.penulis ? ` — (${c.penulis})` : ''}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : null}
            </div>

            <div style={{ padding: '0.95rem 1.4rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCloseDetail}
              >
                Tutup
              </button>
              {!selectedRow.sudah_dikoreksi && selectedRow.kunjungan_id && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const row = selectedRow;
                    handleCloseDetail();
                    onStartKoreksi(row);
                  }}
                >
                  Buat Koreksi RME
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RmeRiwayatView;
