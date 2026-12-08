import { randomUUID } from 'node:crypto';
import db from '../db/pool';
import type { Peran, SubPeran } from '../types';

export interface AkunRow {
  akun_id: string;
  username?: string | null;
  password_hash: string;
  aktif: boolean;
  pasien_id: string | null;
  staf_id: string | null;
  sub_peran: SubPeran | null;
  peran: Peran;
  terkunci_sampai: Date | null;
  unit_id: string | null;
  nik?: string | null;
  email?: string | null;
  nama_pasien?: string | null;
  nama_staf?: string | null;
  no_rm?: string | null;
  jenis_kelamin?: string | null;
  tgl_lahir?: string | null;
  tempat_lahir?: string | null;
  alamat?: string | null;
  no_telepon?: string | null;
  jenis_pembayaran?: string | null;
  no_kartu?: string | null;
  nama_asuransi?: string | null;
}

export interface OtpRow {
  otp_id: string;
  kode_hash: string;
  expired_at: Date;
  dipakai: boolean;
  digantikan: boolean;
  percobaan_salah: number;
  urutan_kirim: number;
  cooldown_sampai: Date | null;
  created_at: Date;
}

export interface OtpSendStats {
  total_dalam_siklus: number;
  cooldown_sampai: Date | null;
}

export class AuthRepository {
  async findAkunByUsername(identifier: string): Promise<AkunRow | undefined> {
    const clean = identifier.trim();
    const result = await db.query<AkunRow>(
      `SELECT a.akun_id, a.username, a.password_hash, a.aktif, a.pasien_id, a.staf_id, a.sub_peran,
              a.terkunci_sampai, p.kode AS peran, s.unit_id,
              RTRIM(pas.nik) AS nik,
              COALESCE(a.email, pas.email, s.email) AS email,
              pas.nama AS nama_pasien, s.nama AS nama_staf,
              pas.no_rm, pas.jenis_kelamin,
              CONVERT(VARCHAR(10), pas.tgl_lahir, 23) AS tgl_lahir,
              pas.tempat_lahir, pas.alamat, pas.no_telepon,
              ISNULL(pas.jenis_pembayaran, 'MANDIRI') AS jenis_pembayaran,
              kp.no_kartu, kp.kelas_hak AS nama_asuransi
         FROM [Akun_Pengguna] a
         JOIN [Peran] p ON p.peran_id = a.peran_id
         LEFT JOIN [Staf] s ON s.staf_id = a.staf_id
         LEFT JOIN [Pasien] pas ON pas.pasien_id = a.pasien_id
         OUTER APPLY (
           SELECT TOP 1 k.no_kartu, k.kelas_hak
             FROM [Kepesertaan_Pasien] k
            WHERE k.pasien_id = pas.pasien_id
              AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY k.berlaku_dari DESC
         ) kp
        WHERE (a.username IS NOT NULL AND a.username = @identifier COLLATE Latin1_General_CS_AS)
           OR RTRIM(pas.nik) = @identifier
           OR LOWER(a.email) = LOWER(@identifier)
           OR LOWER(pas.email) = LOWER(@identifier)
           OR LOWER(s.email) = LOWER(@identifier)`,
      { identifier: clean }
    );
    return result.recordset[0];
  }

  async findAkunById(akunId: string): Promise<AkunRow | undefined> {
    const result = await db.query<AkunRow>(
      `SELECT a.akun_id, a.username, a.password_hash, a.aktif, a.pasien_id, a.staf_id, a.sub_peran,
              a.terkunci_sampai, p.kode AS peran, s.unit_id,
              RTRIM(pas.nik) AS nik,
              COALESCE(a.email, pas.email, s.email) AS email,
              pas.nama AS nama_pasien, s.nama AS nama_staf,
              pas.no_rm, pas.jenis_kelamin,
              CONVERT(VARCHAR(10), pas.tgl_lahir, 23) AS tgl_lahir,
              pas.tempat_lahir, pas.alamat, pas.no_telepon,
              ISNULL(pas.jenis_pembayaran, 'MANDIRI') AS jenis_pembayaran,
              kp.no_kartu, kp.kelas_hak AS nama_asuransi
         FROM [Akun_Pengguna] a
         JOIN [Peran] p ON p.peran_id = a.peran_id
         LEFT JOIN [Staf] s ON s.staf_id = a.staf_id
         LEFT JOIN [Pasien] pas ON pas.pasien_id = a.pasien_id
         OUTER APPLY (
           SELECT TOP 1 k.no_kartu, k.kelas_hak
             FROM [Kepesertaan_Pasien] k
            WHERE k.pasien_id = pas.pasien_id
              AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
            ORDER BY k.berlaku_dari DESC
         ) kp
        WHERE a.akun_id = @akunId`,
      { akunId }
    );
    return result.recordset[0];
  }

  async findAkunByNik(nik: string): Promise<{ akun_id: string; pasien_id: string } | null> {
    const result = await db.query<{ akun_id: string; pasien_id: string }>(
      `SELECT TOP 1 a.akun_id, a.pasien_id
         FROM [Akun_Pengguna] a
         JOIN [Pasien] p ON p.pasien_id = a.pasien_id
        WHERE RTRIM(p.nik) = @nik`,
      { nik: nik.trim() }
    );
    return result.recordset[0] ?? null;
  }

  async findAkunIdByEmail(email: string): Promise<string | null> {
    const cleanEmail = email.trim().toLowerCase();
    const result = await db.query<{ akun_id: string }>(
      `SELECT TOP 1 a.akun_id
         FROM [Akun_Pengguna] a
         LEFT JOIN [Pasien] p ON p.pasien_id = a.pasien_id
         LEFT JOIN [Staf] s ON s.staf_id = a.staf_id
        WHERE LOWER(a.email) = @email
           OR LOWER(p.email) = @email
           OR LOWER(s.email) = @email`,
      { email: cleanEmail }
    );
    return result.recordset[0]?.akun_id ?? null;
  }

  async recordFailedAttempt(akunId: string, username: string): Promise<void> {
    await db.query(
      `UPDATE [Akun_Pengguna]
          SET percobaan_gagal = percobaan_gagal + 1,
              terkunci_sampai = CASE WHEN percobaan_gagal + 1 >= 5
                                     THEN DATEADD(MINUTE, 15, SYSDATETIME()) ELSE terkunci_sampai END
        WHERE akun_id = @id`,
      { id: akunId },
      { akunId, userRef: username, keterangan: 'Login Gagal' }
    );
  }

  async recordLoginSuccess(akunId: string, username: string): Promise<void> {
    await db.query(
      `UPDATE [Akun_Pengguna] SET last_login_at = SYSDATETIME(), percobaan_gagal = 0 WHERE akun_id = @id`,
      { id: akunId },
      { akunId, userRef: username, keterangan: 'Login' }
    );
    await this.recordAudit(akunId, username, 'LOGIN', 'Login');
  }

  async registerPasienAkun(input: {
    passwordHash: string;
    nik: string;
    nama: string;
    email: string;
    noHp: string;
    jenisKelamin?: string;
    tglLahir?: string;
    alamat?: string;
    jenisPembayaran: 'MANDIRI' | 'BPJS' | 'ASURANSI';
    noKartu?: string | null;
    namaAsuransi?: string | null;
  }): Promise<{ akun_id: string; pasien_id: string; peran: Peran; no_rm?: string }> {
    return db.transaction(async (tx) => {
      const jk = input.jenisKelamin === 'L' || input.jenisKelamin === 'LAKI_LAKI' ? 'L' : 'P';
      const pasienRes = await db.queryInTx<{ pasien_id: string; no_rm: string }>(
        tx,
        `SELECT TOP 1 pasien_id, no_rm FROM [Pasien] WHERE RTRIM(nik) = @nik`,
        { nik: input.nik }
      );

      let pasienId: string;
      let noRm: string;
      if (pasienRes.recordset[0]) {
        pasienId = pasienRes.recordset[0].pasien_id;
        noRm = pasienRes.recordset[0].no_rm;
        await db.queryInTx(
          tx,
          `UPDATE [Pasien]
              SET nama = @nama,
                  email = @email,
                  no_telepon = @noHp,
                  jenis_kelamin = @jk,
                  jenis_pembayaran = @jp,
                  alamat = CASE WHEN @alamat IS NOT NULL AND LEN(@alamat) > 0 THEN @alamat ELSE alamat END
            WHERE pasien_id = @id`,
          {
            id: pasienId,
            nama: input.nama,
            email: input.email,
            noHp: input.noHp,
            jk,
            jp: input.jenisPembayaran,
            alamat: input.alamat ?? null
          }
        );
      } else {
        const insertedPasien = await db.queryInTx<{ pasien_id: string; no_rm: string }>(
          tx,
          `INSERT INTO [Pasien]
             (pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat,
              no_telepon, gol_darah, status_pernikahan, pekerjaan, email, jenis_pembayaran)
           OUTPUT INSERTED.pasien_id, INSERTED.no_rm
           VALUES (NEWID(), RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
                   @nik, @nama, @jk, CAST(@tglLahir AS DATE), NULL,
                   @alamat, @noHp, NULL, NULL, NULL, @email, @jp)`,
          {
            nik: input.nik,
            nama: input.nama,
            jk,
            tglLahir: input.tglLahir && input.tglLahir.trim() ? input.tglLahir.trim() : '1995-01-01',
            alamat: input.alamat && input.alamat.length > 0 ? input.alamat : null,
            noHp: input.noHp,
            email: input.email,
            jp: input.jenisPembayaran
          }
        );
        const createdPasien = insertedPasien.recordset[0];
        if (!createdPasien?.pasien_id) {
          throw new Error('Gagal membuat data pasien');
        }
        pasienId = createdPasien.pasien_id;
        noRm = createdPasien.no_rm;
      }

      // Simpan kepesertaan penjamin hanya jika BPJS atau ASURANSI
      if (input.jenisPembayaran === 'BPJS' || input.jenisPembayaran === 'ASURANSI') {
        const penjaminRes = await db.queryInTx<{ penjamin_id: string }>(
          tx,
          `SELECT TOP 1 penjamin_id
             FROM [Penjamin]
            WHERE jenis = @jenis AND aktif = 1
            ORDER BY nama ASC`,
          { jenis: input.jenisPembayaran }
        );
        let penjaminId = penjaminRes.recordset[0]?.penjamin_id;
        if (!penjaminId) {
          const newPen = await db.queryInTx<{ penjamin_id: string }>(
            tx,
            `INSERT INTO [Penjamin] (penjamin_id, nama, jenis, no_kontrak, kontak, aktif)
             OUTPUT INSERTED.penjamin_id
             VALUES (NEWID(), @nama, @jenis, '-', '-', 1)`,
            {
              nama: input.jenisPembayaran === 'BPJS' ? 'BPJS Kesehatan' : input.namaAsuransi || 'Asuransi Swasta',
              jenis: input.jenisPembayaran
            }
          );
          penjaminId = newPen.recordset[0]?.penjamin_id;
        }
        if (penjaminId && input.noKartu) {
          await db.queryInTx(
            tx,
            `UPDATE [Kepesertaan_Pasien]
                SET berlaku_sampai = DATEADD(DAY, -1, CAST(SYSDATETIME() AS DATE))
              WHERE pasien_id = @pid
                AND (berlaku_sampai IS NULL OR berlaku_sampai >= CAST(SYSDATETIME() AS DATE))`,
            { pid: pasienId }
          );
          await db.queryInTx(
            tx,
            `INSERT INTO [Kepesertaan_Pasien]
               (kepesertaan_id, pasien_id, penjamin_id, no_kartu, kelas_hak, berlaku_dari, berlaku_sampai)
             VALUES
               (NEWID(), @pid, @penId, @noKartu, @kelasHak, CAST(SYSDATETIME() AS DATE), NULL)`,
            {
              pid: pasienId,
              penId: penjaminId,
              noKartu: input.noKartu,
              kelasHak:
                input.jenisPembayaran === 'BPJS'
                  ? 'BPJS'
                  : (input.namaAsuransi || 'ASURANSI').slice(0, 20)
            }
          );
        }
      }

      const peranRow = (
        await db.queryInTx<{ peran_id: string }>(
          tx,
          `SELECT TOP 1 peran_id FROM [Peran] WHERE kode = 'PASIEN'`
        )
      ).recordset[0];
      const peranId = peranRow?.peran_id;
      if (!peranId) {
        throw new Error('Peran PASIEN tidak ditemukan di database');
      }

      const akunId = randomUUID().toUpperCase();
      await db.queryInTx(
        tx,
        `INSERT INTO [Akun_Pengguna] (akun_id, peran_id, username, email, password_hash, aktif, percobaan_gagal, pasien_id)
         VALUES (@akunId, @peranId, NULL, @email, @hash, 1, 0, @pasienId)`,
        {
          akunId,
          peranId,
          email: input.email,
          hash: input.passwordHash,
          pasienId
        }
      );

      await db.queryInTx(
        tx,
        `INSERT INTO [Notifikasi_Log] (jenis, tujuan, pesan, status, retry_count, waktu_kirim)
         VALUES ('PENGINGAT_RESERVASI', @email, @pesan, 'TERKIRIM', 0, SYSDATETIME())`,
        {
          email: input.email,
          pesan: `Selamat ${input.nama}, akun portal pasien Bidan Ria berhasil dibuat. Masuk menggunakan NIK (${input.nik}) Anda.`
        }
      );

      await db.queryInTx(
        tx,
        `INSERT INTO [Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
         VALUES (@akunId, 'INSERT', N'Akun_Pengguna', @akunId, N'[]', N'[]', '', SYSDATETIME(), @userRef, N'Registrasi akun pasien baru (NIK)')`,
        { akunId, userRef: input.nik }
      );

      return {
        akun_id: akunId,
        pasien_id: pasienId,
        peran: 'PASIEN' as Peran,
        no_rm: noRm
      };
    });
  }

  async recordAudit(akunId: string, userRef: string, aksi: string, keterangan: string): Promise<void> {
    await db.query(
      `INSERT INTO [Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
       VALUES (@akunId, @aksi, N'Akun_Pengguna', @akunId, N'[]', N'[]',
               COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''), SYSDATETIME(), @userRef, @ket)`,
      { akunId, aksi, userRef, ket: keterangan }
    );
  }

  async getOtpSendStats(akunId: string): Promise<OtpSendStats> {
    const result = await db.query<{ total_dalam_siklus: number; cooldown_sisa_detik: number | null }>(
      `SELECT COUNT(*) AS total_dalam_siklus,
              DATEDIFF(SECOND, SYSDATETIME(), MAX(cooldown_sampai)) AS cooldown_sisa_detik
         FROM [Otp_Reset]
        WHERE akun_id = @id
          AND created_at >= DATEADD(MINUTE, -15, SYSDATETIME())
          AND dipakai = 0`,
      { id: akunId }
    );
    const row = result.recordset[0];
    const sisa = row?.cooldown_sisa_detik != null ? Number(row.cooldown_sisa_detik) : 0;
    return {
      total_dalam_siklus: Number(row?.total_dalam_siklus ?? 0),
      cooldown_sampai: sisa > 0 ? new Date(Date.now() + sisa * 1000) : null
    };
  }

  async setOtpCooldown(akunId: string): Promise<Date> {
    const res = await db.query<{ sisa_detik: number | null }>(
      `UPDATE [Otp_Reset]
          SET cooldown_sampai = DATEADD(MINUTE, 15, SYSDATETIME())
        OUTPUT DATEDIFF(SECOND, SYSDATETIME(), INSERTED.cooldown_sampai) AS sisa_detik
        WHERE otp_id = (
          SELECT TOP 1 otp_id FROM [Otp_Reset] WHERE akun_id = @id ORDER BY created_at DESC
        )`,
      { id: akunId }
    );
    const sisa = res.recordset[0]?.sisa_detik != null ? Number(res.recordset[0].sisa_detik) : 900;
    return new Date(Date.now() + Math.max(1, sisa) * 1000);
  }

  async invalidatePreviousOtps(akunId: string): Promise<void> {
    await db.query(
      `UPDATE [Otp_Reset]
          SET digantikan = 1
        WHERE akun_id = @id AND dipakai = 0 AND digantikan = 0`,
      { id: akunId }
    );
  }

  async createOtp(akunId: string, kodeHash: string, urutanKirim = 1): Promise<void> {
    await db.query(
      `INSERT INTO [Otp_Reset] (akun_id, kode_hash, expired_at, dipakai, digantikan, percobaan_salah, urutan_kirim)
       VALUES (@id, @hash, DATEADD(MINUTE, 10, SYSDATETIME()), 0, 0, 0, @urutan)`,
      { id: akunId, hash: kodeHash, urutan: urutanKirim }
    );
  }

  async recordNotification(
    email: string,
    pesan: string,
    status: 'TERKIRIM' | 'ANTRE' = 'ANTRE'
  ): Promise<void> {
    await db.query(
      `INSERT INTO [Notifikasi_Log] (jenis, tujuan, pesan, status, retry_count, waktu_kirim)
       VALUES ('OTP_RESET', @email, @pesan, @status, 0, SYSDATETIME())`,
      { email, pesan, status }
    );
  }

  async enqueueNotification(email: string, pesan: string): Promise<void> {
    await this.recordNotification(email, pesan, 'ANTRE');
  }

  async findLatestOtpForVerify(akunId: string): Promise<OtpRow | undefined> {
    const result = await db.query<OtpRow & { exp_sisa_detik?: number }>(
      `SELECT TOP 1 otp_id, kode_hash, expired_at,
              DATEDIFF(SECOND, SYSDATETIME(), expired_at) AS exp_sisa_detik,
              dipakai, digantikan, percobaan_salah, urutan_kirim, cooldown_sampai, created_at
         FROM [Otp_Reset]
        WHERE akun_id = @id AND digantikan = 0
        ORDER BY created_at DESC`,
      { id: akunId }
    );
    const row = result.recordset[0];
    if (!row) return undefined;
    const expSisa = Number(row.exp_sisa_detik ?? 0);
    return {
      ...row,
      expired_at: new Date(Date.now() + expSisa * 1000)
    };
  }

  async findActiveOtp(akunId: string): Promise<OtpRow | undefined> {
    const result = await db.query<OtpRow>(
      `SELECT TOP 1 otp_id, kode_hash, expired_at, dipakai, digantikan, percobaan_salah, urutan_kirim, cooldown_sampai, created_at
         FROM [Otp_Reset]
        WHERE akun_id = @id AND dipakai = 0 AND digantikan = 0 AND expired_at > SYSDATETIME()
        ORDER BY created_at DESC`,
      { id: akunId }
    );
    return result.recordset[0];
  }

  async incrementOtpFailedAttempt(otpId: string): Promise<void> {
    await db.query(
      `UPDATE [Otp_Reset]
          SET percobaan_salah = percobaan_salah + 1
        WHERE otp_id = @otpId`,
      { otpId }
    );
  }

  async updatePassword(akunId: string, hash: string): Promise<void> {
    await db.query(
      `UPDATE [Akun_Pengguna]
          SET password_hash = @hash,
              percobaan_gagal = 0,
              terkunci_sampai = NULL
        WHERE akun_id = @id`,
      { id: akunId, hash }
    );
  }

  async markOtpUsed(akunId: string, otpId?: string): Promise<void> {
    if (otpId) {
      await db.query(`UPDATE [Otp_Reset] SET dipakai = 1 WHERE otp_id = @otpId`, { otpId });
      return;
    }
    await db.query(`UPDATE [Otp_Reset] SET dipakai = 1 WHERE akun_id = @id AND dipakai = 0`, {
      id: akunId
    });
  }
}

export default AuthRepository;
