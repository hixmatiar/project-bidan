import React, { useEffect, useState } from 'react';
import { apiClient, resolveMediaUrl } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { NotifyFn } from '../helpers';
import { Pagination } from '../../common/Pagination';

interface KelolaKontenViewProps {
  notify: NotifyFn;
}

type TipeKonten = 'TESTIMONI' | 'EDUKASI';

interface KontenRow {
  konten_id: string;
  tipe: TipeKonten | string;
  judul: string;
  isi: string;
  media_url: string;
  urutan: number;
  terbit: boolean;
  updated_at?: string;
}

const TIPE_OPTIONS: Array<{ value: TipeKonten; label: string }> = [
  { value: 'TESTIMONI', label: 'Testimoni Pasien' },
  { value: 'EDUKASI', label: 'Artikel Edukasi' }
];

const emptyForm = {
  tipe: 'EDUKASI' as TipeKonten,
  judul: '',
  isi: '',
  media_url: '',
  urutan: 1,
  terbit: true
};

const validateJudulKonten = (tipe: TipeKonten, raw: string): string => {
  const trimmed = raw.trim();
  if (tipe === 'TESTIMONI') {
    if (!trimmed) {
      return 'Nama pemberi testimoni wajib diisi.';
    }
    if (trimmed.length < 2 || trimmed.length > 100) {
      return 'Nama pemberi testimoni harus terdiri dari 2 hingga 100 karakter.';
    }
    if (!/[A-Za-zÀ-ÿ]/.test(trimmed) || !/^[A-Za-zÀ-ÿ.'\-\s]+$/.test(trimmed)) {
      return 'Nama pemberi testimoni tidak valid. Gunakan huruf saja (tanpa angka atau simbol khusus).';
    }
    return '';
  }
  if (!trimmed) {
    return 'Judul konten wajib diisi.';
  }
  if (trimmed.length > 150) {
    return 'Judul konten maksimal 150 karakter.';
  }
  return '';
};

export const KelolaKontenView: React.FC<KelolaKontenViewProps> = ({ notify }) => {
  const [rows, setRows] = useState<KontenRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [filterTipe, setFilterTipe] = useState<string>('SEMUA');
  const [kontenPage, setKontenPage] = useState<number>(1);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<KontenRow | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [judulError, setJudulError] = useState<string>('');
  const [isiError, setIsiError] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.post('/konten/list', { limit: 200 });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      setError(pesanErrorApi(err, 'Gagal memuat daftar konten halaman publik.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, urutan: rows.length + 1 });
    setJudulError('');
    setIsiError('');
    setModalOpen(true);
  };

  const openEdit = (row: KontenRow) => {
    setEditing(row);
    setForm({
      tipe: (TIPE_OPTIONS.some((t) => t.value === row.tipe) ? row.tipe : 'EDUKASI') as TipeKonten,
      judul: row.judul || '',
      isi: row.isi || '',
      media_url: row.media_url || '',
      urutan: Number(row.urutan ?? 0),
      terbit: Boolean(row.terbit)
    });
    setJudulError('');
    setIsiError('');
    setModalOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Ukuran gambar maksimal 2 MB.', 'error');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/konten/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data?.data?.media_url;
      if (url) {
        setForm((prev) => ({ ...prev, media_url: String(url) }));
        notify('Gambar berhasil diunggah dan divalidasi.', 'success');
      }
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal mengunggah gambar. Pastikan format JPG/PNG/WEBP <= 2 MB.'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const jErr = validateJudulKonten(form.tipe, form.judul);
    const iErr = !form.isi.trim() ? 'Isi konten wajib diisi.' : '';
    setJudulError(jErr);
    setIsiError(iErr);
    if (jErr || iErr) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        tipe: form.tipe,
        judul: form.judul.trim(),
        isi: form.isi.trim(),
        media_url: form.media_url.trim(),
        urutan: Number(form.urutan) || 0,
        terbit: form.terbit
      };
      if (editing) {
        await apiClient.patch(`/konten/${editing.konten_id}`, payload);
        notify('Konten publik berhasil diperbarui.', 'success');
      } else {
        await apiClient.post('/konten', payload);
        notify('Konten publik baru berhasil disimpan.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      const msg = pesanErrorApi(err, 'Gagal menyimpan konten publik.');
      if (form.tipe === 'TESTIMONI' && /nama|judul|testimoni/i.test(msg)) {
        setJudulError(msg);
      } else {
        notify(msg, 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTerbit = async (row: KontenRow) => {
    try {
      await apiClient.patch(`/konten/${row.konten_id}`, { terbit: !row.terbit });
      notify(row.terbit ? 'Konten dipindahkan ke Draf.' : 'Konten berhasil diterbitkan ke halaman publik.', 'success');
      await loadData();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal mengubah status terbit konten.'), 'error');
    }
  };

  const handleChangeUrutan = async (row: KontenRow, delta: number) => {
    const nextUrutan = Math.max(0, Number(row.urutan || 0) + delta);
    try {
      await apiClient.patch(`/konten/${row.konten_id}`, { urutan: nextUrutan });
      await loadData();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal mengubah urutan konten.'), 'error');
    }
  };

  const handleDelete = async (row: KontenRow) => {
    try {
      await apiClient.delete(`/konten/${row.konten_id}`);
      notify(`Konten "${row.judul}" berhasil dihapus dari halaman publik.`, 'success');
      await loadData();
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal menghapus konten.'), 'error');
    }
  };

  const filtered = rows.filter((r) => filterTipe === 'SEMUA' || r.tipe === filterTipe);

  return (
    <div className="dash-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Kelola Konten Halaman Publik
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0.2rem 0 0' }}>
            Atur Artikel Edukasi dan Testimoni Pasien. Perubahan langsung tampil di web publik tanpa deploy ulang.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="dash-select"
            style={{ width: '170px' }}
            value={filterTipe}
            onChange={(e) => {
              setFilterTipe(e.target.value);
              setKontenPage(1);
            }}
          >
            <option value="SEMUA">Semua Tipe</option>
            {TIPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Tambah Konten
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>Memuat daftar konten...</div>
      ) : error ? (
        <div style={{ padding: '1.25rem', margin: '1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '0.75rem', color: '#b91c1c' }}>
          {error}
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Urutan</th>
                <th>Tipe</th>
                <th>Judul / Inisial</th>
                <th>Ringkasan Isi</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    Belum ada konten untuk kategori ini.
                  </td>
                </tr>
              ) : (
                filtered.slice((kontenPage - 1) * 10, kontenPage * 10).map((row) => (
                  <tr key={row.konten_id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.15rem 0.45rem', fontSize: '0.72rem' }}
                          onClick={() => handleChangeUrutan(row, -1)}
                          title="Naikkan urutan"
                        >
                          &uarr;
                        </button>
                        <strong>{row.urutan}</strong>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.15rem 0.45rem', fontSize: '0.72rem' }}
                          onClick={() => handleChangeUrutan(row, 1)}
                          title="Turunkan urutan"
                        >
                          &darr;
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="dash-badge dash-badge-neutral">{row.tipe}</span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#0f172a' }}>{row.judul}</td>
                    <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#475569' }}>
                      {row.isi}
                    </td>
                    <td>
                      <span className={`dash-badge ${row.terbit ? 'dash-badge-success' : 'dash-badge-warning'}`}>
                        {row.terbit ? 'Terbit' : 'Draf'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                          onClick={() => handleToggleTerbit(row)}
                        >
                          {row.terbit ? 'Jadikan Draf' : 'Terbitkan'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                          onClick={() => openEdit(row)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem', color: '#dc2626', borderColor: '#fecaca' }}
                          onClick={() => handleDelete(row)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <Pagination
            currentPage={kontenPage}
            totalPages={Math.max(1, Math.ceil(filtered.length / 10))}
            onPageChange={setKontenPage}
          />
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div className="dash-card" style={{ maxWidth: '580px', width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>
                {editing ? 'Edit Konten Publik' : 'Tambah Konten Publik Baru'}
              </h3>
            </div>
            <form noValidate onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
              <div className="dash-grid-2">
                <div>
                  <label className="dash-label">Tipe Konten *</label>
                  <select
                    className="dash-select"
                    value={form.tipe}
                    onChange={(e) => {
                      const nextTipe = e.target.value as TipeKonten;
                      setForm({ ...form, tipe: nextTipe });
                      if (judulError) {
                        setJudulError(validateJudulKonten(nextTipe, form.judul));
                      }
                    }}
                  >
                    {TIPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="dash-label">Urutan Tampil</label>
                  <input
                    type="number"
                    min={0}
                    className="dash-input"
                    value={form.urutan}
                    onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="dash-label">
                  {form.tipe === 'TESTIMONI'
                    ? 'Nama Pemberi Testimoni *'
                    : 'Judul Konten * (Maks 150 karakter)'}
                </label>
                <input
                  type="text"
                  maxLength={form.tipe === 'TESTIMONI' ? 100 : 150}
                  aria-invalid={Boolean(judulError)}
                  className="dash-input"
                  style={judulError ? { borderColor: '#dc2626', boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.12)' } : undefined}
                  placeholder={form.tipe === 'TESTIMONI' ? 'cth: Ghazy Hikmatiar' : 'Judul konten'}
                  value={form.judul}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, judul: val });
                    if (judulError || (form.tipe === 'TESTIMONI' && val.length > 0 && !/^[A-Za-zÀ-ÿ.'\-\s]*$/.test(val))) {
                      setJudulError(validateJudulKonten(form.tipe, val));
                    }
                  }}
                  onBlur={() => {
                    if (form.judul.trim()) {
                      setJudulError(validateJudulKonten(form.tipe, form.judul));
                    }
                  }}
                />
                {judulError && (
                  <p
                    role="alert"
                    style={{
                      margin: '0.32rem 0 0',
                      fontSize: '0.76rem',
                      color: '#dc2626',
                      fontWeight: 600,
                      lineHeight: 1.4
                    }}
                  >
                    {judulError}
                  </p>
                )}
              </div>

              <div>
                <label className="dash-label">
                  {form.tipe === 'TESTIMONI' ? 'Isi Testimoni *' : 'Isi Konten *'}
                </label>
                <textarea
                  rows={4}
                  aria-invalid={Boolean(isiError)}
                  className="dash-input"
                  style={isiError ? { borderColor: '#dc2626', boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.12)' } : undefined}
                  placeholder="Tulis isi konten yang akan ditampilkan..."
                  value={form.isi}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, isi: val });
                    if (isiError && val.trim()) setIsiError('');
                  }}
                />
                {isiError && (
                  <p
                    role="alert"
                    style={{
                      margin: '0.32rem 0 0',
                      fontSize: '0.76rem',
                      color: '#dc2626',
                      fontWeight: 600,
                      lineHeight: 1.4
                    }}
                  >
                    {isiError}
                  </p>
                )}
              </div>

              <div>
                {form.tipe === 'EDUKASI' && (
                  <>
                    <label className="dash-label">Gambar (Opsional — JPG / PNG / WEBP Maks 2 MB)</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handleUploadImage}
                      disabled={uploading}
                      className="dash-input"
                    />
                    {uploading && <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0' }}>Mengunggah gambar...</p>}
                    {form.media_url && (
                      <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img
                          src={resolveMediaUrl(form.media_url)}
                          alt="Preview konten"
                          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                          style={{ width: '72px', height: '54px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                          onClick={() => setForm({ ...form, media_url: '' })}
                        >
                          Hapus Gambar
                        </button>
                      </div>
                    )}
                  </>
                )}
                {form.tipe !== 'EDUKASI' && (
                  <p style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic', marginTop: '0.25rem' }}>
                    Upload gambar hanya tersedia untuk tipe Artikel Edukasi.
                  </p>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.terbit}
                  onChange={(e) => setForm({ ...form, terbit: e.target.checked })}
                />
                <span>Terbitkan langsung ke halaman publik (nonaktifkan untuk simpan sebagai Draf)</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={submitting}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting || uploading}>
                  {submitting ? 'Menyimpan...' : 'Simpan Konten'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default KelolaKontenView;
