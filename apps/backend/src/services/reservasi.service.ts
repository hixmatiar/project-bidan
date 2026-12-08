import ApiError from '../errors/ApiError';
import { paginate } from '../validation/common';
import ReservasiRepository from '../repositories/reservasi.repository';
import type {
  JadwalBody,
  JadwalUlangBody,
  JadwalUpdateBody,
  ReservasiListInput,
  StatusBody
} from '../validation/reservasi';

export class ReservasiService {
  constructor(private readonly repository: ReservasiRepository = new ReservasiRepository()) {}

  list(body: ReservasiListInput): Promise<{ data: Record<string, unknown>[]; total: number; page: number; total_pages: number }> {
    const limit = paginate(body.limit, 10, 200);
    const page = Math.max(1, body.page ?? 1);
    return this.repository.list(limit, body.tanggal ?? null, page).then(({ data, total }) => ({
      data,
      total,
      page,
      total_pages: Math.max(1, Math.ceil(total / limit))
    }));
  }

  async reschedule(id: string, body: JadwalUlangBody, stafId?: string | null): Promise<Record<string, unknown>> {
    const slot = await this.repository.findJadwal(body.jadwal_id);
    if (!slot) {
      throw ApiError.notFound('Jadwal tidak ditemukan');
    }
    const payload: { jadwalId: string; nomor?: number; jam?: string; alasan?: string; stafId?: string | null } = {
      jadwalId: body.jadwal_id,
      nomor: body.nomor_antrean,
      jam: body.estimasi_jam
    };
    if (body.alasan !== undefined) payload.alasan = body.alasan;
    if (stafId !== undefined) payload.stafId = stafId;

    const row = await this.repository.reschedule(id, payload);
    if (!row) {
      throw ApiError.notFound('Reservasi tidak ditemukan');
    }
    return row;
  }

  async cancel(id: string, opts?: { alasan?: string; stafId?: string | null }): Promise<Record<string, unknown>> {
    const row = opts ? await this.repository.cancel(id, opts) : await this.repository.cancel(id);
    if (!row) {
      throw ApiError.notFound('Reservasi tidak ditemukan');
    }
    return row;
  }

  async updateStatus(id: string, body: StatusBody): Promise<Record<string, unknown>> {
    const row = await this.repository.updateStatus(id, body.status);
    if (!row) {
      throw ApiError.notFound('Reservasi tidak ditemukan');
    }
    return row;
  }

  listJadwal(body: ReservasiListInput): Promise<Record<string, unknown>[]> {
    return this.repository.listJadwal(paginate(body.limit, 100, 200), body.tanggal ?? null);
  }

  async createJadwal(body: JadwalBody, stafDariToken: string | null): Promise<Record<string, unknown>> {
    // ponytail: frontend hanya mengirim staf/unit/ruangan bila daftar sesi tidak kosong;
    // isi default dari DB agar "Tambah Sesi" tetap jalan saat daftar kosong.
    const fallback =
      typeof this.repository.findDefaultJadwalRefs === 'function'
        ? await this.repository.findDefaultJadwalRefs()
        : {};
    const stafId = body.staf_id ?? stafDariToken ?? fallback.staf_id;
    const unitId = body.unit_id ?? fallback.unit_id;
    const ruanganId = body.ruangan_id ?? fallback.ruangan_id;
    if (!stafId || !unitId || !ruanganId) {
      throw ApiError.validation('staf_id, unit_id, dan ruangan_id wajib diisi');
    }
    const row = await this.repository.createJadwal({
      stafId,
      unitId,
      ruanganId,
      tanggal: body.tanggal,
      jamMulai: body.jam_mulai,
      jamSelesai: body.jam_selesai,
      kuotaMaks: body.kuota_maks,
      durasi: body.durasi_per_pasien
    });
    if (!row) {
      throw ApiError.internal('Gagal membuat jadwal praktik');
    }
    return row;
  }

  async updateJadwal(id: string, body: JadwalUpdateBody): Promise<Record<string, unknown>> {
    if (Object.keys(body).length === 0) {
      throw ApiError.validation('Tidak ada perubahan');
    }

    const existing = await this.repository.findJadwalById(id);
    if (!existing) {
      throw ApiError.notFound('Jadwal tidak ditemukan');
    }

    const jamMulai = body.jam_mulai ?? existing.jam_mulai;
    const jamSelesai = body.jam_selesai ?? existing.jam_selesai;
    if (jamSelesai <= jamMulai) {
      throw ApiError.validation('Jam selesai harus lebih besar dari jam mulai');
    }

    if (body.kuota_maks !== undefined) {
      const terisi = await this.repository.countReservasiAktif(id);
      if (body.kuota_maks < terisi) {
        throw ApiError.conflict(
          `Kuota tidak boleh lebih kecil dari jumlah reservasi aktif saat ini (${terisi} pasien).`
        );
      }
    }

    const row = await this.repository.updateJadwal(id, body as Record<string, unknown>);
    if (!row) {
      throw ApiError.notFound('Jadwal tidak ditemukan');
    }
    return row;
  }
}

export default ReservasiService;
