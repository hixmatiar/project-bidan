import db from '../db/pool';

export interface MasterConfig {
  table: string;
  pk: string;
  columns: readonly string[];
  orderBy?: string;
}

export class MasterRepository {
  constructor(private readonly config: MasterConfig) {}

  private validateColumn(column: string): string {
    if (!this.config.columns.includes(column)) {
      throw new Error(`Kolom tidak valid: ${column}`);
    }
    return column;
  }

  async list(limit: number, offset: number): Promise<Record<string, unknown>[]> {
    const order = this.validateColumn(this.config.orderBy ?? this.config.pk);
    const result = await db.query<Record<string, unknown>>(
      `SELECT * FROM ${this.config.table} ORDER BY ${order} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
      { offset, limit }
    );
    return result.recordset;
  }

  async create(values: Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    const keys = Object.keys(values).map((key) => this.validateColumn(key));
    const columns = keys.join(', ');
    const params = keys.map((key) => `@${key}`).join(', ');
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO ${this.config.table} (${columns}) OUTPUT INSERTED.* VALUES (${params})`,
      values
    );
    return result.recordset[0];
  }

  async update(id: string, values: Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    const keys = Object.keys(values).map((key) => this.validateColumn(key));
    const assignments = keys.map((key) => `${key} = @${key}`).join(', ');
    const result = await db.query<Record<string, unknown>>(
      `UPDATE ${this.config.table} SET ${assignments} OUTPUT INSERTED.* WHERE ${this.config.pk} = @id`,
      { ...values, id }
    );
    return result.recordset[0];
  }

  async findDefaultUnitId(): Promise<string | null> {
    const res = await db.query<{ unit_id: string }>(
      `SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1 ORDER BY nama ASC`
    );
    return res.recordset[0]?.unit_id ?? null;
  }

  async findLayananByNameInsensitive(nama: string, excludeId?: string): Promise<Record<string, unknown> | undefined> {
    const res = await db.query<Record<string, unknown>>(
      `SELECT TOP 1 layanan_id, nama, aktif
         FROM [Layanan_Medis]
        WHERE LOWER(LTRIM(RTRIM(nama))) = LOWER(LTRIM(RTRIM(@nama)))
          AND (@excludeId IS NULL OR layanan_id <> @excludeId)`,
      { nama, excludeId: excludeId ?? null }
    );
    return res.recordset[0];
  }

  async deleteLayananSmart(
    layananId: string
  ): Promise<{ mode: 'DELETED' | 'DEACTIVATED'; row: Record<string, unknown>; message: string } | null> {
    const existing = await db.query<Record<string, unknown>>(
      `SELECT TOP 1 * FROM [Layanan_Medis] WHERE layanan_id = @id`,
      { id: layananId }
    );
    const existingRow = existing.recordset[0];
    if (!existingRow) {
      return null;
    }

    const usage = await db.query<{ cnt: number }>(
      `SELECT (
          (SELECT COUNT(*) FROM [Reservasi] WHERE layanan_id = @id) +
          (SELECT COUNT(*) FROM [Tindakan_Kunjungan] WHERE layanan_id = @id) +
          (SELECT COUNT(*) FROM [Tagihan_Rincian] WHERE layanan_id = @id)
        ) AS cnt`,
      { id: layananId }
    );

    let usedCount = Number(usage.recordset[0]?.cnt ?? 0);
    if (usedCount === 0) {
      const hasPaketItem = await db.query<{ exists_flag: number }>(
        `SELECT CASE WHEN OBJECT_ID('dbo.Paket_Isi', 'U') IS NOT NULL THEN 1 ELSE 0 END AS exists_flag`
      );
      if (hasPaketItem.recordset[0]?.exists_flag === 1) {
        const paketUsage = await db.query<{ cnt: number }>(
          `SELECT COUNT(*) AS cnt FROM [Paket_Isi] WHERE layanan_id = @id`,
          { id: layananId }
        );
        usedCount += Number(paketUsage.recordset[0]?.cnt ?? 0);
      }
    }
    if (usedCount > 0) {
      const updated = await db.query<Record<string, unknown>>(
        `UPDATE [Layanan_Medis] SET aktif = 0 OUTPUT INSERTED.* WHERE layanan_id = @id`,
        { id: layananId }
      );
      return {
        mode: 'DEACTIVATED',
        row: updated.recordset[0] ?? existingRow,
        message: 'Layanan sudah pernah digunakan pada transaksi sehingga dinonaktifkan agar riwayat dan tagihan lama tetap terjaga.'
      };
    }

    return db.transaction(async (tx) => {
      await db.queryInTx(tx, `DELETE FROM [Harga_Layanan] WHERE layanan_id = @id`, { id: layananId });
      const deleted = await db.queryInTx<Record<string, unknown>>(
        tx,
        `DELETE FROM [Layanan_Medis] OUTPUT DELETED.* WHERE layanan_id = @id`,
        { id: layananId }
      );
      return {
        mode: 'DELETED',
        row: deleted.recordset[0] ?? existingRow,
        message: 'Layanan berhasil dihapus permanen.'
      };
    });
  }

  async recordAudit(
    akunId: string | null | undefined,
    userRef: string,
    aksi: string,
    tabel: string,
    idBaris: string,
    keterangan: string
  ): Promise<void> {
    await db.query(
      `INSERT INTO [Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
       VALUES (@akunId, @aksi, @tabel, @idBaris, N'[]', N'[]',
               COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''), SYSDATETIME(), @userRef, @ket)`,
      { akunId: akunId ?? null, aksi, tabel, idBaris, userRef, ket: keterangan }
    );
  }
}

export default MasterRepository;
