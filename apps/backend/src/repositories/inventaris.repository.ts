import { randomUUID } from 'node:crypto';
import ApiError from '../errors/ApiError';
import db from '../db/pool';

export interface ObatBaru {
  kode: string;
  namaGenerik: string;
  namaDagang?: string;
  kategori: string;
  bentuk: string;
  satuan: string;
  kekuatan?: string;
  golongan?: string;
  stokMinimum: number;
  stokSaatIni?: number;
}

function normalizeKategoriDanGolongan(
  rawKategori: string,
  rawGolongan?: string
): { kategori: string; golongan: string } {
  const upperKat = (rawKategori || '').trim().toUpperCase().replace(/\s+/g, '_');
  const cleanGol = (rawGolongan || '').trim().toUpperCase();

  if (upperKat === 'ALKES' || upperKat === 'ALAT_KESEHATAN') {
    return {
      kategori: 'ALKES',
      golongan: (cleanGol || 'ALKES').slice(0, 20)
    };
  }
  if (upperKat === 'OBAT_BEBAS') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'BEBAS').slice(0, 20) };
  }
  if (upperKat === 'OBAT_BEBAS_TERBATAS') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'BEBAS_TERBATAS').slice(0, 20) };
  }
  if (upperKat === 'OBAT_KERAS') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'KERAS').slice(0, 20) };
  }
  if (upperKat === 'SUPLEMEN') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'SUPLEMEN').slice(0, 20) };
  }
  if (upperKat === 'VAKSIN') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'VAKSIN').slice(0, 20) };
  }
  if (upperKat === 'OBAT') {
    return { kategori: 'OBAT', golongan: (cleanGol || 'BEBAS').slice(0, 20) };
  }
  return {
    kategori: (rawKategori || 'OBAT').trim().slice(0, 20),
    golongan: (cleanGol || 'BEBAS').slice(0, 20)
  };
}

export class InventarisRepository {
  static #stokColChecked = false;

  async #ensureStokColumn(): Promise<void> {
    if (InventarisRepository.#stokColChecked) return;
    try {
      await db.query(`
        IF COL_LENGTH('dbo.Obat', 'stok_saat_ini') IS NULL
        BEGIN
          ALTER TABLE dbo.[Obat]
            ADD [stok_saat_ini] INT NOT NULL
            CONSTRAINT [DF_Obat_stok_saat_ini] DEFAULT (0);
        END
      `);
      await db.query(`
        UPDATE o
           SET o.[stok_saat_ini] = ISNULL(agg.total_batch, 0)
          FROM dbo.[Obat] o
          OUTER APPLY (
              SELECT CAST(ISNULL(SUM(sb.jumlah), 0) AS INT) AS total_batch
                FROM dbo.[Batch_Obat] bo
                JOIN dbo.[Stok_Batch] sb ON sb.batch_id = bo.batch_id
               WHERE bo.obat_id = o.obat_id
          ) agg
         WHERE o.[stok_saat_ini] = 0
           AND ISNULL(agg.total_batch, 0) > 0;
      `);
      InventarisRepository.#stokColChecked = true;
    } catch {
      // Abaikan pada mock unit test atau bila user DB read-only
      InventarisRepository.#stokColChecked = true;
    }
  }

  async listObat(limit: number, term: string | null, obatId: string | null = null): Promise<Record<string, unknown>[]> {
    await this.#ensureStokColumn();
    const result = await db.query<Record<string, unknown>>(
      `DECLARE @oid UNIQUEIDENTIFIER = TRY_CAST(@obat_id AS UNIQUEIDENTIFIER);
       SELECT TOP (@limit) o.obat_id, o.kode, o.nama_generik, o.nama_dagang, o.kategori,
              o.golongan, o.kekuatan, o.bentuk, o.satuan, o.stok_minimum, o.aktif,
              ISNULL(o.stok_saat_ini, ISNULL(SUM(sb.jumlah), 0)) AS stok_saat_ini,
              ISNULL(o.stok_saat_ini, ISNULL(SUM(sb.jumlah), 0)) AS stok_total,
              ISNULL(ho.harga_jual, 0) AS harga_jual
         FROM [Obat] o
         LEFT JOIN [Batch_Obat] bo ON bo.obat_id = o.obat_id
         LEFT JOIN [Stok_Batch] sb ON sb.batch_id = bo.batch_id
         OUTER APPLY (
           SELECT TOP 1 h.harga_jual
             FROM [Harga_Obat] h
            WHERE h.obat_id = o.obat_id
              AND (h.berlaku_sampai IS NULL OR h.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY CASE WHEN h.berlaku_sampai IS NULL THEN 0 ELSE 1 END ASC, h.berlaku_dari DESC
         ) ho
        WHERE (@oid IS NULL OR o.obat_id = @oid)
          AND (@term IS NULL OR o.nama_generik LIKE @term OR o.nama_dagang LIKE @term OR o.kode LIKE @term)
        GROUP BY o.obat_id, o.kode, o.nama_generik, o.nama_dagang, o.kategori,
                 o.golongan, o.kekuatan, o.bentuk, o.satuan, o.stok_minimum, o.stok_saat_ini, o.aktif, ho.harga_jual
        ORDER BY o.nama_generik ASC`,
      { limit, term, obat_id: obatId }
    );
    return result.recordset;
  }

  async findObat(id: string): Promise<string | null> {
    const result = await db.query<{ obat_id: string }>(
      `SELECT TOP 1 obat_id FROM [Obat] WHERE obat_id = @id`,
      { id }
    );
    return result.recordset[0]?.obat_id ?? null;
  }

  async countDuplikatKode(kode: string): Promise<number> {
    const result = await db.query<{ jumlah: number }>(
      `SELECT COUNT(*) AS jumlah FROM [Obat] WHERE kode = @kode`,
      { kode: kode.trim() }
    );
    return result.recordset[0]?.jumlah ?? 0;
  }

  async countDuplikat(namaGenerik: string, kategori: string): Promise<number> {
    const { kategori: normKat } = normalizeKategoriDanGolongan(kategori);
    const result = await db.query<{ jumlah: number }>(
      `SELECT COUNT(*) AS jumlah FROM [Obat] WHERE nama_generik = @nama AND kategori IN (@kategori, @normKat)`,
      { nama: namaGenerik.trim(), kategori: kategori.trim(), normKat }
    );
    return result.recordset[0]?.jumlah ?? 0;
  }

  async createObat(input: ObatBaru): Promise<Record<string, unknown> | undefined> {
    await this.#ensureStokColumn();
    const mapped = normalizeKategoriDanGolongan(input.kategori, input.golongan);
    const stokAwal = Math.max(0, Math.trunc(Number(input.stokSaatIni ?? 0)));

    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO [Obat]
         (kode, nama_generik, nama_dagang, kategori, bentuk, satuan, kekuatan, golongan, stok_minimum, stok_saat_ini, aktif)
       OUTPUT INSERTED.*
       VALUES (@kode, @nama_generik, @nama_dagang, @kategori, @bentuk, @satuan, @kekuatan, @golongan, @stok_minimum, @stok_saat_ini, 1)`,
      {
        kode: input.kode.trim().slice(0, 30),
        nama_generik: input.namaGenerik.trim().slice(0, 100),
        nama_dagang: (input.namaDagang?.trim() || input.namaGenerik.trim()).slice(0, 100),
        kategori: mapped.kategori,
        bentuk: (input.bentuk.trim() || 'PCS').slice(0, 20),
        satuan: (input.satuan.trim() || 'PCS').slice(0, 20),
        kekuatan: (input.kekuatan?.trim() || '-').slice(0, 50),
        golongan: mapped.golongan,
        stok_minimum: input.stokMinimum,
        stok_saat_ini: stokAwal
      }
    );
    return result.recordset[0];
  }

  async insertHargaAwalObat(input: {
    obatId: string;
    stafId: string | null;
    hargaJual: number;
    alasan?: string;
  }): Promise<void> {
    if (!input.hargaJual || input.hargaJual <= 0) return;
    await db.query(
      `DECLARE @sid UNIQUEIDENTIFIER = COALESCE(@staf_id, (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1));
       IF @sid IS NOT NULL
       BEGIN
         UPDATE [Harga_Obat]
            SET berlaku_sampai = SYSDATETIME()
          WHERE obat_id = @obat_id AND berlaku_sampai IS NULL;

         INSERT INTO [Harga_Obat] (obat_id, diubah_oleh, harga_jual, berlaku_dari, alasan)
         VALUES (@obat_id, @sid, @harga_jual, CAST(SYSDATETIME() AS DATE), @alasan);
       END`,
      {
        obat_id: input.obatId,
        staf_id: input.stafId,
        harga_jual: input.hargaJual,
        alasan: (input.alasan?.trim() || 'Harga awal penambahan item baru').slice(0, 255)
      }
    );
  }

  async adjustStokSaatIni(obatId: string, delta: number): Promise<void> {
    await this.#ensureStokColumn();
    await db.query(
      `UPDATE [Obat]
          SET stok_saat_ini = CASE WHEN ISNULL(stok_saat_ini, 0) + @delta < 0 THEN 0 ELSE ISNULL(stok_saat_ini, 0) + @delta END
        WHERE obat_id = @id`,
      { id: obatId, delta: Math.trunc(delta) }
    );
  }

  async updateObat(
    id: string,
    values: Record<string, unknown>
  ): Promise<Record<string, unknown> | undefined> {
    await this.#ensureStokColumn();
    const allowed = ['nama_dagang', 'stok_minimum', 'stok_saat_ini', 'aktif'];
    const keys = Object.keys(values);
    for (const key of keys) {
      if (!allowed.includes(key)) {
        throw new Error(`Kolom obat tidak valid: ${key}`);
      }
    }
    const assignments = keys.map((key) => `${key} = @${key}`).join(', ');
    const result = await db.query<Record<string, unknown>>(
      `UPDATE [Obat] SET ${assignments} OUTPUT INSERTED.* WHERE obat_id = @id`,
      { ...values, id }
    );
    return result.recordset[0];
  }

  async createBatch(input: {
    obatId: string;
    noBatch: string;
    tglKedaluwarsa: string;
    hargaBeli: number;
  }): Promise<string | null> {
    const result = await db.query<{ batch_id: string }>(
      `INSERT INTO [Batch_Obat] (obat_id, no_batch, tgl_kedaluwarsa, harga_beli, tgl_masuk)
       OUTPUT INSERTED.batch_id
       VALUES (@obat_id, @no_batch, @kedaluwarsa, @harga, SYSDATETIME())`,
      {
        obat_id: input.obatId,
        no_batch: input.noBatch,
        kedaluwarsa: input.tglKedaluwarsa,
        harga: input.hargaBeli
      }
    );
    return result.recordset[0]?.batch_id ?? null;
  }

  async findDefaultGudang(): Promise<string> {
    const result = await db.query<{ gudang_id: string }>(
      `SELECT TOP 1 gudang_id FROM [Gudang] ORDER BY (CASE WHEN jenis = 'UTAMA' THEN 1 ELSE 2 END)`
    );
    return result.recordset[0]?.gudang_id ?? '1B398758-84BE-E525-4785-7E975D50FEA7';
  }

  async findOrCreateBatch(obatId: string, noBatch?: string, kedaluwarsa?: string, harga?: number): Promise<string> {
    const existing = await db.query<{ batch_id: string }>(
      `SELECT TOP 1 batch_id FROM [Batch_Obat] WHERE obat_id = @obat_id ORDER BY batch_id DESC`,
      { obat_id: obatId }
    );
    if (existing.recordset[0]?.batch_id) {
      return existing.recordset[0].batch_id;
    }
    const defaultBatch = noBatch || `BATCH-${Date.now().toString().slice(-6)}`;
    const defaultExp = kedaluwarsa || '2028-12-31';
    const defaultHarga = harga ?? 0;
    const inserted = await this.createBatch({
      obatId,
      noBatch: defaultBatch,
      tglKedaluwarsa: defaultExp,
      hargaBeli: defaultHarga
    });
    return inserted ?? '00000000-0000-0000-0000-000000000000';
  }

  async addStok(batchId: string, gudangId: string, jumlah: number): Promise<void> {
    await db.query(
      `IF EXISTS (SELECT 1 FROM [Stok_Batch] WHERE batch_id = @batch_id AND gudang_id = @gudang_id)
       BEGIN
         UPDATE [Stok_Batch]
            SET jumlah = jumlah + @jumlah
          WHERE batch_id = @batch_id AND gudang_id = @gudang_id;
       END
       ELSE
       BEGIN
         INSERT INTO [Stok_Batch] (batch_id, gudang_id, jumlah)
         VALUES (@batch_id, @gudang_id, @jumlah);
       END`,
      { batch_id: batchId, gudang_id: gudangId, jumlah }
    );
  }

  async reduceStok(batchId: string, gudangId: string, jumlah: number, obatId?: string): Promise<void> {
    if (obatId) {
      await db.query(
        `DECLARE @targetBatch UNIQUEIDENTIFIER = (
           SELECT TOP 1 sb.batch_id
             FROM [Stok_Batch] sb
             JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
            WHERE bo.obat_id = @obat_id AND sb.gudang_id = @gudang_id AND sb.jumlah > 0
            ORDER BY bo.tgl_kedaluwarsa ASC
         );
         IF @targetBatch IS NOT NULL
         BEGIN
           UPDATE [Stok_Batch]
              SET jumlah = CASE WHEN jumlah >= @jumlah THEN jumlah - @jumlah ELSE 0 END
            WHERE batch_id = @targetBatch AND gudang_id = @gudang_id;
         END`,
        { obat_id: obatId, gudang_id: gudangId, jumlah }
      );
      return;
    }
    await db.query(
      `UPDATE [Stok_Batch]
          SET jumlah = CASE WHEN jumlah >= @jumlah THEN jumlah - @jumlah ELSE 0 END
        WHERE batch_id = @batch_id AND gudang_id = @gudang_id;`,
      { batch_id: batchId, gudang_id: gudangId, jumlah }
    );
  }

  async insertStok(batchId: string, gudangId: string, jumlah: number): Promise<void> {
    await db.query(
      `INSERT INTO [Stok_Batch] (batch_id, gudang_id, jumlah) VALUES (@batch_id, @gudang_id, @jumlah)`,
      { batch_id: batchId, gudang_id: gudangId, jumlah }
    );
  }

  async addMutasi(input: {
    batchId: string;
    gudangId: string;
    stafId: string | null;
    jumlah: number;
    keterangan: string;
  }): Promise<void> {
    await db.query(
      `DECLARE @sid UNIQUEIDENTIFIER = COALESCE(@staf_id, (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1));
       IF @sid IS NOT NULL
       BEGIN
         INSERT INTO [Mutasi_Stok] (batch_id, gudang_id, staf_id, jenis, jumlah, waktu, keterangan)
         VALUES (@batch_id, @gudang_id, @sid, 'MASUK', @jumlah, SYSDATETIME(), @keterangan);
       END`,
      {
        batch_id: input.batchId,
        gudang_id: input.gudangId,
        staf_id: input.stafId,
        jumlah: input.jumlah,
        keterangan: input.keterangan
      }
    );
  }

  async addMutasiKeluar(input: {
    batchId: string;
    gudangId: string;
    stafId: string | null;
    jumlah: number;
    keterangan: string;
  }): Promise<void> {
    await db.query(
      `DECLARE @sid UNIQUEIDENTIFIER = COALESCE(@staf_id, (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1));
       IF @sid IS NOT NULL
       BEGIN
         INSERT INTO [Mutasi_Stok] (batch_id, gudang_id, staf_id, jenis, jumlah, waktu, keterangan)
         VALUES (@batch_id, @gudang_id, @sid, 'KELUAR', @jumlah, SYSDATETIME(), @keterangan);
       END`,
      {
        batch_id: input.batchId,
        gudang_id: input.gudangId,
        staf_id: input.stafId,
        jumlah: input.jumlah,
        keterangan: input.keterangan
      }
    );
  }

  async listRiwayat(obatId: string, limit: number): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit) m.mutasi_id, m.jenis, m.jumlah, m.waktu, m.keterangan,
              bo.no_batch, g.nama AS gudang
         FROM [Mutasi_Stok] m
         JOIN [Batch_Obat] bo ON bo.batch_id = m.batch_id
         LEFT JOIN [Gudang] g ON g.gudang_id = m.gudang_id
        WHERE bo.obat_id = @id
        ORDER BY m.waktu DESC`,
      { id: obatId, limit }
    );
    return result.recordset;
  }

  async listBatch(obatId: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT bo.batch_id, bo.no_batch, bo.tgl_kedaluwarsa, bo.harga_beli,
              ISNULL(SUM(sb.jumlah), 0) AS stok
         FROM [Batch_Obat] bo
         LEFT JOIN [Stok_Batch] sb ON sb.batch_id = bo.batch_id
        WHERE bo.obat_id = @id
        GROUP BY bo.batch_id, bo.no_batch, bo.tgl_kedaluwarsa, bo.harga_beli
        ORDER BY bo.tgl_kedaluwarsa ASC`,
      { id: obatId }
    );
    return result.recordset;
  }

  async listGudang(): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT gudang_id, unit_id, nama, jenis FROM [Gudang] ORDER BY nama ASC`
    );
    return result.recordset;
  }

  async listStokGudang(gudangId: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT sb.batch_id, sb.jumlah, bo.no_batch, bo.tgl_kedaluwarsa,
              o.obat_id, o.kode, o.nama_generik, o.satuan
         FROM [Stok_Batch] sb
         JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
         JOIN [Obat] o ON o.obat_id = bo.obat_id
        WHERE sb.gudang_id = @id
        ORDER BY bo.tgl_kedaluwarsa ASC`,
      { id: gudangId }
    );
    return result.recordset;
  }

  async pengeluaranResep(input: {
    resepId: string;
    gudangId: string;
    stafId: string;
    kunjunganId?: string;
  }): Promise<number> {
    const result = await db.query<{ kode_hasil: number }>(
      `DECLARE @kode INT;
       EXEC [dbo].[sp_pengeluaran_resep_fefo]
            @resep_id = @resep_id, @gudang_id = @gudang_id, @staf_id = @staf_id,
            @kunjungan_id = @kunjungan_id, @kode_hasil = @kode OUTPUT;
       SELECT @kode AS kode_hasil;`,
      {
        resep_id: input.resepId,
        gudang_id: input.gudangId,
        staf_id: input.stafId,
        kunjungan_id: input.kunjunganId ?? null
      }
    );
    return result.recordset[0]?.kode_hasil ?? -1;
  }

  async markResepDiserahkan(resepId: string): Promise<void> {
    await db.query(`UPDATE [Resep] SET status = 'DISERAHKAN', status_penyerahan = 'SUDAH_DISERAHKAN' WHERE resep_id = @id`, { id: resepId });
  }

  async prosesMutasiKeluarTransactional(input: {
    obatId: string;
    gudangId?: string;
    stafId: string | null;
    jumlah: number;
    keterangan: string;
  }): Promise<{ batch_id: string; jumlah: number; stok_tersedia_sebelum: number; stok_sesudah: number }> {
    await this.#ensureStokColumn();
    return db.transaction(async (tx) => {
      const obatRes = await db.queryInTx<{ obat_id: string; nama_generik: string; stok_saat_ini: number }>(
        tx,
        `SELECT obat_id, nama_generik, ISNULL(stok_saat_ini, 0) AS stok_saat_ini
           FROM [Obat] WITH (UPDLOCK, ROWLOCK)
          WHERE obat_id = @oid`,
        { oid: input.obatId }
      );
      const obat = obatRes.recordset[0];
      if (!obat) {
        throw ApiError.fromCode('ERR-INV-02');
      }

      const batchesRes = await db.queryInTx<{
        batch_id: string;
        gudang_id: string;
        jumlah: number;
      }>(
        tx,
        `SELECT sb.batch_id, sb.gudang_id, sb.jumlah
           FROM [Stok_Batch] sb WITH (UPDLOCK, ROWLOCK)
           INNER JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
          WHERE bo.obat_id = @oid
            AND sb.jumlah > 0
          ORDER BY CASE WHEN @gid IS NOT NULL AND sb.gudang_id = TRY_CAST(@gid AS UNIQUEIDENTIFIER) THEN 0 ELSE 1 END ASC,
                   bo.tgl_kedaluwarsa ASC,
                   bo.tgl_masuk ASC,
                   sb.batch_id ASC`,
        { oid: input.obatId, gid: input.gudangId ?? null }
      );

      const totalBatch = batchesRes.recordset.reduce((acc, b) => acc + Math.max(0, Number(b.jumlah ?? 0)), 0);
      const tersedia = totalBatch;

      if (tersedia <= 0 || input.jumlah > tersedia) {
        throw ApiError.validation(
          `Jumlah stok KELUAR (${input.jumlah} unit) lebih dari stok yang tersedia (${tersedia} unit).`,
          {
            path: ['jumlah'],
            obat_id: input.obatId,
            diminta: input.jumlah,
            tersedia
          }
        );
      }

      const sidRes = input.stafId
        ? { recordset: [{ staf_id: input.stafId }] }
        : await db.queryInTx<{ staf_id: string }>(tx, `SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1 ORDER BY nama ASC`);
      const resolvedStafId = sidRes.recordset[0]?.staf_id ?? null;

      let sisa = input.jumlah;
      let firstBatchId = batchesRes.recordset[0]!.batch_id;

      for (const b of batchesRes.recordset) {
        if (sisa <= 0) break;
        const availableInBatch = Number(b.jumlah ?? 0);
        const ambil = Math.min(sisa, availableInBatch);
        if (ambil <= 0) continue;

        const upd = await db.queryInTx(
          tx,
          `UPDATE [Stok_Batch]
              SET jumlah = jumlah - @ambil
            WHERE batch_id = @bid
              AND gudang_id = @gid
              AND jumlah >= @ambil`,
          { ambil, bid: b.batch_id, gid: b.gudang_id }
        );
        if ((upd.rowsAffected[0] ?? 0) === 0) {
          throw ApiError.validation(
            `Jumlah stok KELUAR (${input.jumlah} unit) lebih dari stok yang tersedia (${tersedia} unit).`,
            { path: ['jumlah'], obat_id: input.obatId, diminta: input.jumlah, tersedia }
          );
        }

        if (resolvedStafId) {
          await db.queryInTx(
            tx,
            `INSERT INTO [Mutasi_Stok] (mutasi_id, batch_id, gudang_id, staf_id, jenis, jumlah, waktu, keterangan)
             VALUES (@mid, @bid, @gid, @sid, 'KELUAR', @ambil, SYSDATETIME(), @ket)`,
            {
              mid: randomUUID().toUpperCase(),
              bid: b.batch_id,
              gid: b.gudang_id,
              sid: resolvedStafId,
              ambil,
              ket: input.keterangan
            }
          );
        }

        firstBatchId = firstBatchId || b.batch_id;
        sisa -= ambil;
      }

      const stokSesudah = Math.max(0, tersedia - input.jumlah);
      await db.queryInTx(
        tx,
        `UPDATE [Obat]
            SET stok_saat_ini = ISNULL((
              SELECT CAST(SUM(sb.jumlah) AS INT)
                FROM [Stok_Batch] sb
                INNER JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
               WHERE bo.obat_id = @oid
            ), 0)
          WHERE obat_id = @oid`,
        { oid: input.obatId }
      );

      return {
        batch_id: firstBatchId,
        jumlah: input.jumlah,
        stok_tersedia_sebelum: tersedia,
        stok_sesudah: stokSesudah
      };
    });
  }

  async listResep(input: {
    statusPenyerahan?: string | null;
    kunjunganId?: string | null;
    limit: number;
  }): Promise<Record<string, unknown>[]> {
    const res = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit)
              r.resep_id,
              r.kunjungan_id,
              CONVERT(VARCHAR(10), r.tanggal, 23) AS tanggal,
              r.status,
              ISNULL(r.status_penyerahan, 'BELUM_DISERAHKAN') AS status_penyerahan,
              p.pasien_id,
              p.nama AS nama_pasien,
              p.no_rm,
              ISNULL(st.nama, N'Bidan') AS nama_bidan,
              rd.obat_id,
              ob.kode AS kode_obat,
              COALESCE(ob.nama_dagang, ob.nama_generik) AS nama_obat,
              ob.satuan,
              CAST(rd.jumlah AS INT) AS jumlah,
              CAST(ISNULL(rd.qty_diserahkan, 0) AS INT) AS qty_diserahkan,
              CAST(ISNULL(rd.qty_ditebus_luar, 0) AS INT) AS qty_ditebus_luar,
              ISNULL(rd.status_penyerahan, 'BELUM_DISERAHKAN') AS item_status_penyerahan,
              rd.sumber_pemenuhan,
              rd.aturan_pakai,
              ISNULL(ob.stok_saat_ini, 0) AS stok_tersedia,
              ISNULL(ho.harga_jual, 0) AS harga_jual
         FROM [Resep] r
         JOIN [Kunjungan] k ON k.kunjungan_id = r.kunjungan_id
         JOIN [Pasien] p ON p.pasien_id = k.pasien_id
         LEFT JOIN [Staf] st ON st.staf_id = r.staf_id
         JOIN [Resep_Detail] rd ON rd.resep_id = r.resep_id
         JOIN [Obat] ob ON ob.obat_id = rd.obat_id
         OUTER APPLY (
           SELECT TOP 1 h.harga_jual
             FROM [Harga_Obat] h
            WHERE h.obat_id = ob.obat_id
              AND (h.berlaku_sampai IS NULL OR h.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY CASE WHEN h.berlaku_sampai IS NULL THEN 0 ELSE 1 END ASC, h.berlaku_dari DESC
         ) ho
        WHERE (@status IS NULL OR ISNULL(r.status_penyerahan, 'BELUM_DISERAHKAN') = @status)
          AND (@kid IS NULL OR r.kunjungan_id = TRY_CAST(@kid AS UNIQUEIDENTIFIER))
        ORDER BY CASE WHEN ISNULL(r.status_penyerahan, 'BELUM_DISERAHKAN') IN ('BELUM_DISERAHKAN', 'DISERAHKAN_SEBAGIAN') THEN 0 ELSE 1 END ASC,
                 r.tanggal DESC, r.resep_id DESC, ob.nama_generik ASC`,
      {
        limit: input.limit,
        status: input.statusPenyerahan ?? null,
        kid: input.kunjunganId ?? null
      }
    );
    return res.recordset;
  }

  async prosesPenyerahanResep(input: {
    resepId: string;
    gudangId?: string;
    stafId: string;
    kunjunganId?: string;
    items?: Array<{
      obat_id: string;
      aksi: 'SERAHKAN_PMB' | 'TEBUS_LUAR';
      qty?: number;
      qty_tebus_luar?: number;
    }>;
  }): Promise<Record<string, unknown>> {
    await this.#ensureStokColumn();
    return db.transaction(async (tx) => {
      const resepRes = await db.queryInTx<{
        resep_id: string;
        kunjungan_id: string;
        tanggal: Date | string;
        status_penyerahan: string;
      }>(
        tx,
        `SELECT resep_id, kunjungan_id, tanggal, ISNULL(status_penyerahan, 'BELUM_DISERAHKAN') AS status_penyerahan
           FROM [Resep] WITH (UPDLOCK, ROWLOCK)
          WHERE resep_id = @rid`,
        { rid: input.resepId }
      );
      const resep = resepRes.recordset[0];
      if (!resep) {
        throw ApiError.notFound('Resep tidak ditemukan');
      }

      const kunjunganId = input.kunjunganId ?? resep.kunjungan_id;

      const rootRes = await db.queryInTx<{ koreksi_dari_id: string | null }>(
        tx,
        `SELECT koreksi_dari_id FROM [Kunjungan] WHERE kunjungan_id = @kid`,
        { kid: kunjunganId }
      );
      let rootKunjunganId = kunjunganId;
      const korDari = rootRes.recordset[0]?.koreksi_dari_id;
      if (korDari) {
        const tagCheck = await db.queryInTx<{ tagihan_id: string }>(
          tx,
          `SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @k`,
          { k: kunjunganId }
        );
        if (!tagCheck.recordset[0]) {
          rootKunjunganId = korDari;
        }
      }

      const detailRes = await db.queryInTx<{
        obat_id: string;
        nama_obat: string;
        jumlah: number;
        qty_diserahkan: number;
        qty_ditebus_luar: number;
        status_penyerahan: string;
      }>(
        tx,
        `SELECT rd.obat_id,
                COALESCE(ob.nama_dagang, ob.nama_generik) AS nama_obat,
                CAST(rd.jumlah AS INT) AS jumlah,
                CAST(ISNULL(rd.qty_diserahkan, 0) AS INT) AS qty_diserahkan,
                CAST(ISNULL(rd.qty_ditebus_luar, 0) AS INT) AS qty_ditebus_luar,
                ISNULL(rd.status_penyerahan, 'BELUM_DISERAHKAN') AS status_penyerahan
           FROM [Resep_Detail] rd WITH (UPDLOCK, ROWLOCK)
           INNER JOIN [Obat] ob ON ob.obat_id = rd.obat_id
          WHERE rd.resep_id = @rid`,
        { rid: input.resepId }
      );
      const detailMap = new Map(detailRes.recordset.map((d) => [d.obat_id.toUpperCase(), d]));

      const targetItems: Array<{
        obat_id: string;
        aksi: 'SERAHKAN_PMB' | 'TEBUS_LUAR';
        qty?: number;
        qty_tebus_luar?: number;
      }> =
        input.items && input.items.length > 0
          ? input.items
          : detailRes.recordset
              .filter((d) => d.jumlah - d.qty_diserahkan - d.qty_ditebus_luar > 0)
              .map((d) => ({
                obat_id: d.obat_id,
                aksi: 'SERAHKAN_PMB' as const,
                qty: d.jumlah - d.qty_diserahkan - d.qty_ditebus_luar
              }));

      if (targetItems.length === 0) {
        throw ApiError.conflict('Seluruh item pada resep ini sudah diproses.', null, 'ERR-RSV-03');
      }

      const hasilItems: Array<Record<string, unknown>> = [];
      let adaPenambahanTagihan = false;

      // Pastikan Tagihan header ada jika akan menambah item obat PMB
      const ensureTagihan = async (): Promise<string> => {
        const tagRes = await db.queryInTx<{ tagihan_id: string; status: string }>(
          tx,
          `SELECT TOP 1 tagihan_id, status FROM [Tagihan] WITH (UPDLOCK, ROWLOCK) WHERE kunjungan_id = @kid`,
          { kid: rootKunjunganId }
        );
        if (tagRes.recordset[0]?.tagihan_id) {
          if (tagRes.recordset[0].status === 'LUNAS') {
            throw ApiError.conflict('Tagihan kunjungan sudah lunas, tidak dapat menambah item obat baru ke tagihan yang sama.');
          }
          return tagRes.recordset[0].tagihan_id;
        }
        const tid = randomUUID().toUpperCase();
        await db.queryInTx(
          tx,
          `INSERT INTO [Tagihan] (tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
           VALUES (@tid, @kid, 0, 0, 'BELUM_LUNAS', CAST(SYSDATETIME() AS DATE))`,
          { tid, kid: rootKunjunganId }
        );
        return tid;
      };

      for (const reqItem of targetItems) {
        const row = detailMap.get(reqItem.obat_id.toUpperCase());
        if (!row) {
          throw ApiError.notFound(`Obat tidak ditemukan dalam resep ini (${reqItem.obat_id}).`);
        }
        const sisaBelum = Math.max(0, row.jumlah - row.qty_diserahkan - row.qty_ditebus_luar);
        if (sisaBelum <= 0) {
          throw ApiError.conflict(
            `Obat ${row.nama_obat} pada resep ini sudah selesai diproses (${row.status_penyerahan}).`
          );
        }

        if (reqItem.aksi === 'TEBUS_LUAR') {
          const jmlLuar =
            reqItem.qty_tebus_luar !== undefined && reqItem.qty_tebus_luar > 0
              ? Math.min(reqItem.qty_tebus_luar, sisaBelum)
              : sisaBelum;

          const newDiserahkan = row.qty_diserahkan;
          const newLuar = row.qty_ditebus_luar + jmlLuar;
          let itemStatus = 'DITEBUS_LUAR';
          let sumber = 'APOTEK_LUAR';
          if (newDiserahkan > 0) {
            itemStatus = 'DISERAHKAN_SEBAGIAN';
            sumber = 'SEBAGIAN_PMB';
          }

          await db.queryInTx(
            tx,
            `UPDATE [Resep_Detail]
                SET qty_ditebus_luar = @qluar,
                    status_penyerahan = @st,
                    sumber_pemenuhan = @sumber,
                    waktu_penyerahan = COALESCE(waktu_penyerahan, SYSDATETIME()),
                    diserahkan_oleh = COALESCE(diserahkan_oleh, @sid)
              WHERE resep_id = @rid AND obat_id = @oid`,
            {
              qluar: newLuar,
              st: itemStatus,
              sumber,
              sid: input.stafId,
              rid: input.resepId,
              oid: row.obat_id
            }
          );

          row.qty_ditebus_luar = newLuar;
          row.status_penyerahan = itemStatus;
          hasilItems.push({
            obat_id: row.obat_id,
            nama_obat: row.nama_obat,
            aksi: 'TEBUS_LUAR',
            qty_diproses: jmlLuar,
            status_penyerahan: itemStatus
          });
          continue;
        }

        // SERAHKAN_PMB
        const batchesRes = await db.queryInTx<{
          batch_id: string;
          gudang_id: string;
          jumlah: number;
        }>(
          tx,
          `SELECT sb.batch_id, sb.gudang_id, sb.jumlah
             FROM [Stok_Batch] sb WITH (UPDLOCK, ROWLOCK)
             INNER JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
            WHERE bo.obat_id = @oid
              AND bo.tgl_kedaluwarsa >= CAST(SYSDATETIME() AS DATE)
              AND sb.jumlah > 0
            ORDER BY CASE WHEN @gid IS NOT NULL AND sb.gudang_id = TRY_CAST(@gid AS UNIQUEIDENTIFIER) THEN 0 ELSE 1 END ASC,
                     bo.tgl_kedaluwarsa ASC,
                     bo.tgl_masuk ASC,
                     sb.batch_id ASC`,
          { oid: row.obat_id, gid: input.gudangId ?? null }
        );
        const totalTersedia = batchesRes.recordset.reduce((acc, b) => acc + Math.max(0, Number(b.jumlah ?? 0)), 0);

        // Jika menggunakan items eksplisit & user meminta jumlah spesifik > stok tersedia, tolak dengan pesan spesifik!
        // Jika legacy call tanpa items, ambil min(sisaBelum, totalTersedia) bila > 0.
        const explicitlyRequested = input.items && input.items.length > 0;
        let qtySerah = reqItem.qty !== undefined ? reqItem.qty : sisaBelum;
        if (!explicitlyRequested && totalTersedia < qtySerah) {
          qtySerah = totalTersedia;
        }

        if (qtySerah <= 0) {
          if (explicitlyRequested) {
            throw ApiError.validation(
              `Stok ${row.nama_obat} tidak mencukupi untuk diserahkan dari PMB (tersedia: ${totalTersedia} unit). Tandai sebagai Ditebus di Apotek Luar bila stok habis.`,
              { obat_id: row.obat_id, tersedia: totalTersedia, diminta: reqItem.qty ?? sisaBelum }
            );
          }
          continue;
        }

        if (qtySerah > sisaBelum) {
          throw ApiError.validation(
            `Jumlah penyerahan ${row.nama_obat} (${qtySerah}) melebihi sisa resep (${sisaBelum}).`
          );
        }

        if (totalTersedia < qtySerah) {
          throw ApiError.validation(
            `Stok ${row.nama_obat} di PMB hanya tersedia ${totalTersedia} unit (diminta ${qtySerah} unit).`,
            { obat_id: row.obat_id, tersedia: totalTersedia, diminta: qtySerah }
          );
        }

        let sisa = qtySerah;
        for (const batch of batchesRes.recordset) {
          if (sisa <= 0) break;
          const ambil = Math.min(sisa, Number(batch.jumlah));
          if (ambil <= 0) continue;

          const upd = await db.queryInTx(
            tx,
            `UPDATE [Stok_Batch]
                SET jumlah = jumlah - @ambil
              WHERE batch_id = @bid AND gudang_id = @gid AND jumlah >= @ambil`,
            { ambil, bid: batch.batch_id, gid: batch.gudang_id }
          );
          if ((upd.rowsAffected[0] ?? 0) === 0) {
            throw ApiError.fromCode('ERR-INV-01', { obat_id: row.obat_id });
          }

          await db.queryInTx(
            tx,
            `INSERT INTO [Pengeluaran_Obat]
               (pengeluaran_id, resep_id, obat_id, batch_id, gudang_id, apoteker_staf_id, jumlah, waktu)
             VALUES
               (@pid, @rid, @oid, @bid, @gid, @sid, @ambil, SYSDATETIME())`,
            {
              pid: randomUUID().toUpperCase(),
              rid: input.resepId,
              oid: row.obat_id,
              bid: batch.batch_id,
              gid: batch.gudang_id,
              sid: input.stafId,
              ambil
            }
          );

          await db.queryInTx(
            tx,
            `INSERT INTO [Mutasi_Stok]
               (mutasi_id, batch_id, gudang_id, kunjungan_id, staf_id, jenis, jumlah, waktu, keterangan)
             VALUES
               (@mid, @bid, @gid, @kid, @sid, 'KELUAR', @ambil, SYSDATETIME(), N'Penyerahan obat resep PMB')`,
            {
              mid: randomUUID().toUpperCase(),
              bid: batch.batch_id,
              gid: batch.gudang_id,
              kid: kunjunganId,
              sid: input.stafId,
              ambil
            }
          );

          sisa -= ambil;
        }

        await db.queryInTx(
          tx,
          `UPDATE [Obat]
              SET stok_saat_ini = ISNULL((
                SELECT CAST(SUM(sb.jumlah) AS INT)
                  FROM [Stok_Batch] sb
                  INNER JOIN [Batch_Obat] bo ON bo.batch_id = sb.batch_id
                 WHERE bo.obat_id = @oid
              ), 0)
            WHERE obat_id = @oid`,
          { oid: row.obat_id }
        );

        const newDiserahkan = row.qty_diserahkan + qtySerah;
        // Jika ada sebagian yang tidak bisa dipenuhi dan user menyerahkan sebagian (atau menandai sisa luar nanti)
        let newLuar = row.qty_ditebus_luar;
        if (reqItem.qty_tebus_luar && reqItem.qty_tebus_luar > 0) {
          const maxLuar = Math.max(0, row.jumlah - newDiserahkan - newLuar);
          newLuar += Math.min(reqItem.qty_tebus_luar, maxLuar);
        }

        let itemStatus = 'DISERAHKAN_SEBAGIAN';
        let sumber = newLuar > 0 ? 'SEBAGIAN_PMB' : 'PMB';
        if (newDiserahkan >= row.jumlah) {
          itemStatus = 'SUDAH_DISERAHKAN';
          sumber = 'PMB';
        }

        await db.queryInTx(
          tx,
          `UPDATE [Resep_Detail]
              SET qty_diserahkan = @qserah,
                  qty_ditebus_luar = @qluar,
                  status_penyerahan = @st,
                  sumber_pemenuhan = @sumber,
                  waktu_penyerahan = SYSDATETIME(),
                  diserahkan_oleh = @sid
            WHERE resep_id = @rid AND obat_id = @oid`,
          {
            qserah: newDiserahkan,
            qluar: newLuar,
            st: itemStatus,
            sumber,
            sid: input.stafId,
            rid: input.resepId,
            oid: row.obat_id
          }
        );

        // Tambahkan/perbarui Tagihan_Rincian HANYA untuk qtySerah yang benar-benar diserahkan dari PMB
        const tagihanId = await ensureTagihan();
        const hrgRes = await db.queryInTx<{ harga_jual: number }>(
          tx,
          `SELECT TOP 1 harga_jual
             FROM [Harga_Obat]
            WHERE obat_id = @oid
              AND (berlaku_sampai IS NULL OR berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY CASE WHEN berlaku_sampai IS NULL THEN 0 ELSE 1 END ASC, berlaku_dari DESC`,
          { oid: row.obat_id }
        );
        const hargaSatuan = Math.round(Number(hrgRes.recordset[0]?.harga_jual ?? 0) * 100) / 100;

        const existingRincian = await db.queryInTx<{ rincian_id: string; qty: number; harga_satuan: number }>(
          tx,
          `SELECT TOP 1 rincian_id, qty, harga_satuan
             FROM [Tagihan_Rincian]
            WHERE tagihan_id = @tid AND obat_id = @oid`,
          { tid: tagihanId, oid: row.obat_id }
        );
        if (existingRincian.recordset[0]?.rincian_id) {
          const prevQty = Number(existingRincian.recordset[0].qty ?? 0);
          const hrgUsed =
            Number(existingRincian.recordset[0].harga_satuan ?? 0) > 0
              ? Number(existingRincian.recordset[0].harga_satuan)
              : hargaSatuan;
          const totalQtyObat = prevQty + qtySerah;
          const subBaru = Math.round(totalQtyObat * hrgUsed * 100) / 100;
          await db.queryInTx(
            tx,
            `UPDATE [Tagihan_Rincian]
                SET qty = @qty, harga_satuan = @hrg, subtotal = @sub
              WHERE rincian_id = @rinId`,
            {
              qty: totalQtyObat,
              hrg: hrgUsed,
              sub: subBaru,
              rinId: existingRincian.recordset[0].rincian_id
            }
          );
        } else {
          const subBaru = Math.round(qtySerah * hargaSatuan * 100) / 100;
          await db.queryInTx(
            tx,
            `INSERT INTO [Tagihan_Rincian] (rincian_id, tagihan_id, layanan_id, obat_id, paket_id, qty, harga_satuan, subtotal)
             VALUES (@rinId, @tid, NULL, @oid, NULL, @qty, @hrg, @sub)`,
            {
              rinId: randomUUID().toUpperCase(),
              tid: tagihanId,
              oid: row.obat_id,
              qty: qtySerah,
              hrg: hargaSatuan,
              sub: subBaru
            }
          );
        }
        adaPenambahanTagihan = true;

        row.qty_diserahkan = newDiserahkan;
        row.qty_ditebus_luar = newLuar;
        row.status_penyerahan = itemStatus;
        hasilItems.push({
          obat_id: row.obat_id,
          nama_obat: row.nama_obat,
          aksi: 'SERAHKAN_PMB',
          qty_diproses: qtySerah,
          qty_diserahkan_total: newDiserahkan,
          qty_ditebus_luar_total: newLuar,
          status_penyerahan: itemStatus
        });
      }

      if (adaPenambahanTagihan) {
        const tagRec = await db.queryInTx<{ tagihan_id: string }>(
          tx,
          `SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @kid`,
          { kid: rootKunjunganId }
        );
        const tid = tagRec.recordset[0]?.tagihan_id;
        if (tid) {
          await db.queryInTx(
            tx,
            `DECLARE @sumTot DECIMAL(14,2) = ISNULL((SELECT CAST(SUM(subtotal) AS DECIMAL(14,2)) FROM [Tagihan_Rincian] WHERE tagihan_id = @tid), 0);
             UPDATE [Tagihan]
                SET total_tagihan = CASE
                      WHEN (@sumTot + ISNULL(biaya_administrasi, 0) + ISNULL(biaya_tambahan, 0) - ISNULL(diskon, 0)) < total_dibayar
                      THEN total_dibayar
                      WHEN (@sumTot + ISNULL(biaya_administrasi, 0) + ISNULL(biaya_tambahan, 0) - ISNULL(diskon, 0)) < 0
                      THEN 0
                      ELSE (@sumTot + ISNULL(biaya_administrasi, 0) + ISNULL(biaya_tambahan, 0) - ISNULL(diskon, 0))
                    END,
                    status = CASE
                      WHEN total_dibayar >= (@sumTot + ISNULL(biaya_administrasi, 0) + ISNULL(biaya_tambahan, 0) - ISNULL(diskon, 0))
                           AND (@sumTot + ISNULL(biaya_administrasi, 0) + ISNULL(biaya_tambahan, 0) - ISNULL(diskon, 0)) > 0
                      THEN 'LUNAS'
                      ELSE 'BELUM_LUNAS'
                    END
              WHERE tagihan_id = @tid`,
            { tid }
          );
        }
      }

      // Hitung ulang status penyerahan induk Resep dari seluruh item Resep_Detail
      const allDetails = Array.from(detailMap.values());
      const allBelum = allDetails.every((d) => d.status_penyerahan === 'BELUM_DISERAHKAN');
      const allSudah = allDetails.every((d) => d.status_penyerahan === 'SUDAH_DISERAHKAN');
      const allLuar = allDetails.every((d) => d.status_penyerahan === 'DITEBUS_LUAR');

      const parentStatusPenyerahan = allBelum
        ? 'BELUM_DISERAHKAN'
        : allSudah
        ? 'SUDAH_DISERAHKAN'
        : allLuar
        ? 'DITEBUS_LUAR'
        : 'DISERAHKAN_SEBAGIAN';
      const parentLegacyStatus =
        parentStatusPenyerahan === 'SUDAH_DISERAHKAN'
          ? 'DISERAHKAN'
          : parentStatusPenyerahan === 'DITEBUS_LUAR'
          ? 'DITEBUS_LUAR'
          : parentStatusPenyerahan === 'DISERAHKAN_SEBAGIAN'
          ? 'SEBAGIAN'
          : 'MENUNGGU_PENYERAHAN';

      await db.queryInTx(
        tx,
        `UPDATE [Resep]
            SET status_penyerahan = @sp,
                status = @st
          WHERE resep_id = @rid`,
        { sp: parentStatusPenyerahan, st: parentLegacyStatus, rid: input.resepId }
      );

      return {
        resep_id: input.resepId,
        kunjungan_id: kunjunganId,
        status_penyerahan: parentStatusPenyerahan,
        status: parentLegacyStatus,
        items: hasilItems,
        kode_hasil: 0
      };
    });
  }
}

export default InventarisRepository;
