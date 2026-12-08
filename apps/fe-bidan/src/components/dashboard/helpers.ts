// Shared types & pure helpers for the dashboard views.
// Extracted verbatim from pages/DashboardPage.tsx so views can share them
// without importing the page (page -> view direction only).

export interface MasterLayananRow {
  layanan_id: string;
  kode: string;
  nama: string;
  kategori: string;
  harga: number;
  jumlah_tindakan: number;
  total_realisasi: number;
}

export const GUID_CLIENT_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export type NotifyFn = (text: string, type?: 'success' | 'error' | 'info') => void;

export const todayIsoWib = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

export const formatWaktuWib = (raw?: string | null): string => {
  if (!raw) return '-';
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === '-') return '-';
  // Normalisasi string SQL tanpa timezone menjadi eksplisit WIB (+07:00)
  let normalized = trimmed;
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const withSec = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
    normalized = `${withSec.replace(/\s+/, 'T')}+07:00`;
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const withSec = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
    normalized = `${withSec}+07:00`;
  }
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return trimmed;
  const parts = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(dt);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '';
  return `${pick('day')}/${pick('month')}/${pick('year')}, ${pick('hour')}:${pick('minute')}:${pick('second')} WIB`;
};

export const formatReadableLabel = (raw?: string | null): string => {
  const cleaned = String(raw || '')
    .replace(/_/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned) return '-';
  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

export const formatKategoriObat = (kategori?: string | null, golongan?: string | null): string => {
  const katUpper = String(kategori || '').replace(/_/g, ' ').trim().toUpperCase();
  const golUpper = String(golongan || '').replace(/_/g, ' ').trim().toUpperCase();
  if (katUpper === 'ALKES' || golUpper === 'ALKES') {
    return 'Alat Kesehatan';
  }
  if (golUpper) {
    if (golUpper === 'BEBAS') return 'Obat Bebas';
    if (golUpper === 'BEBAS TERBATAS') return 'Obat Bebas Terbatas';
    if (golUpper === 'KERAS') return 'Obat Keras';
    if (golUpper === 'SUPLEMEN') return 'Obat Suplemen';
    if (golUpper.startsWith('OBAT ')) return formatReadableLabel(golongan);
    return formatReadableLabel(golongan);
  }
  if (katUpper) {
    return formatReadableLabel(kategori);
  }
  return 'Obat';
};

export interface RmeFormValues {
  tekanan_darah_sistolik: string;
  tekanan_darah_diastolik: string;
  nadi: string;
  suhu: string;
  frekuensi_napas: string;
  spo2: string;
  tinggi_fundus: string;
  djj: string;
  berat_badan: string;
  usia_kehamilan: string;
  presentasi: string;
  keluhan: string;
  pemeriksaan_fisik: string;
  diagnosa: string;
  kode_icd10: string;
  tindakan_resep: string;
  protokol_tambahan: string;
  catatan_edukasi: string;
  tgl_kontrol_ulang: string;
}

export interface RmeSavedRow {
  id: string;
  pemeriksaan_id?: string;
  kunjungan_id?: string;
  pasien_id?: string;
  sudah_dikoreksi?: boolean;
  status_kelengkapan?: 'LENGKAP' | 'BELUM_LENGKAP' | string;
  dokter_nama?: string;
  waktu: string;
  pasien_nama: string;
  nik: string;
  no_rm: string;
  diagnosa: string;
  tindakan: string;
  tekanan_darah: string;
  djj: string;
}

export interface RmeHandoff {
  patient: any;
  koreksiDariId?: string | null;
  koreksiLabel?: string | null;
  prefill?: Partial<RmeFormValues>;
}

export const mapReservasiRows = (rows: any[]) =>
  rows.map((r: any) => {
    const jMulai = r.jam_mulai ? String(r.jam_mulai).slice(0, 5) : '08:00';
    const jSelesai = r.jam_selesai ? String(r.jam_selesai).slice(0, 5) : '12:00';
    const rawStatus = String(r.status || 'MENUNGGU').trim().toUpperCase();
    return {
      reservasi_id: String(r.reservasi_id || '').trim(),
      pasien_id: String(r.pasien_id || '').trim(),
      jadwal_id: String(r.jadwal_id || '').trim(),
      layanan_id: String(r.layanan_id || '').trim(),
      no_rm: String(r.no_rm || '').trim(),
      nik: String(r.nik_pasien || r.nik || '').trim(),
      jenis_kelamin: String(r.jenis_kelamin || '').trim().toUpperCase().startsWith('L') ? 'L' : 'P',
      tgl_lahir: r.tgl_lahir ? String(r.tgl_lahir).split('T')[0] : '',
      no_telepon: String(r.no_telepon || '').trim(),
      alamat: String(r.alamat || '').trim(),
      tanggal: r.tanggal ? String(r.tanggal).split('T')[0] : '',
      no: r.nomor_antrean ? `A${String(r.nomor_antrean).padStart(3, '0')}` : '-',
      nama: String(r.nama_pasien || 'Pasien').trim(),
      layanan: String(r.nama_layanan || 'Pemeriksaan Kebidanan').replace(/Dokter\s+Umum/gi, 'Pemeriksaan Umum'),
      sesi: `${jMulai} - ${jSelesai} WIB`,
      jam: r.estimasi_jam ? `${String(r.estimasi_jam).slice(0, 5)} WIB` : `${jMulai} - ${jSelesai} WIB`,
      alasan_batal: r.alasan_batal ? String(r.alasan_batal) : '',
      status: rawStatus
    };
  });

export const mapPasienRow = (p: any) => ({
  ...p,
  pasien_id: String(p.pasien_id || '').trim(),
  no_rm: String(p.no_rm || '').trim(),
  nik: String(p.nik || '').trim(),
  nama: String(p.nama || '').trim(),
  jenis_kelamin: String(p.jenis_kelamin || '').trim().toUpperCase().startsWith('L') ? 'L' : 'P'
});

export const mapRmeRow = (
  item: any,
  fallback?: {
    pasien_nama?: string;
    nik?: string;
    no_rm?: string;
    diagnosa?: string;
    plan?: string;
    sistolik?: string;
    diastolik?: string;
    djj?: string;
    waktu?: string;
  }
) => {
  const rawId = item.pemeriksaan_id || item.id;
  const isUuid = typeof rawId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId.trim());
  return {
    id: String(item.no_dokumen || item.id || `RME-${item.pemeriksaan_id || '001'}`),
    pemeriksaan_id: isUuid ? String(rawId).trim() : undefined,
    kunjungan_id: item.kunjungan_id ? String(item.kunjungan_id) : undefined,
    pasien_id: item.pasien_id ? String(item.pasien_id) : undefined,
    sudah_dikoreksi: Boolean(item.sudah_dikoreksi),
    status_kelengkapan: item.status_kelengkapan ? String(item.status_kelengkapan) : undefined,
    dokter_nama: item.dokter_nama ? String(item.dokter_nama) : undefined,
    waktu: item.waktu ? formatWaktuWib(String(item.waktu)) : fallback?.waktu || '-',
    pasien_nama: String(item.pasien_nama || fallback?.pasien_nama || 'Pasien'),
    nik: String(item.nik || fallback?.nik || '-'),
    no_rm: String(item.no_rm || fallback?.no_rm || '-'),
    diagnosa: String(item.diagnosa || item.asesmen || fallback?.diagnosa || '-'),
    tindakan: String(item.tindakan || item.rencana || fallback?.plan || '-'),
    tekanan_darah: String(
      item.tekanan_darah || (fallback ? `${fallback.sistolik}/${fallback.diastolik} mmHg` : '-')
    ),
    djj: item.djj ? String(item.djj) : fallback?.djj ? `${fallback.djj} dpm` : '-'
  };
};

// ponytail: menipisInclusive keeps the two pre-existing stock thresholds
// (< on the inventory page, <= on the RME prescription panel) instead of
// silently unifying them. Unify only after confirming the intended rule.
export const mapInventarisRow = (o: any) => {
  const stokVal = Number(o.stok_saat_ini !== undefined ? o.stok_saat_ini : o.stok_total || 0);
  const minVal = Number(o.stok_minimum || 10);
  const namaDagang = String(o.nama_dagang || '').trim();
  const namaGenerik = String(o.nama_generik || 'Obat').trim();
  const namaLabel =
    namaDagang && namaDagang.toLowerCase() !== namaGenerik.toLowerCase()
      ? `${namaDagang} (${namaGenerik})`
      : namaGenerik;
  const status = stokVal <= 0 ? 'HABIS' : stokVal < minVal ? 'MENIPIS' : 'TERSEDIA';
  return {
    obat_id: String(o.obat_id || '').trim(),
    kode: String(o.kode || o.obat_id || '').trim(),
    nama: namaLabel,
    kategori: String(o.kategori || 'OBAT'),
    golongan: String(o.golongan || '-'),
    kekuatan: String(o.kekuatan || '-'),
    stok: stokVal,
    min: minVal,
    satuan: String(o.satuan || 'Pcs'),
    harga_jual: Number(o.harga_jual || 0),
    status
  };
};

export const resolvePatientRecord = (raw: any, registeredPatients: any[], queueList: any[]) => {
  if (!raw) return null;
  const rawId = String(raw.pasien_id || '').trim();
  const rawNik = String(raw.nik && raw.nik !== '-' ? raw.nik : '').trim();
  const rawRm = String(raw.no_rm && raw.no_rm !== '-' ? raw.no_rm : '').trim();

  const regMatch = registeredPatients.find(
    (p) =>
      (rawId && p.pasien_id === rawId) ||
      (rawNik && p.nik === rawNik) ||
      (rawRm && p.no_rm === rawRm)
  );
  const qMatch = queueList.find(
    (q) =>
      (rawId && q.pasien_id === rawId) ||
      (regMatch?.pasien_id && q.pasien_id === regMatch.pasien_id) ||
      (rawNik && q.nik === rawNik)
  );

  const pasienId = rawId || regMatch?.pasien_id || qMatch?.pasien_id || '';
  const nik = rawNik || regMatch?.nik || qMatch?.nik || '';
  const noRm = rawRm || regMatch?.no_rm || qMatch?.no_rm || '';
  const nama = String(raw.nama || regMatch?.nama || qMatch?.nama || '').trim();
  const jkRaw = String(raw.jenis_kelamin || regMatch?.jenis_kelamin || qMatch?.jenis_kelamin || 'P')
    .trim()
    .toUpperCase();
  const jenis_kelamin = jkRaw.startsWith('L') ? 'L' : 'P';

  return {
    pasien_id: pasienId,
    no_rm: noRm,
    nik,
    nama,
    jenis_kelamin,
    tgl_lahir: raw.tgl_lahir || regMatch?.tgl_lahir || qMatch?.tgl_lahir || '',
    no_telepon: raw.no_telepon || regMatch?.no_telepon || qMatch?.no_telepon || '',
    alamat: raw.alamat || regMatch?.alamat || qMatch?.alamat || '',
    layanan_id: raw.layanan_id || qMatch?.layanan_id || '',
    reservasi_id: raw.reservasi_id || qMatch?.reservasi_id || '',
    kunjungan_id: raw.kunjungan_id || qMatch?.kunjungan_id || '',
    no_antrean: raw.no || qMatch?.no || ''
  };
};

export const formatAktivitasManusia = (
  aksi: string,
  tabel: string,
  _user_ref?: string,
  keterangan?: string
): string => {
  const t = (tabel || '').toLowerCase();
  const a = (aksi || '').toUpperCase();
  if (t.includes('pasien')) {
    if (a.includes('INSERT') || a.includes('CREATE')) return 'Mendaftarkan pasien baru';
    if (a.includes('UPDATE')) return 'Memperbarui data identitas pasien';
    if (a.includes('DELETE')) return 'Menghapus data pasien';
  }
  if (t.includes('reservasi') || t.includes('antrean')) {
    if (a.includes('INSERT') || a.includes('CREATE')) return 'Membuat reservasi antrean kunjungan';
    if (a.includes('UPDATE')) return 'Memperbarui status antrean pasien';
    if (a.includes('BATAL')) return 'Membatalkan antrean pasien';
  }
  if (t.includes('jadwal') || t.includes('sesi')) {
    if (a.includes('INSERT')) return 'Menambahkan jadwal sesi praktik';
    if (a.includes('DELETE')) return 'Menghapus jadwal sesi praktik';
    if (a.includes('UPDATE')) return 'Memperbarui jam, kuota, atau status sesi';
  }
  if (t.includes('pembayaran') || t.includes('tagihan')) {
    if (a.includes('INSERT') || a.includes('BAYAR')) return 'Mencatat pembayaran kasir';
    if (a.includes('UPDATE')) return 'Memperbarui status tagihan pasien';
  }
  if (t.includes('rekam_medis') || t.includes('rme') || t.includes('cppt') || t.includes('pemeriksaan')) {
    return 'Menyimpan catatan pemeriksaan RME';
  }
  if (t.includes('obat') || t.includes('alkes') || t.includes('stok') || t.includes('mutasi')) {
    if (a.includes('HARGA')) return 'Menyesuaikan tarif obat atau layanan';
    return 'Mencatat perubahan stok inventaris';
  }
  if (t.includes('notifikasi') || t.includes('email')) {
    return 'Mengirimkan email notifikasi pasien';
  }
  if (a.includes('LOGIN') || a.includes('AUTH')) {
    return 'Masuk ke dalam sistem portal';
  }
  if (keterangan && keterangan !== '-' && keterangan.length > 5) {
    return keterangan;
  }
  return `Aktivitas ${a} pada ${tabel.replace(/[dbo.[\]_]/g, ' ').trim()}`;
};

export const formatSesiTanggal = (value?: string) => {
  if (!value) return '-';
  const raw = String(value).split('T')[0] || '';
  const [tahun, bulan, hari] = raw.split('-').map(Number);
  if (!tahun || !bulan || !hari) return raw || '-';
  return new Date(tahun, bulan - 1, hari).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

export const formatSesiJam = (value?: string, fallback = '00:00') =>
  value ? String(value).slice(0, 5) : fallback;
