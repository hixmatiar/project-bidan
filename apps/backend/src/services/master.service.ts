import ApiError from '../errors/ApiError';
import { paginate } from '../validation/common';
import MasterRepository from '../repositories/master.repository';
import type { MasterDefinition } from '../validation/master';

export class MasterService {
  private readonly repository: MasterRepository;

  constructor(private readonly definition: MasterDefinition) {
    this.repository = new MasterRepository(definition.config);
  }

  list(limit?: number, offset?: number): Promise<Record<string, unknown>[]> {
    return this.repository.list(paginate(limit, 100, 500), offset ?? 0);
  }

  create(
    body: Record<string, unknown>,
    auth?: { akunId?: string; peran?: string }
  ): Promise<Record<string, unknown> | undefined> {
    const values = this.pick(body);
    if (Object.keys(values).length === 0) {
      throw ApiError.validation('Body tidak berisi kolom yang valid');
    }

    if (this.definition.path !== '/layanan') {
      return this.repository.create(values);
    }

    return this.createLayananAsync(values, auth);
  }

  private async createLayananAsync(
    values: Record<string, unknown>,
    auth?: { akunId?: string; peran?: string }
  ): Promise<Record<string, unknown> | undefined> {
    const namaClean = String(values.nama ?? '').trim();
    if (!namaClean || namaClean.length > 100) {
      throw ApiError.validation('Nama layanan wajib diisi dan maksimal 100 karakter.');
    }
    values.nama = namaClean;

    if (typeof this.repository.findLayananByNameInsensitive === 'function') {
      const dup = await this.repository.findLayananByNameInsensitive(namaClean);
      if (dup) {
        throw ApiError.conflict(`Nama layanan "${namaClean}" sudah terdaftar (tidak boleh ganda).`);
      }
    }

    if (!values.unit_id && typeof this.repository.findDefaultUnitId === 'function') {
      const unitId = await this.repository.findDefaultUnitId();
      if (unitId) values.unit_id = unitId;
    }
    if (!values.kode || String(values.kode).trim() === '') {
      values.kode = `LAY-${Date.now().toString().slice(-6)}`;
    }
    if (!values.satuan) values.satuan = 'Kali';
    if (!values.kode_icd9) values.kode_icd9 = '-';
    if (values.aktif === undefined) values.aktif = true;

    const created = await this.repository.create(values);
    if (created && typeof this.repository.recordAudit === 'function') {
      await this.repository.recordAudit(
        auth?.akunId,
        auth?.peran ?? 'ADMIN',
        'CREATE_LAYANAN',
        'Layanan_Medis',
        String(created.layanan_id ?? ''),
        `Tambah layanan: ${String(created.nama ?? '')}`
      );
    }
    return created;
  }

  async update(
    id: string,
    body: Record<string, unknown>,
    auth?: { akunId?: string; peran?: string }
  ): Promise<Record<string, unknown>> {
    const values = this.pick(body);
    if (Object.keys(values).length === 0) {
      throw ApiError.validation('Tidak ada perubahan');
    }

    if (this.definition.path === '/layanan' && values.nama !== undefined) {
      const namaClean = String(values.nama).trim();
      if (!namaClean || namaClean.length > 100) {
        throw ApiError.validation('Nama layanan wajib diisi dan maksimal 100 karakter.');
      }
      values.nama = namaClean;
      if (typeof this.repository.findLayananByNameInsensitive === 'function') {
        const dup = await this.repository.findLayananByNameInsensitive(namaClean, id);
        if (dup) {
          throw ApiError.conflict(`Nama layanan "${namaClean}" sudah terdaftar (tidak boleh ganda).`);
        }
      }
    }

    const row = await this.repository.update(id, values);
    if (!row) {
      throw ApiError.notFound('Data tidak ditemukan');
    }
    if (this.definition.path === '/layanan' && typeof this.repository.recordAudit === 'function') {
      await this.repository.recordAudit(
        auth?.akunId,
        auth?.peran ?? 'ADMIN',
        'UPDATE_LAYANAN',
        'Layanan_Medis',
        id,
        `Ubah layanan: ${String(row.nama ?? id)}`
      );
    }
    return row;
  }

  async remove(
    id: string,
    auth?: { akunId?: string; peran?: string }
  ): Promise<{ mode: 'DELETED' | 'DEACTIVATED'; row: Record<string, unknown>; message: string }> {
    if (this.definition.path !== '/layanan' || typeof this.repository.deleteLayananSmart !== 'function') {
      throw ApiError.validation('Penghapusan tidak didukung untuk resource ini');
    }
    const result = await this.repository.deleteLayananSmart(id);
    if (!result) {
      throw ApiError.notFound('Layanan tidak ditemukan');
    }
    if (typeof this.repository.recordAudit === 'function') {
      await this.repository.recordAudit(
        auth?.akunId,
        auth?.peran ?? 'ADMIN',
        result.mode === 'DELETED' ? 'DELETE_LAYANAN' : 'DEACTIVATE_LAYANAN',
        'Layanan_Medis',
        id,
        result.message
      );
    }
    return result;
  }

  private pick(body: Record<string, unknown>): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const column of this.definition.config.columns) {
      if (body[column] !== undefined) {
        values[column] = body[column];
      }
    }
    return values;
  }
}

export default MasterService;
