import { randomUUID } from 'node:crypto';
import ApiError from '../errors/ApiError';
import db from '../db/pool';

export interface PasienRingkas {
  pasien_id: string;
  no_rm: string;
  nik?: string;
  nama: string;
  jenis_kelamin?: string;
  tgl_lahir?: string;
  tempat_lahir?: string;
  alamat?: string;
  no_telepon?: string;
  email?: string | null;
  jenis_pembayaran?: string;
}

export interface JadwalSlot {
  jam_mulai: string;
  durasi_per_pasien: number;
  kuota_maks: number;
}

export class PublicRepository {
  async listKonten(limit: number, tipe: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit) konten_id, tipe, judul, isi, media_url, urutan, updated_at
         FROM [Konten_Publik]
        WHERE terbit = 1
          AND ISNULL(dihapus, 0) = 0
          AND tipe IN (N'TESTIMONI', N'EDUKASI')
          AND (@tipe IS NULL OR tipe = @tipe)
        ORDER BY urutan ASC, updated_at DESC`,
      { limit, tipe }
    );
    return result.recordset;
  }

  async listLayanan(limit: number, unitId: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT TOP (@limit)
              l.layanan_id, l.unit_id, l.kode, l.nama, l.kategori, l.satuan, l.kode_icd9,
              ISNULL(hl.harga, 0) AS harga
         FROM [Layanan_Medis] l
         OUTER APPLY (
           SELECT TOP 1 harga
             FROM [Harga_Layanan] h
            WHERE h.layanan_id = l.layanan_id
              AND (h.berlaku_sampai IS NULL OR h.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY h.berlaku_dari DESC
         ) hl
        WHERE l.aktif = 1 AND (@unit_id IS NULL OR l.unit_id = @unit_id)
        ORDER BY l.nama ASC`,
      { limit, unit_id: unitId }
    );
    return result.recordset;
  }

  async listAntreanPublik(tanggal: string | null, layananId: string | null): Promise<Record<string, unknown>[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT r.reservasi_id,
              r.jadwal_id,
              r.nomor_antrean,
              r.status,
              CONVERT(VARCHAR(5), r.estimasi_jam, 108) AS estimasi_jam,
              CONVERT(VARCHAR(5), j.jam_mulai, 108) AS jam_mulai,
              CONVERT(VARCHAR(5), j.jam_selesai, 108) AS jam_selesai,
              l.nama AS nama_layanan,
              CONVERT(VARCHAR(10), ISNULL(r.tanggal_antrean, j.tanggal), 23) AS tanggal
         FROM [Reservasi] r
         JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
         JOIN [Layanan_Medis] l ON l.layanan_id = r.layanan_id
        WHERE r.status = 'MENUNGGU'
          AND (@tanggal IS NULL OR ISNULL(r.tanggal_antrean, j.tanggal) = CAST(@tanggal AS DATE))
          AND (@layanan_id IS NULL OR r.layanan_id = @layanan_id)
        ORDER BY j.tanggal ASC, j.jam_mulai ASC, r.nomor_antrean ASC`,
      { tanggal, layanan_id: layananId }
    );
    return result.recordset;
  }

  async listJadwal(limit: number, unitId: string | null): Promise<Record<string, unknown>[]> {
    const queryStr = `DECLARE @now DATETIME = CAST(SWITCHOFFSET(SYSDATETIMEOFFSET(), '+07:00') AS DATETIME);
         SELECT TOP (@limit) j.jadwal_id, j.staf_id, j.unit_id, j.ruangan_id, j.tanggal,
              CONVERT(VARCHAR(5), j.jam_mulai, 108) AS jam_mulai,
              CONVERT(VARCHAR(5), j.jam_selesai, 108) AS jam_selesai,
              j.kuota_maks, j.durasi_per_pasien,
              ISNULL((
                SELECT COUNT(*) FROM [Reservasi] r
                 WHERE r.jadwal_id = j.jadwal_id
                   AND r.status NOT IN ('BATAL', 'TIDAK_HADIR')
              ), 0) AS kuota_terisi,
              CASE WHEN j.kuota_maks - ISNULL((
                     SELECT COUNT(*) FROM [Reservasi] r
                      WHERE r.jadwal_id = j.jadwal_id
                        AND r.status NOT IN ('BATAL', 'TIDAK_HADIR')
                   ), 0) < 0 THEN 0
                   ELSE j.kuota_maks - ISNULL((
                     SELECT COUNT(*) FROM [Reservasi] r
                      WHERE r.jadwal_id = j.jadwal_id
                        AND r.status NOT IN ('BATAL', 'TIDAK_HADIR')
                   ), 0)
              END AS sisa_kuota
         FROM [Jadwal_Praktik] j
        WHERE j.aktif = 1 AND j.tanggal >= CAST(@now AS DATE)
          AND (j.tanggal > CAST(@now AS DATE)
               OR j.jam_selesai > CAST(@now AS TIME))
          AND (@unit_id IS NULL OR j.unit_id = @unit_id)
        ORDER BY j.tanggal ASC, j.jam_mulai ASC`;

    let result = await db.query<Record<string, unknown>>(queryStr, { limit, unit_id: unitId });
    if (result.recordset.length === 0) {
      // Auto-injeksi jadwal praktik default hanya jika tabel benar-benar kosong.
      // Sesi yang sudah dinonaktifkan admin tidak boleh muncul kembali otomatis.
      await db.query(`
        IF NOT EXISTS (SELECT 1 FROM [Jadwal_Praktik])
        BEGIN
          DECLARE @sid UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1);
          DECLARE @uid UNIQUEIDENTIFIER = (SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1);
          DECLARE @rid UNIQUEIDENTIFIER = (SELECT TOP 1 ruangan_id FROM [Ruangan] WHERE status = 'AKTIF');
          IF @sid IS NOT NULL AND @uid IS NOT NULL AND @rid IS NOT NULL
          BEGIN
            INSERT INTO [Jadwal_Praktik] (jadwal_id, staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif)
            VALUES 
              (NEWID(), @sid, @uid, @rid, CAST(SYSDATETIME() AS DATE), '08:00:00', '12:00:00', 15, 20, 1),
              (NEWID(), @sid, @uid, @rid, CAST(SYSDATETIME() AS DATE), '16:00:00', '20:00:00', 15, 20, 1),
              (NEWID(), @sid, @uid, @rid, DATEADD(DAY, 1, CAST(SYSDATETIME() AS DATE)), '08:00:00', '12:00:00', 15, 20, 1),
              (NEWID(), @sid, @uid, @rid, DATEADD(DAY, 1, CAST(SYSDATETIME() AS DATE)), '16:00:00', '20:00:00', 15, 20, 1);
          END
        END
      `);
      result = await db.query<Record<string, unknown>>(queryStr, { limit, unit_id: unitId });
    }
    return result.recordset;
  }

  async findPasien(nik: string | null, noRm: string | null): Promise<PasienRingkas | undefined> {
    const result = await db.query<PasienRingkas>(
      `SELECT TOP 1 pasien_id, no_rm, RTRIM(nik) AS nik, nama, jenis_kelamin,
              CONVERT(VARCHAR(10), tgl_lahir, 23) AS tgl_lahir,
              tempat_lahir, alamat, no_telepon, email,
              ISNULL(jenis_pembayaran, 'MANDIRI') AS jenis_pembayaran
         FROM [Pasien]
        WHERE (@nik IS NOT NULL AND RTRIM(nik) = @nik)
           OR (@no_rm IS NOT NULL AND no_rm = @no_rm)`,
      { nik, no_rm: noRm }
    );
    return result.recordset[0];
  }

  async findPasienById(pasienId: string): Promise<PasienRingkas | undefined> {
    const result = await db.query<PasienRingkas>(
      `SELECT TOP 1 pasien_id, no_rm, RTRIM(nik) AS nik, nama, jenis_kelamin,
              CONVERT(VARCHAR(10), tgl_lahir, 23) AS tgl_lahir,
              tempat_lahir, alamat, no_telepon, email,
              ISNULL(jenis_pembayaran, 'MANDIRI') AS jenis_pembayaran
         FROM [Pasien]
        WHERE pasien_id = @id`,
      { id: pasienId }
    );
    return result.recordset[0];
  }

  async findJadwalSlot(jadwalId: string): Promise<JadwalSlot | undefined> {
    const result = await db.query<JadwalSlot>(
      `DECLARE @now DATETIME = CAST(SWITCHOFFSET(SYSDATETIMEOFFSET(), '+07:00') AS DATETIME);
       SELECT jam_mulai, durasi_per_pasien, kuota_maks FROM [Jadwal_Praktik]
        WHERE jadwal_id = @id AND aktif = 1 AND tanggal >= CAST(@now AS DATE)
          AND (tanggal > CAST(@now AS DATE)
               OR jam_selesai > CAST(@now AS TIME))`,
      { id: jadwalId }
    );
    return result.recordset[0];
  }

  async countReservasi(jadwalId: string): Promise<number> {
    const result = await db.query<{ jumlah: number }>(
      `SELECT COUNT(*) AS jumlah FROM [Reservasi]
        WHERE jadwal_id = @id AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
      { id: jadwalId }
    );
    return result.recordset[0]?.jumlah ?? 0;
  }

  async createReservasi(input: {
    pasienId: string;
    jadwalId: string;
    layananId: string;
    offset: number;
    jam: string;
    metode: string;
  }): Promise<Record<string, unknown> | undefined> {
    const result = await db.query<Record<string, unknown>>(
      `DECLARE @tgl DATE = (SELECT CAST(tanggal AS DATE) FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
       INSERT INTO [Reservasi]
         (pasien_id, jadwal_id, layanan_id, estimasi_jam, status, metode_daftar, tanggal_antrean)
       OUTPUT INSERTED.reservasi_id
       VALUES (@pasien_id, @jadwal_id, @layanan_id,
               DATEADD(MINUTE, @offset, CAST(@jam AS TIME(0))), 'MENUNGGU', @metode, @tgl);`,
      {
        pasien_id: input.pasienId,
        jadwal_id: input.jadwalId,
        layanan_id: input.layananId,
        offset: input.offset,
        jam: input.jam,
        metode: input.metode
      }
    );

    // Otomatis buat draf Kunjungan & Tagihan awal berdasarkan layanan_id yang dipilih pasien saat reservasi
    try {
      await db.query(
        `DECLARE @kid UNIQUEIDENTIFIER = (
           SELECT TOP 1 kunjungan_id FROM [Kunjungan]
            WHERE pasien_id = @pasien_id
              AND CAST(tgl_masuk AS DATE) = CAST(SYSDATETIME() AS DATE)
              AND status != 'BATAL'
            ORDER BY tgl_masuk DESC
         );
         IF @kid IS NULL
         BEGIN
           DECLARE @uid UNIQUEIDENTIFIER = (SELECT TOP 1 unit_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
           IF @uid IS NULL SET @uid = (SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1);
           DECLARE @sid UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
           IF @sid IS NULL SET @sid = (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1);
           DECLARE @pJenisBayar VARCHAR(20) = ISNULL((SELECT TOP 1 jenis_pembayaran FROM [Pasien] WHERE pasien_id = @pasien_id), 'MANDIRI');
           DECLARE @penid UNIQUEIDENTIFIER = (
             SELECT TOP 1 penjamin_id FROM [Penjamin]
              WHERE aktif = 1
              ORDER BY CASE WHEN jenis = @pJenisBayar THEN 0 WHEN jenis = 'MANDIRI' THEN 1 ELSE 2 END, nama ASC
           );
           IF @uid IS NOT NULL AND @sid IS NOT NULL AND @penid IS NOT NULL
           BEGIN
             DECLARE @kOut TABLE (kunjungan_id UNIQUEIDENTIFIER);
             INSERT INTO [Kunjungan] (pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, status, tgl_masuk)
             OUTPUT INSERTED.kunjungan_id INTO @kOut
             VALUES (@pasien_id, @uid, @sid, @penid, 'RAWAT_JALAN', 'MENUNGGU', SYSDATETIME());
             SELECT TOP 1 @kid = kunjungan_id FROM @kOut;
           END
         END

         IF @kid IS NOT NULL AND @layanan_id IS NOT NULL
         BEGIN
           DECLARE @tid UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @kid);
           IF @tid IS NULL
           BEGIN
             DECLARE @tOut TABLE (tagihan_id UNIQUEIDENTIFIER);
             INSERT INTO [Tagihan] (kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
             OUTPUT INSERTED.tagihan_id INTO @tOut
             VALUES (@kid, 0, 0, 'BELUM_LUNAS', SYSDATETIME());
             SELECT TOP 1 @tid = tagihan_id FROM @tOut;
           END

           IF @tid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [Tagihan_Rincian] WHERE tagihan_id = @tid AND layanan_id = @layanan_id)
           BEGIN
             DECLARE @hrg DECIMAL(18,2) = ISNULL((
               SELECT TOP 1 harga FROM [Harga_Layanan]
                WHERE layanan_id = @layanan_id
                  AND (berlaku_sampai IS NULL OR berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                ORDER BY berlaku_dari DESC
             ), 0);
             INSERT INTO [Tagihan_Rincian] (tagihan_id, layanan_id, obat_id, paket_id, qty, harga_satuan, subtotal)
             VALUES (@tid, @layanan_id, NULL, NULL, 1, @hrg, @hrg);

             DECLARE @tot DECIMAL(18,2) = ISNULL((SELECT SUM(subtotal) FROM [Tagihan_Rincian] WHERE tagihan_id = @tid), 0);
             UPDATE [Tagihan]
                SET total_tagihan = @tot,
                    status = CASE WHEN total_dibayar >= @tot AND @tot > 0 THEN 'LUNAS' ELSE 'BELUM_LUNAS' END
              WHERE tagihan_id = @tid;
           END
         END

         DECLARE @ridNotif UNIQUEIDENTIFIER = @reservasi_id;
         DECLARE @pEmail NVARCHAR(255) = (SELECT TOP 1 email FROM [Pasien] WHERE pasien_id = @pasien_id);
         IF @ridNotif IS NOT NULL AND @pEmail IS NOT NULL AND LEN(LTRIM(RTRIM(@pEmail))) > 3
            AND NOT EXISTS (SELECT 1 FROM [Notifikasi_Log] WHERE reservasi_id = @ridNotif AND jenis = 'PENGINGAT_RESERVASI')
         BEGIN
           DECLARE @tglStr VARCHAR(10) = (SELECT TOP 1 CONVERT(VARCHAR(10), tanggal, 105) FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
           DECLARE @jamStr VARCHAR(5) = (SELECT TOP 1 LEFT(CONVERT(VARCHAR(8), jam_mulai, 108), 5) FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
           DECLARE @layNama NVARCHAR(100) = ISNULL((SELECT TOP 1 nama FROM [Layanan_Medis] WHERE layanan_id = @layanan_id), N'Pemeriksaan Kebidanan');
           INSERT INTO [Notifikasi_Log] (reservasi_id, jenis, tujuan, pesan, status, retry_count, waktu_kirim)
           VALUES (
             @ridNotif,
             'PENGINGAT_RESERVASI',
             @pEmail,
             LEFT(N'Pengingat kunjungan ' + ISNULL(@tglStr, '-') + N' pukul ' + ISNULL(@jamStr, '08:00') + N' WIB (' + @layNama + N').', 500),
             'ANTRE',
             0,
             SYSDATETIME()
           );
         END`,
        {
          pasien_id: input.pasienId,
          jadwal_id: input.jadwalId,
          layanan_id: input.layananId,
          reservasi_id: (result.recordset[0]?.['reservasi_id'] as string | undefined) ?? null
        }
      );
      if (process.env.NODE_ENV !== 'test') {
        const { flushQueue } = await import('../jobs/cron');
        void flushQueue();
      }
    } catch {
      // Lanjutkan pengembalian tiket reservasi bila auto-tagihan awal gagal
    }

    return result.recordset[0];
  }

  async createReservasiTransactional(input: {
    pasienId: string;
    jadwalId: string;
    layananId: string;
    metode: string;
  }): Promise<Record<string, unknown>> {
    try {
      const inserted = await db.transaction(async (tx) => {
        const slotRes = await db.queryInTx<{
          jadwal_id: string;
          tanggal: string;
          jam_mulai: string;
          jam_selesai: string;
          durasi_per_pasien: number;
          kuota_maks: number;
        }>(
          tx,
          `SELECT jadwal_id,
                  CONVERT(VARCHAR(10), tanggal, 23) AS tanggal,
                  CONVERT(VARCHAR(8), jam_mulai, 108) AS jam_mulai,
                  CONVERT(VARCHAR(8), jam_selesai, 108) AS jam_selesai,
                  ISNULL(durasi_per_pasien, 20) AS durasi_per_pasien,
                  kuota_maks
             FROM [Jadwal_Praktik] WITH (UPDLOCK, HOLDLOCK)
            WHERE jadwal_id = @jid AND aktif = 1`,
          { jid: input.jadwalId }
        );
        const slot = slotRes.recordset[0];
        if (!slot) {
          throw ApiError.notFound('Jadwal tidak tersedia');
        }

        const dupRes = await db.queryInTx<{
          reservasi_id: string;
          nomor_antrean: number | null;
          status: string;
          tanggal_antrean: string;
          jam_mulai: string;
          jam_selesai: string;
          layanan_nama: string | null;
        }>(
          tx,
          `SELECT TOP 1
                  r.reservasi_id,
                  r.nomor_antrean,
                  r.status,
                  CONVERT(VARCHAR(10), j.tanggal, 23) AS tanggal_antrean,
                  LEFT(CONVERT(VARCHAR(8), j.jam_mulai, 108), 5) AS jam_mulai,
                  LEFT(CONVERT(VARCHAR(8), j.jam_selesai, 108), 5) AS jam_selesai,
                  l.nama AS layanan_nama
             FROM [Reservasi] r WITH (UPDLOCK, HOLDLOCK)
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
            pid: input.pasienId,
            jid: slot.jadwal_id,
            tgl: slot.tanggal,
            jamMulai: slot.jam_mulai,
            jamSelesai: slot.jam_selesai
          }
        );
        if (dupRes.recordset[0]) {
          throw ApiError.conflict(
            'Anda sudah memiliki antrean aktif pada sesi ini. Silakan gunakan reservasi yang sudah terdaftar.',
            { existing_reservasi: dupRes.recordset[0] },
            'ERR-RSV-04'
          );
        }

        const cntRes = await db.queryInTx<{ jumlah: number }>(
          tx,
          `SELECT COUNT(*) AS jumlah
             FROM [Reservasi] WITH (UPDLOCK, HOLDLOCK)
            WHERE jadwal_id = @jid
              AND status NOT IN ('BATAL', 'TIDAK_HADIR')`,
          { jid: slot.jadwal_id }
        );
        const terpakai = Number(cntRes.recordset[0]?.jumlah ?? 0);
        if (terpakai >= Number(slot.kuota_maks ?? 0)) {
          throw ApiError.fromCode('ERR-RSV-01', { kuota_maks: slot.kuota_maks, terisi: terpakai });
        }

        const offset = terpakai * Number(slot.durasi_per_pasien || 20);
        const insRes = await db.queryInTx<{ reservasi_id: string }>(
          tx,
          `INSERT INTO [Reservasi]
             (pasien_id, jadwal_id, layanan_id, estimasi_jam, status, metode_daftar, tanggal_antrean)
           OUTPUT INSERTED.reservasi_id
           VALUES (@pid, @jid, @lid,
                   DATEADD(MINUTE, @offset, CAST(@jam AS TIME(0))), 'MENUNGGU', @metode, CAST(@tgl AS DATE))`,
          {
            pid: input.pasienId,
            jid: slot.jadwal_id,
            lid: input.layananId,
            offset,
            jam: slot.jam_mulai,
            metode: input.metode,
            tgl: slot.tanggal
          }
        );
        const rsvId = insRes.recordset[0]?.reservasi_id;
        if (!rsvId) {
          throw ApiError.internal('Gagal membuat reservasi');
        }

        await db.queryInTx(
          tx,
          `INSERT INTO [Reservasi_Riwayat]
             (riwayat_id, reservasi_id, pasien_id, aksi, jadwal_lama_id, jadwal_baru_id,
              tanggal_lama, tanggal_baru, status_lama, status_baru, alasan, staf_id, waktu)
           VALUES
             (@rwid, @rid, @pid, 'DIBUAT', NULL, @jid,
              NULL, CAST(@tgl AS DATE), NULL, 'MENUNGGU', @alasan, NULL, SYSDATETIME())`,
          {
            rwid: randomUUID().toUpperCase(),
            rid: rsvId,
            pid: input.pasienId,
            jid: slot.jadwal_id,
            tgl: slot.tanggal,
            alasan: `Pendaftaran ${input.metode}`
          }
        );

        const readBack = await db.queryInTx<Record<string, unknown>>(
          tx,
          `SELECT reservasi_id, pasien_id, jadwal_id, layanan_id, nomor_antrean,
                  CONVERT(VARCHAR(5), estimasi_jam, 108) AS estimasi_jam,
                  status, metode_daftar,
                  CONVERT(VARCHAR(10), tanggal_antrean, 23) AS tanggal_antrean
             FROM [Reservasi]
            WHERE reservasi_id = @rid`,
          { rid: rsvId }
        );
        return readBack.recordset[0] ?? { reservasi_id: rsvId };
      });

      // Buat draf Kunjungan & Tagihan awal + Notifikasi pengingat secara opsional di luar tx kritikal
      try {
        await db.query(
          `DECLARE @kid UNIQUEIDENTIFIER = (
             SELECT TOP 1 kunjungan_id FROM [Kunjungan]
              WHERE pasien_id = @pasien_id
                AND CAST(tgl_masuk AS DATE) = CAST(SYSDATETIME() AS DATE)
                AND status != 'BATAL'
              ORDER BY tgl_masuk DESC
           );
           IF @kid IS NULL
           BEGIN
             DECLARE @uid UNIQUEIDENTIFIER = (SELECT TOP 1 unit_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
             IF @uid IS NULL SET @uid = (SELECT TOP 1 unit_id FROM [Unit_Pelayanan] WHERE aktif = 1);
             DECLARE @sid UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
             IF @sid IS NULL SET @sid = (SELECT TOP 1 staf_id FROM [Staf] WHERE aktif = 1);
             DECLARE @pJenisBayar VARCHAR(20) = ISNULL((SELECT TOP 1 jenis_pembayaran FROM [Pasien] WHERE pasien_id = @pasien_id), 'MANDIRI');
             DECLARE @penid UNIQUEIDENTIFIER = (
               SELECT TOP 1 penjamin_id FROM [Penjamin]
                WHERE aktif = 1
                ORDER BY CASE WHEN jenis = @pJenisBayar THEN 0 WHEN jenis = 'MANDIRI' THEN 1 ELSE 2 END, nama ASC
             );
             IF @uid IS NOT NULL AND @sid IS NOT NULL AND @penid IS NOT NULL
             BEGIN
               DECLARE @kOut TABLE (kunjungan_id UNIQUEIDENTIFIER);
               INSERT INTO [Kunjungan] (pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, status, tgl_masuk)
               OUTPUT INSERTED.kunjungan_id INTO @kOut
               VALUES (@pasien_id, @uid, @sid, @penid, 'RAWAT_JALAN', 'MENUNGGU', SYSDATETIME());
               SELECT TOP 1 @kid = kunjungan_id FROM @kOut;
             END
           END

           IF @kid IS NOT NULL AND @layanan_id IS NOT NULL
           BEGIN
             DECLARE @tid UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM [Tagihan] WHERE kunjungan_id = @kid);
             IF @tid IS NULL
             BEGIN
               DECLARE @tOut TABLE (tagihan_id UNIQUEIDENTIFIER);
               INSERT INTO [Tagihan] (kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
               OUTPUT INSERTED.tagihan_id INTO @tOut
               VALUES (@kid, 0, 0, 'BELUM_LUNAS', SYSDATETIME());
               SELECT TOP 1 @tid = tagihan_id FROM @tOut;
             END

             IF @tid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [Tagihan_Rincian] WHERE tagihan_id = @tid AND layanan_id = @layanan_id)
             BEGIN
               DECLARE @hrg DECIMAL(18,2) = ISNULL((
                 SELECT TOP 1 harga FROM [Harga_Layanan]
                  WHERE layanan_id = @layanan_id
                    AND (berlaku_sampai IS NULL OR berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                  ORDER BY berlaku_dari DESC
               ), 0);
               INSERT INTO [Tagihan_Rincian] (tagihan_id, layanan_id, obat_id, paket_id, qty, harga_satuan, subtotal)
               VALUES (@tid, @layanan_id, NULL, NULL, 1, @hrg, @hrg);

               DECLARE @tot DECIMAL(18,2) = ISNULL((SELECT SUM(subtotal) FROM [Tagihan_Rincian] WHERE tagihan_id = @tid), 0);
               UPDATE [Tagihan]
                  SET total_tagihan = @tot,
                      status = CASE WHEN total_dibayar >= @tot AND @tot > 0 THEN 'LUNAS' ELSE 'BELUM_LUNAS' END
                WHERE tagihan_id = @tid;
             END
           END

           DECLARE @ridNotif UNIQUEIDENTIFIER = @reservasi_id;
           DECLARE @pEmail NVARCHAR(255) = (SELECT TOP 1 email FROM [Pasien] WHERE pasien_id = @pasien_id);
           IF @ridNotif IS NOT NULL AND @pEmail IS NOT NULL AND LEN(LTRIM(RTRIM(@pEmail))) > 3
              AND NOT EXISTS (SELECT 1 FROM [Notifikasi_Log] WHERE reservasi_id = @ridNotif AND jenis = 'PENGINGAT_RESERVASI')
           BEGIN
             DECLARE @tglStr VARCHAR(10) = (SELECT TOP 1 CONVERT(VARCHAR(10), tanggal, 105) FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
             DECLARE @jamStr VARCHAR(5) = (SELECT TOP 1 LEFT(CONVERT(VARCHAR(8), jam_mulai, 108), 5) FROM [Jadwal_Praktik] WHERE jadwal_id = @jadwal_id);
             DECLARE @layNama NVARCHAR(100) = ISNULL((SELECT TOP 1 nama FROM [Layanan_Medis] WHERE layanan_id = @layanan_id), N'Pemeriksaan Kebidanan');
             INSERT INTO [Notifikasi_Log] (reservasi_id, jenis, tujuan, pesan, status, retry_count, waktu_kirim)
             VALUES (
               @ridNotif,
               'PENGINGAT_RESERVASI',
               @pEmail,
               LEFT(N'Pengingat kunjungan ' + ISNULL(@tglStr, '-') + N' pukul ' + ISNULL(@jamStr, '08:00') + N' WIB (' + @layNama + N').', 500),
               'ANTRE',
               0,
               SYSDATETIME()
             );
           END`,
          {
            pasien_id: input.pasienId,
            jadwal_id: input.jadwalId,
            layanan_id: input.layananId,
            reservasi_id: (inserted['reservasi_id'] as string | undefined) ?? null
          }
        );
        if (process.env.NODE_ENV !== 'test') {
          const { flushQueue } = await import('../jobs/cron');
          void flushQueue();
        }
      } catch {
        // Lanjutkan pengembalian tiket reservasi bila auto-tagihan awal gagal
      }

      return inserted;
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

  async createPasienRingkas(input: {
    nik: string;
    nama?: string;
    noHp?: string;
    email?: string;
    jenisKelamin?: 'P' | 'L';
  }): Promise<string | undefined> {
    const result = await db.query<{ pasien_id: string }>(
      `INSERT INTO [Pasien]
         (no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat, no_telepon,
          gol_darah, status_pernikahan, pekerjaan, email)
       OUTPUT INSERTED.pasien_id
       VALUES (RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
               @nik, @nama, @jenis_kelamin, '1995-01-01', NULL, NULL, @no_telepon,
               NULL, NULL, NULL, @email)`,
      {
        nik: input.nik,
        nama: input.nama || 'Pasien Umum',
        jenis_kelamin: input.jenisKelamin === 'L' ? 'L' : 'P',
        no_telepon: input.noHp || '081234567890',
        email: input.email || null
      }
    );
    return result.recordset[0]?.pasien_id;
  }
}

export default PublicRepository;
