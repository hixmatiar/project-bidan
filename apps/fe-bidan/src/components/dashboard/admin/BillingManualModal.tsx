import React, { useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { GUID_CLIENT_REGEX, NotifyFn } from '../helpers';

interface BillingManualModalProps {
  open: boolean;
  patientId?: string;
  patientNama?: string;
  masterLayananList: Array<{ layanan_id: string; nama: string; harga: number }>;
  masterObatList: Array<{ obat_id: string; nama_generik: string; harga_jual: number }>;
  patients: any[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  notify: NotifyFn;
}

export const BillingManualModal: React.FC<BillingManualModalProps> = ({
  open,
  patientId = '',
  patientNama = '',
  masterLayananList,
  masterObatList,
  patients,
  onClose,
  onSaved,
  notify
}) => {
  const [billingPatientId, setBillingPatientId] = useState<string>(patientId);
  const [billingPatientNama, setBillingPatientNama] = useState<string>(patientNama);
  const [billingItems, setBillingItems] = useState<Array<{
    id: string;
    tipe: 'LAYANAN' | 'OBAT';
    ref_id: string;
    nama: string;
    qty: number;
    harga_satuan: number;
    subtotal: number;
  }>>([]);
  const [selectedLayananId, setSelectedLayananId] = useState<string>('');
  const [selectedObatId, setSelectedObatId] = useState<string>('');
  const [selectedObatQty, setSelectedObatQty] = useState<number>(1);
  const [biayaAdministrasi, setBiayaAdministrasi] = useState<number>(0);
  const [biayaTambahan, setBiayaTambahan] = useState<number>(0);
  const [diskon, setDiskon] = useState<number>(0);
  const [catatanPenyesuaian, setCatatanPenyesuaian] = useState<string>('');
  const [billingSubmitting, setBillingSubmitting] = useState<boolean>(false);

  const handleAddLayananItem = () => {
    if (!selectedLayananId) return;
    const item = masterLayananList.find((l) => l.layanan_id === selectedLayananId);
    if (!item) return;
    setBillingItems((prev) => [
      ...prev,
      {
        id: `lay-${Date.now()}-${Math.random()}`,
        tipe: 'LAYANAN',
        ref_id: item.layanan_id,
        nama: item.nama,
        qty: 1,
        harga_satuan: item.harga,
        subtotal: item.harga
      }
    ]);
    setSelectedLayananId('');
  };

  const handleAddObatItem = () => {
    if (!selectedObatId) return;
    const item = masterObatList.find((o) => o.obat_id === selectedObatId);
    if (!item) return;
    const qty = Math.max(1, Number(selectedObatQty) || 1);
    setBillingItems((prev) => [
      ...prev,
      {
        id: `obt-${Date.now()}-${Math.random()}`,
        tipe: 'OBAT',
        ref_id: item.obat_id,
        nama: item.nama_generik,
        qty,
        harga_satuan: item.harga_jual,
        subtotal: item.harga_jual * qty
      }
    ]);
    setSelectedObatId('');
    setSelectedObatQty(1);
  };

  const handleSaveBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTargetId = billingPatientId.trim();
    if (!cleanTargetId) {
      notify('Pilih pasien terlebih dahulu.', 'error');
      return;
    }
    if (!GUID_CLIENT_REGEX.test(cleanTargetId)) {
      notify('Format ID pasien tidak valid. Silakan pilih ulang pasien dari daftar.', 'error');
      return;
    }
    if (billingItems.length === 0 && biayaAdministrasi <= 0 && biayaTambahan <= 0 && diskon <= 0) {
      notify('Tambahkan minimal 1 layanan, obat, atau penyesuaian biaya.', 'error');
      return;
    }

    const rincian = billingItems
      .filter((it) => GUID_CLIENT_REGEX.test(String(it.ref_id || '').trim()))
      .map((it) => ({
        layanan_id: it.tipe === 'LAYANAN' ? it.ref_id.trim() : null,
        obat_id: it.tipe === 'OBAT' ? it.ref_id.trim() : null,
        qty: Math.max(1, Number(it.qty) || 1),
        harga_satuan: Number(it.harga_satuan) || 0,
        subtotal: Number(it.subtotal) || 0
      }));

    if (billingItems.length > 0 && rincian.length === 0) {
      notify('Item layanan atau obat yang dipilih memiliki format ID tidak valid.', 'error');
      return;
    }

    setBillingSubmitting(true);
    try {
      const tagRes = await apiClient.post('/tagihan/list', { limit: 100 });
      const tagihanList: any[] = Array.isArray(tagRes.data?.data) ? tagRes.data.data : [];
      const existingUnpaid = tagihanList.find(
        (t) =>
          t.status !== 'LUNAS' &&
          t.pasien_id === cleanTargetId &&
          typeof t.kunjungan_id === 'string' &&
          GUID_CLIENT_REGEX.test(t.kunjungan_id)
      );
      const endpointRefId = existingUnpaid?.kunjungan_id || cleanTargetId;

      await apiClient.post(`/kunjungan/${endpointRefId}/tagihan/detail`, {
        pasien_id: cleanTargetId,
        rincian,
        biaya_administrasi: Math.max(0, Number(biayaAdministrasi) || 0),
        biaya_tambahan: Math.max(0, Number(biayaTambahan) || 0),
        diskon: Math.max(0, Number(diskon) || 0),
        catatan_penyesuaian: catatanPenyesuaian.trim() || null
      });
      await onSaved();
      notify(`Rincian tagihan untuk ${billingPatientNama || 'pasien'} berhasil disimpan.`, 'success');
      onClose();
      setBillingItems([]);
      setBiayaAdministrasi(0);
      setBiayaTambahan(0);
      setDiskon(0);
      setCatatanPenyesuaian('');
    } catch (err) {
      notify(pesanErrorApi(err, 'Gagal menyimpan rincian tagihan.'), 'error');
    } finally {
      setBillingSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="dash-card" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Koreksi / Tambah Tagihan Manual</h3>
          </div>
        </div>

        <form onSubmit={handleSaveBilling}>
          <div style={{ marginBottom: '1rem' }}>
            <label className="dash-label">Pilih Pasien *</label>
            <select
              required
              className="dash-select"
              value={billingPatientId}
              onChange={(e) => {
                const pid = e.target.value;
                setBillingPatientId(pid);
                const pMatch = patients.find((p) => p.pasien_id === pid);
                setBillingPatientNama(pMatch?.nama || 'Pasien');
              }}
            >
              <option value="">-- Pilih Pasien --</option>
              {patients
                .filter((p) => GUID_CLIENT_REGEX.test(String(p.pasien_id || '').trim()))
                .map((p) => (
                  <option key={p.pasien_id} value={p.pasien_id}>
                    {p.nama} (RM: {p.no_rm} | NIK: {p.nik})
                  </option>
                ))}
            </select>
          </div>

          <div style={{ marginBottom: '0.85rem' }}>
            <label className="dash-label">Tambah Layanan Medis</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <select
                className="dash-select"
                style={{ flex: '1 1 200px' }}
                value={selectedLayananId}
                onChange={(e) => setSelectedLayananId(e.target.value)}
              >
                <option value="">-- Pilih Layanan --</option>
                {masterLayananList.map((l) => (
                  <option key={l.layanan_id} value={l.layanan_id}>
                    {l.nama} — Rp {Number(l.harga).toLocaleString('id-ID')}
                  </option>
                ))}
              </select>
              <button type="button" onClick={handleAddLayananItem} disabled={!selectedLayananId} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.5rem 0.9rem' }}>
                Tambah
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label className="dash-label">Tambah Obat / Alkes</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <select
                className="dash-select"
                style={{ flex: '1 1 200px' }}
                value={selectedObatId}
                onChange={(e) => setSelectedObatId(e.target.value)}
              >
                <option value="">-- Pilih Obat --</option>
                {masterObatList.map((o) => (
                  <option key={o.obat_id} value={o.obat_id}>
                    {o.nama_generik} — Rp {Number(o.harga_jual).toLocaleString('id-ID')}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                className="dash-input"
                style={{ width: '80px' }}
                value={selectedObatQty}
                onChange={(e) => setSelectedObatQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
              />
              <button type="button" onClick={handleAddObatItem} disabled={!selectedObatId} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.5rem 0.9rem' }}>
                Tambah
              </button>
            </div>
          </div>

          {billingItems.length > 0 && (
            <div className="dash-table-wrap" style={{ marginBottom: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                    <th style={{ textAlign: 'center' }}>Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {billingItems.map((it) => (
                    <tr key={it.id}>
                      <td style={{ fontWeight: 600 }}>{it.nama}</td>
                      <td>{it.qty}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>Rp {it.subtotal.toLocaleString('id-ID')}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => setBillingItems((prev) => prev.filter((x) => x.id !== it.id))}
                          style={{ color: '#dc2626', fontWeight: 700 }}
                        >
                          &times;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="dash-grid-3" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Biaya Administrasi (Rp)</label>
              <input
                type="number"
                min="0"
                className="dash-input tabular-nums"
                value={biayaAdministrasi || ''}
                placeholder="0"
                onChange={(e) => setBiayaAdministrasi(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div>
              <label className="dash-label">Biaya Tambahan (Rp)</label>
              <input
                type="number"
                min="0"
                className="dash-input tabular-nums"
                value={biayaTambahan || ''}
                placeholder="0"
                onChange={(e) => setBiayaTambahan(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div>
              <label className="dash-label">Diskon (Rp)</label>
              <input
                type="number"
                min="0"
                className="dash-input tabular-nums"
                value={diskon || ''}
                placeholder="0"
                onChange={(e) => setDiskon(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
          </div>

          <div style={{ marginBottom: '0.85rem' }}>
            <label className="dash-label">Catatan Penyesuaian (Opsional)</label>
            <input
              type="text"
              className="dash-input"
              placeholder="Contoh: Biaya administrasi loket atau potongan khusus"
              value={catatanPenyesuaian}
              onChange={(e) => setCatatanPenyesuaian(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem', background: '#f8fafc', borderRadius: '8px', marginBottom: '1rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>Total Penyesuaian</span>
            <span style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
              Rp {Math.max(0, billingItems.reduce((acc, it) => acc + it.subtotal, 0) + biayaAdministrasi + biayaTambahan - diskon).toLocaleString('id-ID')}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" onClick={() => onClose()} className="btn btn-secondary" disabled={billingSubmitting}>
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={billingSubmitting || (billingItems.length === 0 && biayaAdministrasi <= 0 && biayaTambahan <= 0 && diskon <= 0)}
            >
              {billingSubmitting ? 'Menyimpan...' : 'Simpan Tagihan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BillingManualModal;
