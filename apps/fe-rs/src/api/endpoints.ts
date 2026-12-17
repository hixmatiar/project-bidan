import { apiClient } from './client';
import type {
  AmbulansItem,
  ApiSuccess,
  AuthMeResponse,
  DirektoriRumahSakitResponse,
  JadwalPublikItem,
  KontenPublikItem,
  LayananPublikItem,
  LoginResponse,
  Ruangan,
  UnitPelayananItem
} from './types';

export interface PesanResponse {
  message: string;
}

export const authApi = {
  login: (username: string, password: string) =>
    apiClient.post<ApiSuccess<LoginResponse>>('/auth/login', { username, password }),
  registerPasien: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/auth/register-pasien', payload),
  me: () => apiClient.post<ApiSuccess<AuthMeResponse>>('/auth/me', {}),
  logout: () => apiClient.post<ApiSuccess<PesanResponse>>('/auth/logout', {}),
  refresh: () => apiClient.post<ApiSuccess<{ token: string }>>('/auth/refresh', {}),
  requestReset: (email: string) =>
    apiClient.post<ApiSuccess<PesanResponse>>('/auth/reset/request', { email }),
  verifyReset: (email: string, otp: string, passwordBaru: string) =>
    apiClient.post<ApiSuccess<PesanResponse>>('/auth/reset/verify', {
      email,
      otp,
      password_baru: passwordBaru
    })
};

export const publicRsApi = {
  direktori: () => apiClient.post<ApiSuccess<DirektoriRumahSakitResponse>>('/public/rs/direktori', {}),
  listJadwal: (unitId?: string) =>
    apiClient.post<ApiSuccess<JadwalPublikItem[]>>('/public/jadwal/list', {
      limit: 120,
      ...(unitId ? { unit_id: unitId } : {})
    }),
  listLayanan: (unitId?: string) =>
    apiClient.post<ApiSuccess<LayananPublikItem[]>>('/public/layanan/list', {
      limit: 150,
      ...(unitId ? { unit_id: unitId } : {})
    }),
  listKonten: (tipe?: string) =>
    apiClient.post<ApiSuccess<KontenPublikItem[]>>('/public/konten/list', {
      limit: 30,
      ...(tipe ? { tipe } : {})
    }),
  listAntrean: (tanggal?: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/public/antrean/list', {
      ...(tanggal ? { tanggal } : {})
    }),
  cekPasien: (payload: { nik?: string; no_rm?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/public/pasien/cek', payload),
  buatReservasi: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/public/reservasi', payload)
};

export const simrsApi = {
  dashboardInternal: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/dashboard/internal/list', {}),

  // Pasien & Portal Pasien
  portalPasien: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/pasien/portal/ringkasan', {}),
  listPasienIdentitas: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/pasien/identitas/list', params),
  listPasienKlinis: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/pasien/list', params),
  walkInPasien: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/pasien/walk-in', payload),
  updatePasien: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/pasien/${id}`, payload),
  rmeDetailPasien: (id: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/pasien/${id}/rme/detail`, {}),
  tambahAlergi: (pasienId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/pasien/${pasienId}/alergi`, payload),

  // Reservasi & Jadwal Poliklinik
  listReservasi: (params: { page?: number; limit?: number; status?: string; tanggal?: string; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/reservasi/list', params),
  ubahStatusReservasi: (id: string, status: string) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/reservasi/${id}/status`, { status }),
  batalkanReservasi: (id: string) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/reservasi/${id}/batal`, {}),
  listJadwalInternal: (params: { page?: number; limit?: number }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/jadwal-praktik/list', params),
  buatJadwal: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/jadwal-praktik', payload),
  ubahJadwal: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/jadwal-praktik/${id}`, payload),

  // Kunjungan, IGD, Rawat Inap, Kamar Operasi & Ambulans
  listKunjungan: (params: {
    page?: number;
    limit?: number;
    q?: string;
    jenis_kunjungan?: 'RAWAT_JALAN' | 'IGD' | 'RAWAT_INAP';
    status?: string;
    unit_id?: string;
  }) => apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/kunjungan/list', params),
  admisiKunjunganRs: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/kunjungan/admisi-rs', payload),
  batalkanKunjungan: (id: string, alasan?: string) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${id}/batal`, alasan ? { alasan } : {}),
  listIgdAntrean: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/igd/antrean/list', {}),
  simpanTriase: (kunjunganId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/triase`, payload),
  listTempatTidur: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/rawat-inap/tempat-tidur/list', { limit: 200 }),
  ubahStatusTempatTidur: (bedId: string, status: 'KOSONG' | 'PEMBERSIHAN' | 'PERBAIKAN') =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/rawat-inap/tempat-tidur/${bedId}/status`, { status }),
  admisiRawatInap: (kunjunganId: string, payload: { bed_id: string; catatan?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/rawat-inap`, payload),
  pindahKamar: (rawatInapId: string, payload: { bed_id: string; alasan_pindah?: string }) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/rawat-inap/${rawatInapId}/pindah`, payload),
  catatVisite: (kunjunganId: string, catatan: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/visite`, { catatan }),
  pulangkanRawatInap: (
    rawatInapId: string,
    payload: { cara_keluar: 'SEMBUH' | 'DIRUJUK' | 'APS' | 'MENINGGAL'; catatan_pulang?: string }
  ) => apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/rawat-inap/${rawatInapId}/pulang`, payload),
  listOperasi: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/operasi/list', { limit: 100 }),
  jadwalkanOperasi: (kunjunganId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/operasi`, payload),
  ubahStatusOperasi: (operasiId: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/operasi/${operasiId}`, payload),
  listAmbulans: () =>
    apiClient.post<ApiSuccess<AmbulansItem[]>>('/ambulans/list', {}),
  tambahAmbulans: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/ambulans', payload),
  listPerjalananAmbulans: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/ambulans/perjalanan/list', { limit: 100 }),
  catatPerjalananAmbulans: (ambulansId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/ambulans/${ambulansId}/perjalanan`, payload),

  // Klinis RME & Penunjang Lab / Radiologi
  listRme: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/klinis/rme/list', params),
  simpanRme: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/klinis/rme/simpan', payload),
  listOrderPenunjang: (params: {
    page?: number;
    limit?: number;
    jenis?: 'LAB' | 'RADIOLOGI';
    status?: string;
    q?: string;
  }) => apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/order-penunjang/list', params),
  buatOrderPenunjang: (kunjunganId: string, payload: { jenis: 'LAB' | 'RADIOLOGI'; layanan_ids: string[] }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/order-penunjang`, payload),
  simpanHasilLab: (orderId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/order/${orderId}/hasil-lab`, payload),
  simpanHasilRadiologi: (orderId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/order/${orderId}/hasil-radiologi`, payload),

  // Farmasi, Gudang & Resep
  listObat: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/obat/list', params),
  tambahObat: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/obat', payload),
  restockObat: (obatId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/inventaris/${obatId}/restock`, payload),
  listGudang: () => apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/gudang/list', {}),
  listStokGudang: (gudangId: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>(`/gudang/${gudangId}/stok/list`, {}),
  listResep: (params: { page?: number; limit?: number; status_penyerahan?: string; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/resep/list', params),
  serahkanResep: (resepId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/resep/${resepId}/pengeluaran`, payload),

  // Keuangan, Kasir, Tarif & Klaim Penjamin
  listTagihan: (params: { page?: number; limit?: number; status?: string; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/tagihan/list', params),
  detailTagihanKunjungan: (kunjunganId: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/kunjungan/${kunjunganId}/tagihan/detail`),
  bayarTagihan: (tagihanId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/tagihan/${tagihanId}/pembayaran`, payload),
  listHarga: (params: { page?: number; limit?: number; tipe?: 'LAYANAN' | 'OBAT'; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/harga/list', params),
  sesuaikanHarga: (refTipe: 'LAYANAN' | 'OBAT', refId: string, payload: { harga: number; alasan: string }) =>
    apiClient.put<ApiSuccess<Record<string, unknown>>>(`/harga/${refTipe}/${refId}`, payload),
  listKlaimPenjamin: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/klaim-penjamin/list', params),
  buatKlaimPenjamin: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/klaim-penjamin', payload),
  ubahKlaimPenjamin: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/klaim-penjamin/${id}`, payload),

  // Master Data, SDM, Aset, Insiden, Pemulasaran
  listUnit: (params: { page?: number; limit?: number; q?: string } = { limit: 100 }) =>
    apiClient.post<ApiSuccess<UnitPelayananItem[]>>('/unit-pelayanan/list', params),
  buatUnit: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/unit-pelayanan', payload),
  ubahUnit: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/unit-pelayanan/${id}`, payload),
  hapusUnit: (id: string) =>
    apiClient.delete<ApiSuccess<Record<string, unknown>>>(`/unit-pelayanan/${id}`),
  listRuangan: (params: { page?: number; limit?: number; q?: string } = { limit: 100 }) =>
    apiClient.post<ApiSuccess<Ruangan[]>>('/ruangan/list', params),
  buatRuangan: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/ruangan', payload),
  listLayananMaster: (params: { page?: number; limit?: number; q?: string } = { limit: 150 }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/layanan/list', params),
  buatLayananMaster: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/layanan', payload),
  ubahLayananMaster: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/layanan/${id}`, payload),
  hapusLayananMaster: (id: string) =>
    apiClient.delete<ApiSuccess<Record<string, unknown>>>(`/layanan/${id}`),
  listPenjamin: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/penjamin/list', { limit: 50 }),
  listDiagnosa: (q?: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/master/diagnosa/list', { limit: 100, ...(q ? { q } : {}) }),
  listParameterLab: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/master/parameter-lab/list', { limit: 200 }),
  listProfesi: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/profesi/list', { limit: 50 }),
  listSpesialisasi: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/spesialisasi/list', { limit: 50 }),
  listStaf: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/staf/list', params),
  tambahStaf: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/staf', payload),
  ubahStaf: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/staf/${id}`, payload),
  hapusStaf: (id: string) =>
    apiClient.delete<ApiSuccess<Record<string, unknown>>>(`/staf/${id}`),
  buatAkunStaf: (stafId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/staf/${stafId}/akun`, payload),
  listAset: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/aset/list', params),
  tambahAset: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/aset', payload),
  catatPemeliharaanAset: (asetId: string, payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>(`/aset/${asetId}/pemeliharaan`, payload),
  listPemeliharaanAset: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/aset/pemeliharaan/list', params),
  listInsiden: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/insiden/list', params),
  laporInsiden: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/insiden', payload),
  tindakLanjutInsiden: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch<ApiSuccess<Record<string, unknown>>>(`/insiden/${id}`, payload),
  listPemulasaran: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/pemulasaran/list', params),
  catatPemulasaran: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/pemulasaran', payload),

  // Laporan, Konten & Audit Log
  laporanRingkasan: (dari: string, sampai: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/laporan/ringkasan/list', { dari, sampai }),
  laporanTrenLayanan: (dari: string, sampai: string) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/laporan/tren-layanan/list', { dari, sampai }),
  laporanJamTersibuk: () =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/laporan/jam-tersibuk/list', {}),
  listKontenAdmin: (params: { page?: number; limit?: number; q?: string }) =>
    apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/konten/list', params),
  buatKontenAdmin: (payload: Record<string, unknown>) =>
    apiClient.post<ApiSuccess<Record<string, unknown>>>('/konten', payload),
  hapusKontenAdmin: (id: string) =>
    apiClient.delete<ApiSuccess<Record<string, unknown>>>(`/konten/${id}`),
  listAuditLogs: (params: {
    page?: number;
    limit?: number;
    q?: string;
    aksi?: string;
    dari?: string;
    sampai?: string;
    sort_dir?: 'asc' | 'desc';
  }) => apiClient.post<ApiSuccess<Record<string, unknown>[]>>('/audit-logs/list', params),
  exportAuditCsv: (params: {
    q?: string;
    aksi?: string;
    dari?: string;
    sampai?: string;
    sort_dir?: 'asc' | 'desc';
  }) =>
    apiClient.post<Blob>('/audit-logs/export', params, {
      responseType: 'blob'
    })
};
