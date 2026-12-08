import React, { useState } from 'react';
import { apiClient } from '../../../api/client';
import { pesanErrorApi } from '../../../api/errors';
import { normalizeEmail, sanitizePhoneInput, validateEmail, validatePhone } from '../../../utils/validators';
import { NotifyFn } from '../helpers';

interface TambahPasienModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  notify: NotifyFn;
}

const emptyForm = {
  nik: '',
  nama: '',
  jenis_kelamin: 'P' as 'L' | 'P',
  tgl_lahir: '',
  tempat_lahir: '',
  no_telepon: '',
  alamat: '',
  email: ''
};

export const TambahPasienModal: React.FC<TambahPasienModalProps> = ({ open, onClose, onSaved, notify }) => {
  const [newPasienForm, setNewPasienForm] = useState({ ...emptyForm });
  const [newPasienSubmitting, setNewPasienSubmitting] = useState<boolean>(false);
  const [phoneError, setPhoneError] = useState<string>('');
  const [emailError, setEmailError] = useState<string>('');

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="dash-card" style={{ maxWidth: '580px', width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Tambah Pasien Baru</h3>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (newPasienForm.nik.trim().length !== 16) {
              notify('NIK wajib berjumlah 16 digit angka.', 'error');
              return;
            }
            const pErr = validatePhone(newPasienForm.no_telepon, true);
            const eErr = newPasienForm.email.trim() ? validateEmail(newPasienForm.email, false) : null;
            setPhoneError(pErr || '');
            setEmailError(eErr || '');
            if (pErr) {
              notify(pErr, 'error');
              return;
            }
            if (eErr) {
              notify(eErr, 'error');
              return;
            }
            setNewPasienSubmitting(true);
            try {
              await apiClient.post('/pasien/walk-in', {
                nik: newPasienForm.nik.trim(),
                nama: newPasienForm.nama.trim(),
                jenis_kelamin: newPasienForm.jenis_kelamin,
                tgl_lahir: newPasienForm.tgl_lahir,
                tempat_lahir: newPasienForm.tempat_lahir.trim() || '-',
                alamat: newPasienForm.alamat.trim(),
                no_telepon: newPasienForm.no_telepon.trim(),
                gol_darah: 'O',
                status_pernikahan: 'MENIKAH',
                pekerjaan: 'Lainnya',
                email: newPasienForm.email.trim() ? normalizeEmail(newPasienForm.email) : undefined,
                tanpa_kunjungan: true
              });

              onSaved();

              notify(`Data pasien "${newPasienForm.nama.trim()}" (${newPasienForm.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}) berhasil disimpan.`, 'success');
              onClose();
              setNewPasienForm({ ...emptyForm });
            } catch (err) {
              notify(pesanErrorApi(err, 'Gagal menyimpan data pasien baru.'), 'error');
            } finally {
              setNewPasienSubmitting(false);
            }
          }}
        >
          <div className="dash-grid-2" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">NIK (16 Digit) *</label>
              <input
                type="text"
                required
                maxLength={16}
                className="dash-input"
                placeholder="16 digit NIK KTP"
                value={newPasienForm.nik}
                onChange={(e) => setNewPasienForm({ ...newPasienForm, nik: e.target.value.replace(/\D/g, '') })}
              />
            </div>
            <div>
              <label className="dash-label">Nama Lengkap Pasien *</label>
              <input
                type="text"
                required
                className="dash-input"
                placeholder="Nama sesuai KTP"
                value={newPasienForm.nama}
                onChange={(e) => setNewPasienForm({ ...newPasienForm, nama: e.target.value })}
              />
            </div>
          </div>

          <div className="dash-grid-3" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Jenis Kelamin *</label>
              <select
                required
                className="dash-select"
                value={newPasienForm.jenis_kelamin}
                onChange={(e) => setNewPasienForm({ ...newPasienForm, jenis_kelamin: e.target.value as 'L' | 'P' })}
              >
                <option value="P">Perempuan (P)</option>
                <option value="L">Laki-laki (L)</option>
              </select>
            </div>
            <div>
              <label className="dash-label">Tanggal Lahir *</label>
              <input
                type="date"
                required
                className="dash-input"
                value={newPasienForm.tgl_lahir}
                onChange={(e) => setNewPasienForm({ ...newPasienForm, tgl_lahir: e.target.value })}
              />
            </div>
            <div>
              <label className="dash-label">Tempat Lahir</label>
              <input
                type="text"
                className="dash-input"
                placeholder="Kota Jambi"
                value={newPasienForm.tempat_lahir}
                onChange={(e) => setNewPasienForm({ ...newPasienForm, tempat_lahir: e.target.value })}
              />
            </div>
          </div>

          <div className="dash-grid-2" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="dash-label">Nomor Telepon / WhatsApp *</label>
              <input
                type="tel"
                required
                maxLength={13}
                className="dash-input"
                placeholder="08xxxxxxxxxx (10-13 digit)"
                value={newPasienForm.no_telepon}
                onChange={(e) => {
                  const sanitized = sanitizePhoneInput(e.target.value);
                  setNewPasienForm({ ...newPasienForm, no_telepon: sanitized });
                  setPhoneError(sanitized ? validatePhone(sanitized, true) || '' : '');
                }}
              />
              {phoneError && (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.73rem', color: '#dc2626', fontWeight: 600 }}>{phoneError}</p>
              )}
            </div>
            <div>
              <label className="dash-label">Email (Opsional)</label>
              <input
                type="email"
                className="dash-input"
                placeholder="pasien@email.com / mahasiswa@kampus.ac.id"
                value={newPasienForm.email}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewPasienForm({ ...newPasienForm, email: val });
                  setEmailError(val.trim() ? validateEmail(val, false) || '' : '');
                }}
              />
              {emailError && (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.73rem', color: '#dc2626', fontWeight: 600 }}>{emailError}</p>
              )}
            </div>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label className="dash-label">Alamat Domisili *</label>
            <input
              type="text"
              required
              className="dash-input"
              placeholder="Alamat lengkap pasien"
              value={newPasienForm.alamat}
              onChange={(e) => setNewPasienForm({ ...newPasienForm, alamat: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" disabled={newPasienSubmitting}>
              Batal
            </button>
            <button type="submit" disabled={newPasienSubmitting} className="btn btn-primary">
              {newPasienSubmitting ? 'Menyimpan...' : 'Simpan Data Pasien'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TambahPasienModal;
