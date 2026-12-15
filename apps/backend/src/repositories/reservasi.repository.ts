import { randomUUID } from 'node:crypto';
import ApiError from '../errors/ApiError';
import db from '../db/pool';

const JADWAL_COLUMNS = [
  'tanggal',
  'jam_mulai',
  'jam_selesai',
  'kuota_maks',
  'durasi_per_pasien',
  'aktif'
] as const;

export class ReservasiRepository {
  async list(
    limit: number,
    tanggal: string | null,
    page: number,
    filters?: { status?: string | null; layananId?: string | null; search?: string | null }
  ): Promise<{ data: Record<string, unknown>[]; total: number }> {
    const offset = (Math.max(1, page) - 1) * limit;
    const status = filters?.status && filters.status !== 'SEMUA' ? filters.status : null;
    const layananId = filters?.layananId && filters.layananId !== 'SEMUA' ? filters.layananId : null;
    const term = filters?.search?.trim() ? `%${filters.search.trim()}%` : null;

    const whereSql = `WHERE (@tanggal IS NULL OR CAST(j.tanggal AS VARCHAR(10)) = @tanggal)
          AND (@status IS NULL OR r.status = @status)
          AND (@layananId IS NULL OR CAST(r.layanan_id AS VARCHAR(40)) = @layananId)
          AND (
            @term IS NULL
            OR p.nama LIKE @term
            OR RTRIM(p.nik) LIKE @term
            OR p.no_rm LIKE @term
            OR ('A' + RIGHT('000' + CAST(ISNULL(r.nomor_antrean, 0) AS VARCHAR(10)), 3)) LIKE @term
          )`;

    const [rows, countRes] = await Promise.all([
      db.query<Record<string, unknown>>(
        `SELECT r.reservasi_id, r.pasien_id, p.no_rm, p.nama AS nama_pasien, RTRIM(p.nik) AS nik_pasien,
                p.jenis_kelamin, p.tgl_lahir, p.alamat, p.no_telepon, r.jadwal_id,
                r.layanan_id, l.nama AS nama_layanan,
                r.nomor_antrean, CONVERT(VARCHAR(5), r.estimasi_jam, 108) AS estimasi_jam,
                CONVERT(VARCHAR(5), j.jam_mulai, 108) AS jam_mulai,
                CONVERT(VARCHAR(5), j.jam_selesai, 108) AS jam_selesai,
                j.kuota_maks,
                r.status, r.metode_daftar, j.tanggal, r.tanggal_antrean,
                r.alasan_batal, r.dibatalkan_at, r.updated_at
           FROM [Reservasi] r
           JOIN [Pasien] p ON p.pasien_id = r.pasien_id
           JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
           LEFT JOIN [Layanan_Medis] l ON l.layanan_id = r.layanan_id
          ${whereSql}
          ORDER BY j.tanggal DESC, r.nomor_antrean ASC
          OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
        { limit, tanggal, offset, status, layananId, term }
      ),
      db.query<{ total: number }>(
        `SELECT COUNT(*) AS total FROM [Reservasi] r
           JOIN [Pasien] p ON p.pasien_id = r.pasien_id
           JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
          ${whereSql}`,
        { tanggal, status, layananId, term }
      )
    ]);
    return { data: rows.recordset, total: Number(countRes.recordset[0]?.total ?? 0) };
  }

  async findJadwal(jadwalId: string): Promise<{ jam_mulai: string } | undefined> {
    const result = await db.query<{ jam_mulai: string }>(
      `SELECT jam_mulai FROM [Jadwal_Praktik] WHERE jadwal_id = @id AND aktif = 1`,
      { id: jadwalId }
    );
    return result.recordset[0];
  }

  async reschedule(
    id: string,
    input: { jadwalId: string; nomor?: number; jam?: string; alasan?: string; stafId?: string | null }
  ): Promise<Record<string, unknown> | undefined> {
    try {
      return await db.transaction(async (tx) => {
        const curRes = await db.queryInTx<{
          reservasi_id: string;
          pasien_id: string;
          jadwal_id: string;
          status: string;
          tanggal_antrean: Date | string;
          nomor_antrean: number | null;
        }>(
          tx,
          `SELECT reservasi_id, pasien_id, jadwal_id, status, tanggal_antrean, nomor_antrean
             FROM [Reservasi] WITH (UPDLOCK, HOLDLOCK)
            WHERE reservasi_id = @id`,
          { id }
        );
        const current = curRes.recordset[0];
        if (!current) {
          return undefined;
        }
        if (current.status === 'BATAL' || current.status === 'SELESAI') {
          throw ApiError.conflict(
            'Antrean yang sudah selesai atau dibatalkan tidak dapat dijadwalkan ulang.',
            { status: current.status },
            'ERR-RSV-03'
          );
        }
        if (current.jadwal_id.toUpperCase() === input.jadwalId.toUpperCase()) {
          throw ApiError.badRequest('Pilih tanggal atau sesi tujuan yang berbeda dari jadwal saat ini.');
        }

        const destRes = await db.queryInTx<{
          jadwal_id: string;
          tanggal: string;
          jam_mulai: string;
          jam_selesai: string;
          kuota_maks: number;
          durasi_per_pasien: number;
        }>(
          tx,
          `SELECT jadwal_id,
                  CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                  CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                  CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                  kuota_maks,
                  ISNULL(durasi_per_pasien, 20) AS durasi_per_pasien
             FROM [Jadwal_Praktik] WITH (UPDLOCK, HOLDLOCK)
            WHERE jadwal_id = @jid AND aktif = 1`,
          { jid: input.jadwalId }
        );
        const dest = destRes.recordset[0];
        if (!dest) {
          throw ApiError.notFound('Jadwal tujuan tidak ditemukan atau tidak aktif');
        }

        // Cek bentrok reservasi aktif pasien pada sesi tujuan
        const dupRes = await db.queryInTx<{
          reservasi_id: string;
          nomor_antrean: number | null;
          status: string;
          tanggal_antrean: string;
          jam_mulai: string;
          jam_selesai: string;
        }>(
          tx,
          `SELECT TOP 1
                  r.reservasi_id,
                  r.nomor_antrean,
                  r.status,
                  CONVERT(VARCHAR(10), j.tanggal, 23) AS tanggal_antrean,
                  LEFT(CONVERT(VARCHAR(8), j.jam_mulai, 108), 5) AS jam_mulai,
                  LEFT(CONVERT(VARCHAR(8), j.jam_selesai, 108), 5) AS jam_selesai
             FROM [Reservasi] r WITH (UPDLOCK, HOLDLOCK)
             JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
            WHERE r.pasien_id = @pid
              AND r.reservasi_id <> @id
              AND r.status IN ('MENUNGGU', 'DIPANGGIL', 'DILAYANI')
              AND (
                r.jadwal_id = @jid
                OR (
                  CAST(j.tanggal AS DATE) = CAST(@tgl AS DATE)
                  AND CONVERT(VARCHAR(8), j.jam_mulai, 108) = @jamMulai
                  AND CONVERT(VARCHAR(8), j.jam_selesai, 108) = @jamSelesai
                )
              )`,
          {
            pid: current.pasien_id,
            id,
            jid: dest.jadwal_id,
            tgl: dest.tanggal,
            jamMulai: dest.jam_mulai,
            jamSelesai: dest.jam_selesai
          }
        );
        if (dupRes.recordset[0]) {
          throw ApiError.conflict(
            'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
            { existing_reservasi: dupRes.recordset[0] },
            'ERR-RSV-04'
          );
        }

        // Cek kuota tujuan masih tersedia
        const countRes = await db.queryInTx<{ jml: number }>(
          tx,
          `SELECT COUNT(*) AS jml
             FROM [Reservasi] WITH (UPDLOCK, HOLDLOCK)
            WHERE jadwal_id = @jid
              AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
          { jid: dest.jadwal_id }
        );
        const terisi = Number(countRes.recordset[0]?.jml ?? 0);
        if (terisi >= Number(dest.kuota_maks ?? 0)) {
          throw ApiError.fromCode('ERR-RSV-01', { kuota_maks: dest.kuota_maks, terisi });
        }

        // Alokasikan nomor antrean baru untuk tanggal tujuan (menghindari tabrakan UX_Reservasi_nomor_per_tanggal)
        let nomorBaru = input.nomor ?? null;
        if (nomorBaru === null) {
          const cntUpdate = await db.queryInTx<{ nomor_terakhir: number }>(
            tx,
            `UPDATE dbo.[Antrean_Counter] WITH (UPDLOCK, HOLDLOCK)
                SET nomor_terakhir = nomor_terakhir + 1
             OUTPUT INSERTED.nomor_terakhir
              WHERE tanggal = CAST(@tgl AS DATE)`,
            { tgl: dest.tanggal }
          );
          if (cntUpdate.recordset[0]?.nomor_terakhir !== undefined) {
            nomorBaru = Number(cntUpdate.recordset[0].nomor_terakhir);
          } else {
            const maxExisting = await db.queryInTx<{ max_no: number }>(
              tx,
              `SELECT ISNULL(MAX(nomor_antrean), 0) AS max_no
                 FROM [Reservasi]
                WHERE tanggal_antrean = CAST(@tgl AS DATE) AND status <> 'BATAL'`,
              { tgl: dest.tanggal }
            );
            nomorBaru = Number(maxExisting.recordset[0]?.max_no ?? 0) + 1;
            await db.queryInTx(
              tx,
              `INSERT INTO dbo.[Antrean_Counter] (tanggal, nomor_terakhir) VALUES (CAST(@tgl AS DATE), @no)`,
              { tgl: dest.tanggal, no: nomorBaru }
            );
          }
        }

        const offsetMenit = terisi * Number(dest.durasi_per_pasien || 20);
        const updRes = await db.queryInTx<Record<string, unknown>>(
          tx,
          `UPDATE [Reservasi]
              SET jadwal_id = @jadwal_id,
                  tanggal_antrean = CAST(@tgl AS DATE),
                  nomor_antrean = @nomor,
                  estimasi_jam = CASE WHEN @jam IS NOT NULL THEN CAST(@jam AS TIME(0))
                                      ELSE DATEADD(MINUTE, @offset, CAST(@jamMulai AS TIME(0))) END,
                  status = 'MENUNGGU',
                  updated_at = SYSDATETIME()
            OUTPUT INSERTED.*
            WHERE reservasi_id = @id`,
          {
            id,
            jadwal_id: dest.jadwal_id,
            tgl: dest.tanggal,
            nomor: nomorBaru,
            jam: input.jam ?? null,
            offset: offsetMenit,
            jamMulai: dest.jam_mulai
          }
        );

        await db.queryInTx(
          tx,
          `INSERT INTO [Reservasi_Riwayat]
             (riwayat_id, reservasi_id, pasien_id, aksi, jadwal_lama_id, jadwal_baru_id,
              tanggal_lama, tanggal_baru, status_lama, status_baru, alasan, staf_id, waktu)
           VALUES
             (@rwid, @rid, @pid, 'JADWALKAN_ULANG', @jlama, @jbaru,
              CAST(@tlama AS DATE), CAST(@tbaru AS DATE), @slama, 'MENUNGGU', @alasan, @stafId, SYSDATETIME())`,
          {
            rwid: randomUUID().toUpperCase(),
            rid: id,
            pid: current.pasien_id,
            jlama: current.jadwal_id,
            jbaru: dest.jadwal_id,
            tlama: current.tanggal_antrean,
            tbaru: dest.tanggal,
            slama: current.status,
            alasan: input.alasan ?? 'Dijadwalkan ulang oleh admin/loket',
            stafId: input.stafId ?? null
          }
        );

        return updRes.recordset[0];
      });
    } catch (err: unknown) {
      const sqlNum = (err as { number?: number; originalError?: { number?: number } })?.number ??
        (err as { originalError?: { number?: number } })?.originalError?.number;
      if (sqlNum === 2601 || sqlNum === 2627) {
        throw ApiError.conflict(
          'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
          null,
          'ERR-RSV-04'
        );
      }
      throw err;
    }
  }

  async cancel(
    id: string,
    opts?: { alasan?: string; stafId?: string | null }
  ): Promise<Record<string, unknown> | undefined> {
    return db.transaction(async (tx) => {
      const curRes = await db.queryInTx<{
        reservasi_id: string;
        pasien_id: string;
        jadwal_id: string;
        tanggal_antrean: Date | string;
        status: string;
      }>(
        tx,
        `SELECT reservasi_id, pasien_id, jadwal_id, tanggal_antrean, status
           FROM [Reservasi] WITH (UPDLOCK, ROWLOCK)
          WHERE reservasi_id = @id`,
        { id }
      );
      const current = curRes.recordset[0];
      if (!current) {
        return undefined;
      }
      if (current.status === 'BATAL') {
        throw ApiError.conflict('Antrean ini sudah dibatalkan sebelumnya.', { status: 'BATAL' }, 'ERR-RSV-03');
      }
      if (current.status === 'SELESAI') {
        throw ApiError.conflict('Antrean yang sudah selesai tidak dapat dibatalkan.', { status: 'SELESAI' }, 'ERR-RSV-03');
      }

      const result = await db.queryInTx<Record<string, unknown>>(
        tx,
        `UPDATE [Reservasi]
            SET status = 'BATAL',
                alasan_batal = COALESCE(@alasan, alasan_batal),
                dibatalkan_oleh = COALESCE(@stafId, dibatalkan_oleh),
                dibatalkan_at = SYSDATETIME(),
                updated_at = SYSDATETIME()
          OUTPUT INSERTED.*
          WHERE reservasi_id = @id`,
        {
          id,
          alasan: opts?.alasan ?? 'Dibatalkan oleh admin/loket',
          stafId: opts?.stafId ?? null
        }
      );

      await db.queryInTx(
        tx,
        `INSERT INTO [Reservasi_Riwayat]
           (riwayat_id, reservasi_id, pasien_id, aksi, jadwal_lama_id, jadwal_baru_id,
            tanggal_lama, tanggal_baru, status_lama, status_baru, alasan, staf_id, waktu)
         VALUES
           (@rwid, @rid, @pid, 'DIBATALKAN', @jid, NULL,
            CAST(@tgl AS DATE), NULL, @slama, 'BATAL', @alasan, @stafId, SYSDATETIME())`,
        {
          rwid: randomUUID().toUpperCase(),
          rid: id,
          pid: current.pasien_id,
          jid: current.jadwal_id,
          tgl: current.tanggal_antrean,
          slama: current.status,
          alasan: opts?.alasan ?? 'Dibatalkan oleh admin/loket',
          stafId: opts?.stafId ?? null
        }
      );

      return result.recordset[0];
    });
  }

  async updateStatus(id: string, status: string): Promise<Record<string, unknown> | undefined> {
    const result = await db.query<Record<string, unknown>>(
      `UPDATE [Reservasi] SET status = @status OUTPUT INSERTED.* WHERE reservasi_id = @id`,
      { id, status }
    );
    const updated = result.recordset[0];
    if (updated && status === 'SELESAI') {
      try {
        await db.query(
          `DECLARE @pid UNIQUEIDENTIFIER = (SELECT TOP 1 pasien_id FROM [Reservasi] WHERE reservasi_id = @id);
           DECLARE @lid UNIQUEIDENTIFIER = (SELECT TOP 1 layanan_id FROM [Reservasi] WHERE reservasi_id = @id);
           DECLARE @jid UNIQUEIDENTIFIER = (SELECT TOP 1 jadwal_id FROM [Reservasi] WHERE reservasi_id = @id);
           DECLARE @tglSesi DATE = COALESCE(
             (SELECT TOP 1 COALESCE(j.tanggal, r.tanggal_antrean)
                FROM [Reservasi] r
                LEFT JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
               WHERE r.reservasi_id = @id),
             CAST(SWITCHOFFSET(SYSDATETIMEOFFSET(), '+07:00') AS DATE)
           );
           IF @pid IS NOT NULL
           BEGIN
             DECLARE @kid UNIQUEIDENTIFIER = (
               SELECT TOP 1 kunjungan_id FROM [Kunjungan]
                WHERE reservasi_id = @id AND status != 'BATAL'
                ORDER BY tgl_masuk DESC
             );
             IF @kid IS NULL
             BEGIN
               SET @kid = (
                 SELECT TOP 1 kunjungan_id FROM [Kunjungan]
                  WHERE pasien_id = @pid AND status != 'BATAL'
                  ORDER BY tgl_masuk DESC
               );
             END
             IF @kid IS NULL
             BEGIN
               DECLARE @uid UNIQUEIDENTIFIER = (SELECT TOP 1 unit_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jid);
               IF @uid IS NULL SET @uid = (SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1);
               DECLARE @sid UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jid);
               IF @sid IS NULL SET @sid = (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1);
               DECLARE @penid UNIQUEIDENTIFIER = (SELECT TOP 1 penjamin_id FROM [Penjamin] WHERE aktif = 1 ORDER BY CASE WHEN jenis = 'MANDIRI' THEN 0 ELSE 1 END, nama ASC);
               IF @uid IS NOT NULL AND @sid IS NOT NULL AND @penid IS NOT NULL
               BEGIN
                 DECLARE @kOut TABLE (kunjungan_id UNIQUEIDENTIFIER);
                 INSERT INTO [Kunjungan] (pasien_id, reservasi_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, status, tgl_masuk)
                 OUTPUT INSERTED.kunjungan_id INTO @kOut
                 VALUES (@pid, @id, @uid, @sid, @penid, 'RAWAT_JALAN', 'SELESAI', @tglSesi);
                 SELECT TOP 1 @kid = kunjungan_id FROM @kOut;
               END
             END
             ELSE
             BEGIN
               UPDATE [Kunjungan] SET status = 'SELESAI', reservasi_id = COALESCE(reservasi_id, @id) WHERE kunjungan_id = @kid;
             END

             IF @kid IS NOT NULL AND @lid IS NOT NULL
             BEGIN
               DECLARE @tid UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @kid);
               IF @tid IS NULL
               BEGIN
                 DECLARE @tOut TABLE (tagihan_id UNIQUEIDENTIFIER);
                 INSERT INTO [Tagihan] (kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
                 OUTPUT INSERTED.tagihan_id INTO @tOut
                 VALUES (@kid, 0, 0, 'BELUM_LUNAS', @tglSesi);
                 SELECT TOP 1 @tid = tagihan_id FROM @tOut;
               END
               IF @tid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [Tagihan_Rincian] WHERE tagihan_id = @tid AND layanan_id = @lid)
               BEGIN
                 DECLARE @hrg DECIMAL(18,2) = ISNULL((
                   SELECT TOP 1 harga FROM [Harga_Layanan]
                    WHERE layanan_id = @lid
                      AND (berlaku_sampai IS NULL OR berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                    ORDER BY berlaku_dari DESC
                 ), 0);
                 INSERT INTO [Tagihan_Rincian] (tagihan_id, layanan_id, obat_id, paket_id, qty, harga_satuan, subtotal)
                 VALUES (@tid, @lid, NULL, NULL, 1, @hrg, @hrg);
                 DECLARE @tot DECIMAL(18,2) = ISNULL((SELECT SUM(subtotal) FROM [Tagihan_Rincian] WHERE tagihan_id = @tid), 0);
                 UPDATE [Tagihan]
                    SET total_tagihan = @tot,
                        status = CASE WHEN total_dibayar >= @tot AND @tot > 0 THEN 'LUNAS' ELSE 'BELUM_LUNAS' END
                  WHERE tagihan_id = @tid;
               END
             END
           END`,
          { id }
        );
      } catch {
        // Abaikan jika sinkronisasi tagihan otomatis gagal
      }
    }
    return updated;
  }

  async listJadwal(limit: number, tanggal: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit) j.jadwal_id, j.staf_id, j.unit_id, j.ruangan_id, j.tanggal,
              CONVERT(VARCHAR(5), j.jam_mulai, 108) AS jam_mulai,
              CONVERT(VARCHAR(5), j.jam_selesai, 108) AS jam_selesai,
              j.kuota_maks, j.durasi_per_pasien, j.aktif,
              s.nama AS staf_nama, u.nama AS unit_nama, r.nama AS ruangan_nama
         FROM [Jadwal_Praktik] j
         LEFT JOIN [Staf] s ON s.staf_id = j.staf_id
         LEFT JOIN [Unit_Pelayanan] u ON u.unit_id = j.unit_id
         LEFT JOIN [Ruangan] r ON r.ruangan_id = j.ruangan_id
        WHERE (@tanggal IS NULL OR CAST(j.tanggal AS VARCHAR(10)) = @tanggal)
        ORDER BY j.tanggal ASC, j.jam_mulai ASC`,
      { limit, tanggal }
    );
    return result.recordset;
  }

  async findDefaultJadwalRefs(): Promise<{
    staf_id?: string;
    unit_id?: string;
    ruangan_id?: string;
  }> {
    const result = await db.query<{ staf_id?: string; unit_id?: string; ruangan_id?: string }>(
      `SELECT
         (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1) AS staf_id,
         (SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1) AS unit_id,
         (SELECT TOP 1 ruangan_id FROM [Ruangan] WHERE status = 'AKTIF') AS ruangan_id`
    );
    return result.recordset[0] ?? {};
  }

  async createJadwal(input: {
    stafId: string;
    unitId: string;
    ruanganId: string;
    tanggal: string;
    jamMulai: string;
    jamSelesai: string;
    kuotaMaks: number;
    durasi: number;
  }): Promise<Record<string, unknown> | undefined> {
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO [Jadwal_Praktik]
         (staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif)
       OUTPUT INSERTED.*
       VALUES (@staf_id, @unit_id, @ruangan_id, @tanggal, @jam_mulai, @jam_selesai, @kuota_maks, @durasi, 1)`,
      {
        staf_id: input.stafId,
        unit_id: input.unitId,
        ruangan_id: input.ruanganId,
        tanggal: input.tanggal,
        jam_mulai: input.jamMulai,
        jam_selesai: input.jamSelesai,
        kuota_maks: input.kuotaMaks,
        durasi: input.durasi
      }
    );
    return result.recordset[0];
  }

  async updateJadwal(
    id: string,
    values: Record<string, unknown>
  ): Promise<Record<string, unknown> | undefined> {
    const keys = Object.keys(values);
    for (const key of keys) {
      if (!JADWAL_COLUMNS.includes(key as (typeof JADWAL_COLUMNS)[number])) {
        throw new Error(`Kolom jadwal tidak valid: ${key}`);
      }
    }
    const assignments = keys.map((key) => `${key} = @${key}`).join(', ');
    const result = await db.query<Record<string, unknown>>(
      `UPDATE [Jadwal_Praktik] SET ${assignments} OUTPUT INSERTED.* WHERE jadwal_id = @id`,
      { ...values, id }
    );
    return result.recordset[0];
  }

  async countReservasiAktif(jadwalId: string): Promise<number> {
    const result = await db.query<{ total: number }>(
      `SELECT COUNT(*) AS total FROM [Reservasi]
        WHERE jadwal_id = @id AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
      { id: jadwalId }
    );
    return Number(result.recordset[0]?.total) || 0;
  }

  async findJadwalById(
    jadwalId: string
  ): Promise<{ jam_mulai: string; jam_selesai: string; kuota_maks: number } | undefined> {
    const result = await db.query<{ jam_mulai: string; jam_selesai: string; kuota_maks: number }>(
      `SELECT CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
              CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
              kuota_maks
         FROM [Jadwal_Praktik]
        WHERE jadwal_id = @id`,
      { id: jadwalId }
    );
    return result.recordset[0];
  }
}

export default ReservasiRepository;
