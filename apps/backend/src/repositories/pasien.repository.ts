import { randomUUID } from 'node:crypto';
import ApiError from '../errors/ApiError';
import db from '../db/pool';

const ALERGI_COLUMNS = ['kategori', 'nama', 'keterangan', 'aktif'] as const;

export interface WalkInInput {
  nik: string;
  nama: string;
  jenis_kelamin: string;
  tgl_lahir: string;
  tempat_lahir: string;
  alamat: string;
  no_telepon: string;
  gol_darah: string;
  status_pernikahan: string;
  pekerjaan: string;
  email?: string;
}

export interface AlergiInput {
  obat_id?: string;
  kategori: string;
  nama: string;
  keterangan?: string;
}

export class PasienRepository {
  async searchIdentitas(limit: number, term: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit) pasien_id, no_rm, RTRIM(nik) AS nik, nama, jenis_kelamin,
              CONVERT(VARCHAR(10), tgl_lahir, 23) AS tgl_lahir,
              tempat_lahir, no_telepon, alamat, email,
              ISNULL(jenis_pembayaran, 'MANDIRI') AS jenis_pembayaran
         FROM [Pasien]
        WHERE @term IS NULL OR nama LIKE @term OR nik LIKE @term OR no_rm LIKE @term
        ORDER BY nama ASC`,
      { limit, term }
    );
    return result.recordset;
  }

  async findByNik(nik: string): Promise<string | null> {
    const result = await db.query<{ pasien_id: string }>(
      `SELECT TOP 1 pasien_id FROM [Pasien] WHERE nik = @nik`,
      { nik }
    );
    return result.recordset[0]?.pasien_id ?? null;
  }

  async createPasien(body: WalkInInput): Promise<string | null> {
    const rawJk = (body.jenis_kelamin || '').trim().toUpperCase();
    const jk = rawJk === 'L' || rawJk.startsWith('LAKI') ? 'L' : 'P';
    const result = await db.query<{ pasien_id: string }>(
      `INSERT INTO [Pasien]
         (no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat, no_telepon,
          gol_darah, status_pernikahan, pekerjaan, email)
       OUTPUT INSERTED.pasien_id
       VALUES (RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
               @nik, @nama, @jenis_kelamin, @tgl_lahir, @tempat_lahir, @alamat, @no_telepon,
               @gol_darah, @status_pernikahan, @pekerjaan, @email)`,
      {
        nik: body.nik.trim(),
        nama: body.nama.trim(),
        jenis_kelamin: jk,
        tgl_lahir: body.tgl_lahir,
        tempat_lahir: body.tempat_lahir,
        alamat: body.alamat,
        no_telepon: body.no_telepon.trim().slice(0, 16),
        gol_darah: body.gol_darah,
        status_pernikahan: body.status_pernikahan,
        pekerjaan: body.pekerjaan,
        email: body.email ?? null
      }
    );
    return result.recordset[0]?.pasien_id ?? null;
  }

  async syncPasienIdentitas(pasienId: string, body: WalkInInput): Promise<void> {
    const rawJk = (body.jenis_kelamin || '').trim().toUpperCase();
    if (!rawJk) return;
    const jk = rawJk === 'L' || rawJk.startsWith('LAKI') ? 'L' : 'P';
    await db.query(
      `UPDATE [Pasien]
          SET jenis_kelamin = @jk,
              email = COALESCE(@email, email)
        WHERE pasien_id = @id`,
      { id: pasienId, jk, email: body.email ?? null }
    );
  }

  async findDokterAktif(): Promise<string | null> {
    const result = await db.query<{ staf_id: string }>(
      `SELECT TOP 1 s.staf_id
         FROM [Staf] s
         JOIN [Profesi] pr ON pr.profesi_id = s.profesi_id
        WHERE s.aktif = 1 AND pr.kode LIKE 'DOKTER%'
        ORDER BY s.nama ASC`
    );
    return result.recordset[0]?.staf_id ?? null;
  }

  async findPenjaminPertama(): Promise<string | null> {
    const result = await db.query<{ penjamin_id: string }>(
      `SELECT TOP 1 penjamin_id FROM [Penjamin] ORDER BY nama ASC`
    );
    return result.recordset[0]?.penjamin_id ?? null;
  }

  async createKunjungan(input: {
    pasienId: string;
    unitId: string;
    dpjpId: string;
    penjaminId: string;
    jenis: string;
  }): Promise<string | null> {
    const result = await db.query<{ kunjungan_id: string }>(
      `INSERT INTO [Kunjungan]
         (pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, tgl_masuk, status)
       OUTPUT INSERTED.kunjungan_id
       VALUES (@pasien_id, @unit_id, @dpjp_staf_id, @penjamin_id, @jenis, SYSDATETIME(), 'MENUNGGU')`,
      {
        pasien_id: input.pasienId,
        unit_id: input.unitId,
        dpjp_staf_id: input.dpjpId,
        penjamin_id: input.penjaminId,
        jenis: input.jenis
      }
    );
    return result.recordset[0]?.kunjungan_id ?? null;
  }

  async cekReservasiAktifUntukWalkIn(pasienId: string, jadwalId?: string): Promise<void> {
    const targetRes = jadwalId
      ? await db.query<{
          jadwal_id: string;
          tanggal: string;
          jam_mulai: string;
          jam_selesai: string;
          kuota_maks: number;
        }>(
          `SELECT TOP 1 jadwal_id,
                  CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                  CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                  CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                  kuota_maks
             FROM [Jadwal_Praktik] WHERE jadwal_id = @jid AND aktif = 1`,
          { jid: jadwalId }
        )
      : await db.query<{
          jadwal_id: string;
          tanggal: string;
          jam_mulai: string;
          jam_selesai: string;
          kuota_maks: number;
        }>(
          `SELECT TOP 1 jadwal_id,
                  CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                  CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                  CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                  kuota_maks
             FROM [Jadwal_Praktik]
            WHERE aktif = 1 AND tanggal >= CAST(SYSDATETIME() AS DATE)
            ORDER BY tanggal ASC, jam_mulai ASC`
        );

    const jadwal = targetRes.recordset[0];
    if (!jadwal) return;

    const dupRes = await db.query<Record<string, unknown>>(
      `SELECT TOP 1
              r.reservasi_id,
              r.nomor_antrean,
              r.status,
              CONVERT(VARCHAR(10), j.tanggal, 23) AS tanggal_antrean,
              LEFT(CONVERT(VARCHAR(8), j.jam_mulai, 108), 5) AS jam_mulai,
              LEFT(CONVERT(VARCHAR(8), j.jam_selesai, 108), 5) AS jam_selesai,
              l.nama AS layanan_nama
         FROM [Reservasi] r
         JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
         LEFT JOIN [Layanan_Medis] l ON l.layanan_id = r.layanan_id
        WHERE r.pasien_id = @pid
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
        pid: pasienId,
        jid: jadwal.jadwal_id,
        tgl: jadwal.tanggal,
        jamMulai: jadwal.jam_mulai,
        jamSelesai: jadwal.jam_selesai
      }
    );
    if (dupRes.recordset[0]) {
      throw ApiError.conflict(
        'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
        { existing_reservasi: dupRes.recordset[0] },
        'ERR-RSV-04'
      );
    }

    const cntRes = await db.query<{ jml: number }>(
      `SELECT COUNT(*) AS jml FROM [Reservasi] WHERE jadwal_id = @jid AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
      { jid: jadwal.jadwal_id }
    );
    if (Number(cntRes.recordset[0]?.jml ?? 0) >= Number(jadwal.kuota_maks ?? 0)) {
      throw ApiError.fromCode('ERR-RSV-01');
    }
  }

  async syncWalkInReservasiDanTagihan(input: {
    pasienId: string;
    kunjunganId: string;
    layananId?: string;
    jadwalId?: string;
  }): Promise<{ nomor_antrean?: number }> {
    let nomorAntrean: number | undefined;
    try {
      const targetJadwalRes = input.jadwalId
        ? await db.query<{ jadwal_id: string; tanggal: string; jam_mulai: string; jam_selesai: string; durasi_per_pasien: number; kuota_maks: number }>(
            `SELECT TOP 1 jadwal_id,
                    CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                    CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                    CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                    ISNULL(durasi_per_pasien, 20) AS durasi_per_pasien,
                    kuota_maks
               FROM [Jadwal_Praktik] WHERE jadwal_id = @jid AND aktif = 1`,
            { jid: input.jadwalId }
          )
        : await db.query<{ jadwal_id: string; tanggal: string; jam_mulai: string; jam_selesai: string; durasi_per_pasien: number; kuota_maks: number }>(
            `SELECT TOP 1 jadwal_id,
                    CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                    CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                    CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                    ISNULL(durasi_per_pasien, 20) AS durasi_per_pasien,
                    kuota_maks
               FROM [Jadwal_Praktik]
              WHERE aktif = 1 AND tanggal >= CAST(SYSDATETIME() AS DATE)
              ORDER BY tanggal ASC, jam_mulai ASC`
          );

      const jadwal = targetJadwalRes.recordset[0];
      let targetLayananId = input.layananId ?? null;
      if (!targetLayananId) {
        const layRes = await db.query<{ layanan_id: string }>(
          `SELECT TOP 1 layanan_id FROM [Layanan_Medis] WHERE aktif = 1 ORDER BY nama ASC`
        );
        targetLayananId = layRes.recordset[0]?.layanan_id ?? null;
      }

      if (jadwal?.jadwal_id && targetLayananId) {
        const createdRsv = await db.transaction(async (tx) => {
          await db.queryInTx(
            tx,
            `SELECT jadwal_id FROM [Jadwal_Praktik] WITH (UPDLOCK, HOLDLOCK) WHERE jadwal_id = @jid`,
            { jid: jadwal.jadwal_id }
          );

          const dupRes = await db.queryInTx<Record<string, unknown>>(
            tx,
            `SELECT TOP 1
                    r.reservasi_id, r.nomor_antrean, r.status,
                    CONVERT(VARCHAR(10), j.tanggal, 23) AS tanggal_antrean,
                    LEFT(CONVERT(VARCHAR(8), j.jam_mulai, 108), 5) AS jam_mulai,
                    LEFT(CONVERT(VARCHAR(8), j.jam_selesai, 108), 5) AS jam_selesai
               FROM [Reservasi] r WITH (UPDLOCK, HOLDLOCK)
               JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
              WHERE r.pasien_id = @pid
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
              pid: input.pasienId,
              jid: jadwal.jadwal_id,
              tgl: jadwal.tanggal,
              jamMulai: jadwal.jam_mulai,
              jamSelesai: jadwal.jam_selesai
            }
          );
          if (dupRes.recordset[0]) {
            throw ApiError.conflict(
              'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
              { existing_reservasi: dupRes.recordset[0] },
              'ERR-RSV-04'
            );
          }

          const cntRes = await db.queryInTx<{ jml: number }>(
            tx,
            `SELECT COUNT(*) AS jml FROM [Reservasi] WITH (UPDLOCK, HOLDLOCK)
              WHERE jadwal_id = @jid AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
            { jid: jadwal.jadwal_id }
          );
          const terisi = Number(cntRes.recordset[0]?.jml ?? 0);
          if (terisi >= Number(jadwal.kuota_maks ?? 0)) {
            throw ApiError.fromCode('ERR-RSV-01');
          }

          const offset = terisi * (jadwal.durasi_per_pasien || 20);
          const rsvOut = await db.queryInTx<{ reservasi_id: string }>(
            tx,
            `INSERT INTO [Reservasi]
               (pasien_id, jadwal_id, layanan_id, estimasi_jam, status, metode_daftar, tanggal_antrean)
             OUTPUT INSERTED.reservasi_id
             VALUES (@pid, @jid, @lid,
                     DATEADD(MINUTE, @offset, CAST(@jam AS TIME(0))), 'MENUNGGU', 'MANUAL_ADMIN', CAST(@tgl AS DATE));`,
            {
              pid: input.pasienId,
              jid: jadwal.jadwal_id,
              lid: targetLayananId,
              offset,
              jam: jadwal.jam_mulai || '08:00:00',
              tgl: jadwal.tanggal
            }
          );
          const rid = rsvOut.recordset[0]?.reservasi_id;
          if (!rid) return undefined;

          await db.queryInTx(
            tx,
            `INSERT INTO [Reservasi_Riwayat]
               (riwayat_id, reservasi_id, pasien_id, aksi, jadwal_lama_id, jadwal_baru_id,
                tanggal_lama, tanggal_baru, status_lama, status_baru, alasan, staf_id, waktu)
             VALUES
               (@rwid, @rid, @pid, 'DIBUAT', NULL, @jid,
                NULL, CAST(@tgl AS DATE), NULL, 'MENUNGGU', N'Pendaftaran walk-in loket', NULL, SYSDATETIME())`,
            {
              rwid: randomUUID().toUpperCase(),
              rid,
              pid: input.pasienId,
              jid: jadwal.jadwal_id,
              tgl: jadwal.tanggal
            }
          );

          const rb = await db.queryInTx<{ reservasi_id: string; nomor_antrean: number }>(
            tx,
            `SELECT reservasi_id, nomor_antrean FROM [Reservasi] WHERE reservasi_id = @rid`,
            { rid }
          );
          return rb.recordset[0];
        });

        const createdRsvId = createdRsv?.reservasi_id;
        nomorAntrean = createdRsv?.nomor_antrean;
        if (createdRsvId) {
          await db.query(
            `DECLARE @pEmail NVARCHAR(255) = (SELECT TOP 1 email FROM [Pasien] WHERE pasien_id = @pid);
             IF @pEmail IS NOT NULL AND LEN(LTRIM(RTRIM(@pEmail))) > 3
                AND NOT EXISTS (SELECT 1 FROM [Notifikasi_Log] WHERE reservasi_id = @rid AND jenis = 'PENGINGAT_RESERVASI')
             BEGIN
               DECLARE @tglStr VARCHAR(10) = (SELECT TOP 1 CONVERT(VARCHAR(10), tanggal, 105) FROM [Jadwal_Praktik] WHERE jadwal_id = @jid);
               DECLARE @jamStr VARCHAR(5) = (SELECT TOP 1 LEFT(CONVERT(VARCHAR(8), jam_mulai, 108), 5) FROM [Jadwal_Praktik] WHERE jadwal_id = @jid);
               DECLARE @layNama NVARCHAR(100) = ISNULL((SELECT TOP 1 nama FROM [Layanan_Medis] WHERE layanan_id = @lid), N'Pemeriksaan Kebidanan');
               INSERT INTO [Notifikasi_Log] (reservasi_id, jenis, tujuan, pesan, status, retry_count, waktu_kirim)
               VALUES (
                 @rid,
                 'PENGINGAT_RESERVASI',
                 @pEmail,
                 LEFT(N'Pengingat kunjungan ' + ISNULL(@tglStr, '-') + N' pukul ' + ISNULL(@jamStr, '08:00') + N' WIB (' + @layNama + N').', 500),
                 'ANTRE',
                 0,
                 SYSDATETIME()
               );
             END`,
            {
              pid: input.pasienId,
              rid: createdRsvId,
              jid: jadwal.jadwal_id,
              lid: targetLayananId
            }
          );
          if (process.env.NODE_ENV !== 'test') {
            const { flushQueue } = await import('../jobs/cron');
            void flushQueue();
          }
        }
      }

      if (targetLayananId) {
        await db.query(
          `DECLARE @tid UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @kid);
           IF @tid IS NULL
           BEGIN
             DECLARE @tOut TABLE (tagihan_id UNIQUEIDENTIFIER);
             INSERT INTO [Tagihan] (kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
             OUTPUT INSERTED.tagihan_id INTO @tOut
             VALUES (@kid, 0, 0, 'BELUM_LUNAS', SYSDATETIME());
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
             UPDATE [Tagihan] SET total_tagihan = @tot WHERE tagihan_id = @tid;
           END`,
          { kid: input.kunjunganId, lid: targetLayananId }
        );
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        throw err;
      }
      const sqlNum = (err as { number?: number; originalError?: { number?: number } })?.number ??
        (err as { originalError?: { number?: number } })?.originalError?.number;
      if (sqlNum === 2601 || sqlNum === 2627) {
        throw ApiError.conflict(
          'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
          null,
          'ERR-RSV-04'
        );
      }
      // Tetap lanjutkan walk-in hanya bila sinkronisasi opsional non-bisnis gagal
    }
    return { nomor_antrean: nomorAntrean };
  }

  async listPasien(limit: number, term: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit) p.pasien_id, p.no_rm, p.nama, p.jenis_kelamin, p.tgl_lahir,
              CASE WHEN EXISTS (SELECT 1 FROM [Alergi_Kondisi] a WHERE a.pasien_id = p.pasien_id AND a.aktif = 1)
                   THEN 1 ELSE 0 END AS red_flag
         FROM [Pasien] p
        WHERE @term IS NULL OR p.nama LIKE @term OR p.nik LIKE @term OR p.no_rm LIKE @term
        ORDER BY p.nama ASC`,
      { limit, term }
    );
    return result.recordset;
  }

  async findById(id: string): Promise<Record<string, unknown> | undefined> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT * FROM [Pasien] WHERE pasien_id = @id`,
      { id }
    );
    return result.recordset[0];
  }

  async listAlergi(id: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP 100 a.*, k.tgl_masuk AS kunjungan_tanggal, k.created_at AS kunjungan_waktu
         FROM [Alergi_Kondisi] a
         LEFT JOIN [Kunjungan] k ON k.kunjungan_id = a.kunjungan_id
        WHERE a.pasien_id = @id
        ORDER BY a.created_at DESC`,
      { id }
    );
    return result.recordset;
  }

  async listKunjungan(id: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP 50 * FROM [Kunjungan] WHERE pasien_id = @id ORDER BY tgl_masuk DESC`,
      { id }
    );
    return result.recordset;
  }

  async listKehamilan(id: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP 100 * FROM [Kehamilan] WHERE pasien_id = @id ORDER BY hpht DESC`,
      { id }
    );
    return result.recordset;
  }

  async createAlergi(
    pasienId: string,
    body: AlergiInput,
    dicatatOleh: string | null
  ): Promise<Record<string, unknown> | undefined> {
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO [Alergi_Kondisi] (pasien_id, obat_id, dicatat_oleh, kategori, nama, keterangan, aktif)
       OUTPUT INSERTED.*
       VALUES (@pasien_id, @obat_id, @dicatat_oleh, @kategori, @nama, @keterangan, 1)`,
      {
        pasien_id: pasienId,
        obat_id: body.obat_id ?? null,
        dicatat_oleh: dicatatOleh,
        kategori: body.kategori,
        nama: body.nama,
        keterangan: body.keterangan ?? null
      }
    );
    return result.recordset[0];
  }

  async updateAlergi(
    id: string,
    values: Record<string, unknown>
  ): Promise<Record<string, unknown> | undefined> {
    const keys = Object.keys(values);
    if (keys.length === 0) {
      return undefined;
    }
    for (const key of keys) {
      if (!ALERGI_COLUMNS.includes(key as (typeof ALERGI_COLUMNS)[number])) {
        throw new Error(`Kolom alergi tidak valid: ${key}`);
      }
    }
    const assignments = keys.map((key) => `${key} = @${key}`).join(', ');
    const result = await db.query<Record<string, unknown>>(
      `UPDATE [Alergi_Kondisi] SET ${assignments} OUTPUT INSERTED.* WHERE alergi_id = @id`,
      { ...values, id }
    );
    return result.recordset[0];
  }

  async createCatatanKeperawatan(input: {
    kunjunganId?: string;
    stafId: string | null;
    isi: string;
  }): Promise<void> {
    await db.query(
      `INSERT INTO [Catatan_Keperawatan] (kunjungan_id, staf_id, jenis, isi, waktu)
       VALUES (@kunjungan_id, @staf_id, 'KONFIRMASI_RED_FLAG', @isi, SYSDATETIME())`,
      {
        kunjungan_id: input.kunjunganId,
        staf_id: input.stafId,
        isi: input.isi
      }
    );
  }

  async listKunjunganExport(id: string): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP 100 k.kunjungan_id, k.tgl_masuk, k.tgl_keluar, k.status,
              (SELECT d.kode_icd + ' - ' + d.nama AS diagnosa
                 FROM [Kunjungan_Diagnosa] kd
                 JOIN [Diagnosa] d ON d.diagnosa_id = kd.diagnosa_id
                WHERE kd.kunjungan_id = k.kunjungan_id
                FOR JSON PATH) AS diagnosa
         FROM [Kunjungan] k
        WHERE k.pasien_id = @id
        ORDER BY k.tgl_masuk DESC`,
      { id }
    );
    return result.recordset;
  }
}

export default PasienRepository;
