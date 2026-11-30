import React from 'react';

interface RmeResepPanelProps {
  rmeForm: any;
  setRmeForm: React.Dispatch<React.SetStateAction<any>>;
  rmeObatItems: Array<{ obat_id: string; nama: string; qty: number; harga_satuan: number }>;
  setRmeObatItems: React.Dispatch<React.SetStateAction<any[]>>;
  masterObatList: Array<{ obat_id: string; nama_generik: string; harga_jual: number; satuan?: string }>;
  rmePickObatId: string;
  setRmePickObatId: (v: string) => void;
  rmePickObatQty: number;
  setRmePickObatQty: (v: number) => void;
  handleAddRmeObat: () => void;
}

export const RmeResepPanel: React.FC<RmeResepPanelProps> = ({
  rmeForm,
  setRmeForm,
  rmeObatItems,
  setRmeObatItems,
  masterObatList,
  rmePickObatId,
  setRmePickObatId,
  rmePickObatQty,
  setRmePickObatQty,
  handleAddRmeObat
}) => (
  <>
              {/* 4. Section: Resep Obat, Protokol & Rencana Kontrol */}
              <div className="rme-section-box" style={{ background: '#f8fafc' }}>
                <div className="rme-section-header" style={{ borderBottomColor: '#e2e8f0' }}>
                  <div style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0f172a' }}>
                    3. Resep Obat, Protokol Kebidanan &amp; Jadwal Kontrol
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  <select
                    className="dash-select"
                    style={{ flex: '1 1 220px', padding: '0.44rem 0.65rem', fontSize: '0.8rem' }}
                    value={rmePickObatId}
                    onChange={(e) => setRmePickObatId(e.target.value)}
                  >
                    <option value="">-- Pilih Obat / Vitamin / Alkes (Opsional) --</option>
                    {masterObatList.map((o) => (
                      <option key={o.obat_id} value={o.obat_id}>
                        {o.nama_generik}{o.harga_jual > 0 ? ` — Rp ${o.harga_jual.toLocaleString('id-ID')}` : ''}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    className="dash-input tabular-nums"
                    style={{ width: '76px', padding: '0.44rem 0.55rem', fontSize: '0.8rem' }}
                    placeholder="Qty"
                    value={rmePickObatQty}
                    onChange={(e) => setRmePickObatQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  />
                  <button
                    type="button"
                    disabled={!rmePickObatId}
                    onClick={handleAddRmeObat}
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem', borderRadius: '7px' }}
                  >
                    Tambah Obat
                  </button>
                </div>

                {rmeObatItems.length > 0 && (
                  <div style={{ marginTop: '0.65rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {rmeObatItems.map((item) => (
                      <span
                        key={item.obat_id}
                        className="tabular-nums"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.28rem 0.65rem',
                          borderRadius: '7px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          color: '#0f172a'
                        }}
                      >
                        <span>
                          {item.nama} ({item.qty}x &bull; Rp {(item.harga_satuan * item.qty).toLocaleString('id-ID')})
                        </span>
                        <button
                          type="button"
                          onClick={() => setRmeObatItems((prev) => prev.filter((x) => x.obat_id !== item.obat_id))}
                          style={{ color: '#dc2626', fontWeight: 800, fontSize: '0.92rem', lineHeight: 1 }}
                          aria-label="Hapus obat"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="dash-grid-3" style={{ gap: '0.75rem', marginTop: '0.8rem', paddingTop: '0.8rem', borderTop: '1px solid #e2e8f0' }}>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Protokol Tambahan</label>
                    <select
                      className="dash-select"
                      style={{ padding: '0.42rem 0.6rem', fontSize: '0.78rem' }}
                      value={rmeForm.protokol_tambahan}
                      onChange={(e) => setRmeForm({ ...rmeForm, protokol_tambahan: e.target.value })}
                    >
                      <option value="">Tidak Ada</option>
                      <option value="Edukasi Tanda Bahaya Kehamilan">Edukasi Tanda Bahaya</option>
                      <option value="Inisiasi Menyusu Dini (IMD)">Inisiasi Menyusu Dini (IMD)</option>
                      <option value="Injeksi Vitamin K1 (1 mg IM)">Injeksi Vitamin K1</option>
                      <option value="Salep Mata Antibiotik Gentamisin">Salep Mata Gentamisin</option>
                      <option value="Paket Asuhan BBL Lengkap (IMD, Vit K1, Salep Mata)">Paket BBL Lengkap</option>
                    </select>
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Catatan Edukasi</label>
                    <input
                      type="text"
                      className="dash-input"
                      style={{ padding: '0.42rem 0.6rem', fontSize: '0.78rem' }}
                      placeholder="Nutrisi, tanda bahaya, istirahat..."
                      value={rmeForm.catatan_edukasi}
                      onChange={(e) => setRmeForm({ ...rmeForm, catatan_edukasi: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="dash-label" style={{ fontSize: '0.72rem' }}>Rencana Kontrol Ulang</label>
                    <input
                      type="date"
                      className="dash-input tabular-nums"
                      style={{ padding: '0.42rem 0.6rem', fontSize: '0.78rem' }}
                      value={rmeForm.tgl_kontrol_ulang}
                      onChange={(e) => setRmeForm({ ...rmeForm, tgl_kontrol_ulang: e.target.value })}
                    />
                  </div>
                </div>
              </div>
  </>
);

export default RmeResepPanel;
