-- =====================================================================
-- 19_bugfix_workflow_kesehatan.sql
-- Migrasi Idempoten untuk:
-- 1. Poin 8: Akun_Pengguna.username menjadi NULLABLE dengan filtered unique
--    index (sehingga pasien mendaftar & login memakai NIK tanpa username,
--    sementara staf & akun lama tetap utuh).
-- 2. Poin 6 & 7: Ekstensi tabel Otp_Reset (digantikan, percobaan_salah,
--    urutan_kirim, cooldown_sampai) + scrubbing OTP plaintext di Notifikasi_Log.
-- 3. Poin 9: Kolom Pasien.jenis_pembayaran + master Penjamin aktif + indeks
--    Kepesertaan_Pasien untuk penyimpanan Mandiri / BPJS / Asuransi Swasta.
-- 4. Poin 1: Kolom komponen biaya Tagihan (biaya_administrasi, biaya_tambahan,
--    diskon, catatan_penyesuaian) + dukungan metode ASURANSI/BPJS di Pembayaran.
-- =====================================================================
USE MiniWorldRS;
GO
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
GO

BEGIN TRAN;

-- =====================================================================
-- 1. POIN 8: Akun_Pengguna.username NULLABLE + Filtered Unique Indexes
-- =====================================================================
IF EXISTS (
  SELECT 1 FROM sys.key_constraints
   WHERE parent_object_id = OBJECT_ID('dbo.Akun_Pengguna')
     AND name = 'UQ_Akun_Pengguna_username'
)
BEGIN
  ALTER TABLE dbo.[Akun_Pengguna] DROP CONSTRAINT [UQ_Akun_Pengguna_username];
END

IF EXISTS (
  SELECT 1 FROM sys.columns
   WHERE object_id = OBJECT_ID('dbo.Akun_Pengguna')
     AND name = 'username'
     AND is_nullable = 0
)
BEGIN
  ALTER TABLE dbo.[Akun_Pengguna] ALTER COLUMN [username] NVARCHAR(100) NULL;
END

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
   WHERE object_id = OBJECT_ID('dbo.Akun_Pengguna')
     AND name = 'UQ_Akun_Pengguna_username'
)
BEGIN
  CREATE UNIQUE NONCLUSTERED INDEX [UQ_Akun_Pengguna_username]
    ON dbo.[Akun_Pengguna]([username])
    WHERE [username] IS NOT NULL;
END

-- Pastikan 1 pasien (1 NIK unik) maksimal memiliki 1 akun portal aktif
IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
   WHERE object_id = OBJECT_ID('dbo.Akun_Pengguna')
     AND name = 'UX_Akun_Pengguna_pasien_id'
)
BEGIN
  IF NOT EXISTS (
    SELECT pasien_id FROM dbo.[Akun_Pengguna]
     WHERE pasien_id IS NOT NULL
     GROUP BY pasien_id HAVING COUNT(*) > 1
  )
  BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [UX_Akun_Pengguna_pasien_id]
      ON dbo.[Akun_Pengguna]([pasien_id])
      WHERE [pasien_id] IS NOT NULL;
  END
END

-- =====================================================================
-- 2. POIN 6 & 7: Otp_Reset Rate-Limiting, Cooldown 15 Menit, & Attempt Cap
-- =====================================================================
IF COL_LENGTH('dbo.Otp_Reset', 'digantikan') IS NULL
BEGIN
  ALTER TABLE dbo.[Otp_Reset]
    ADD [digantikan] BIT NOT NULL CONSTRAINT [DF_Otp_Reset_digantikan] DEFAULT (0);
END

IF COL_LENGTH('dbo.Otp_Reset', 'percobaan_salah') IS NULL
BEGIN
  ALTER TABLE dbo.[Otp_Reset]
    ADD [percobaan_salah] SMALLINT NOT NULL CONSTRAINT [DF_Otp_Reset_percobaan_salah] DEFAULT (0);
END

IF COL_LENGTH('dbo.Otp_Reset', 'urutan_kirim') IS NULL
BEGIN
  ALTER TABLE dbo.[Otp_Reset]
    ADD [urutan_kirim] SMALLINT NOT NULL CONSTRAINT [DF_Otp_Reset_urutan_kirim] DEFAULT (1);
END

IF COL_LENGTH('dbo.Otp_Reset', 'cooldown_sampai') IS NULL
BEGIN
  ALTER TABLE dbo.[Otp_Reset]
    ADD [cooldown_sampai] DATETIME2 NULL;
END

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
   WHERE object_id = OBJECT_ID('dbo.Otp_Reset')
     AND name = 'IX_Otp_Reset_akun_created'
)
BEGIN
  CREATE NONCLUSTERED INDEX [IX_Otp_Reset_akun_created]
    ON dbo.[Otp_Reset]([akun_id], [created_at] DESC)
    INCLUDE ([dipakai], [digantikan], [percobaan_salah], [urutan_kirim], [cooldown_sampai], [expired_at]);
END

-- Scrub OTP plaintext lama di Notifikasi_Log agar tidak bocor di tampilan log
UPDATE dbo.[Notifikasi_Log]
   SET pesan = N'Kode OTP reset kata sandi (******) telah diproses. Berlaku 10 menit.',
       status = CASE WHEN status = 'ANTRE' THEN 'GAGAL' ELSE status END
 WHERE jenis = 'OTP_RESET'
   AND pesan LIKE '%[0-9][0-9][0-9][0-9][0-9][0-9]%';

-- =====================================================================
-- 3. POIN 9: Pasien.jenis_pembayaran + Master Penjamin + Kepesertaan_Pasien
-- =====================================================================
IF COL_LENGTH('dbo.Pasien', 'jenis_pembayaran') IS NULL
BEGIN
  ALTER TABLE dbo.[Pasien]
    ADD [jenis_pembayaran] VARCHAR(20) NOT NULL CONSTRAINT [DF_Pasien_jenis_pembayaran] DEFAULT ('MANDIRI');
END

IF NOT EXISTS (
  SELECT 1 FROM sys.check_constraints
   WHERE parent_object_id = OBJECT_ID('dbo.Pasien')
     AND name = 'CK_Pasien_jenis_pembayaran'
)
BEGIN
  EXEC sp_executesql N'
    ALTER TABLE dbo.[Pasien]
      ADD CONSTRAINT [CK_Pasien_jenis_pembayaran]
      CHECK ([jenis_pembayaran] IN (''MANDIRI'', ''BPJS'', ''ASURANSI''));
  ';
END

IF NOT EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'MANDIRI' AND aktif = 1)
BEGIN
  IF EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'MANDIRI')
    UPDATE dbo.[Penjamin] SET aktif = 1 WHERE jenis = 'MANDIRI';
  ELSE
    INSERT INTO dbo.[Penjamin] (penjamin_id, nama, jenis, no_kontrak, kontak, aktif)
    VALUES (NEWID(), N'Mandiri (Umum)', 'MANDIRI', 'MDR-001', '0271123456', 1);
END

IF NOT EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'BPJS' AND aktif = 1)
BEGIN
  IF EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'BPJS')
    UPDATE dbo.[Penjamin] SET aktif = 1 WHERE jenis = 'BPJS';
  ELSE
    INSERT INTO dbo.[Penjamin] (penjamin_id, nama, jenis, no_kontrak, kontak, aktif)
    VALUES (NEWID(), N'BPJS Kesehatan', 'BPJS', 'BPJS-001', '0271123457', 1);
END

IF NOT EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'ASURANSI' AND aktif = 1)
BEGIN
  IF EXISTS (SELECT 1 FROM dbo.[Penjamin] WHERE jenis = 'ASURANSI')
    UPDATE dbo.[Penjamin] SET aktif = 1 WHERE jenis = 'ASURANSI';
  ELSE
    INSERT INTO dbo.[Penjamin] (penjamin_id, nama, jenis, no_kontrak, kontak, aktif)
    VALUES (NEWID(), N'Asuransi Swasta Rekanan', 'ASURANSI', 'ASR-001', '0271123458', 1);
END

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
   WHERE object_id = OBJECT_ID('dbo.Kepesertaan_Pasien')
     AND name = 'IX_Kepesertaan_Pasien_pasien_aktif'
)
BEGIN
  CREATE NONCLUSTERED INDEX [IX_Kepesertaan_Pasien_pasien_aktif]
    ON dbo.[Kepesertaan_Pasien]([pasien_id], [berlaku_sampai])
    INCLUDE ([penjamin_id], [no_kartu], [kelas_hak], [berlaku_dari]);
END

-- =====================================================================
-- 4. POIN 1: Komponen Biaya Tagihan & Sinkronisasi Metode Pembayaran Kasir
-- =====================================================================
IF COL_LENGTH('dbo.Tagihan', 'biaya_administrasi') IS NULL
BEGIN
  ALTER TABLE dbo.[Tagihan]
    ADD [biaya_administrasi] DECIMAL(14,2) NOT NULL CONSTRAINT [DF_Tagihan_biaya_administrasi] DEFAULT (0);
END

IF COL_LENGTH('dbo.Tagihan', 'biaya_tambahan') IS NULL
BEGIN
  ALTER TABLE dbo.[Tagihan]
    ADD [biaya_tambahan] DECIMAL(14,2) NOT NULL CONSTRAINT [DF_Tagihan_biaya_tambahan] DEFAULT (0);
END

IF COL_LENGTH('dbo.Tagihan', 'diskon') IS NULL
BEGIN
  ALTER TABLE dbo.[Tagihan]
    ADD [diskon] DECIMAL(14,2) NOT NULL CONSTRAINT [DF_Tagihan_diskon] DEFAULT (0);
END

IF COL_LENGTH('dbo.Tagihan', 'catatan_penyesuaian') IS NULL
BEGIN
  ALTER TABLE dbo.[Tagihan]
    ADD [catatan_penyesuaian] NVARCHAR(255) NULL;
END

IF EXISTS (
  SELECT 1 FROM sys.check_constraints
   WHERE parent_object_id = OBJECT_ID('dbo.Pembayaran')
     AND name = 'CK_Pembayaran_metode'
     AND (definition NOT LIKE '%BPJS%' OR definition NOT LIKE '%ASURANSI%')
)
BEGIN
  ALTER TABLE dbo.[Pembayaran] DROP CONSTRAINT [CK_Pembayaran_metode];
  ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [CK_Pembayaran_metode]
    CHECK ([metode] IN ('TUNAI', 'TRANSFER', 'QRIS', 'KARTU', 'BPJS', 'ASURANSI'));
END

-- Sinkronkan baris Tagihan yang memiliki rincian namun total_tagihan belum selaras
EXEC sp_executesql N'
  ;WITH cte_sum AS (
    SELECT t.tagihan_id,
           CAST(ISNULL(SUM(tr.subtotal), 0) AS DECIMAL(14,2)) AS sum_rincian,
           COUNT(tr.rincian_id) AS cnt_rincian
      FROM dbo.[Tagihan] t
      LEFT JOIN dbo.[Tagihan_Rincian] tr ON tr.tagihan_id = t.tagihan_id
     GROUP BY t.tagihan_id
  )
  UPDATE t
     SET t.total_tagihan = CASE
           WHEN (c.sum_rincian + t.biaya_administrasi + t.biaya_tambahan - t.diskon) < t.total_dibayar
           THEN t.total_dibayar
           ELSE (c.sum_rincian + t.biaya_administrasi + t.biaya_tambahan - t.diskon)
         END,
         t.status = CASE
           WHEN t.total_dibayar >= (c.sum_rincian + t.biaya_administrasi + t.biaya_tambahan - t.diskon)
                AND (c.sum_rincian + t.biaya_administrasi + t.biaya_tambahan - t.diskon) > 0
           THEN ''LUNAS''
           ELSE t.status
         END
    FROM dbo.[Tagihan] t
    JOIN cte_sum c ON c.tagihan_id = t.tagihan_id
   WHERE c.cnt_rincian > 0
     AND t.total_tagihan <> (c.sum_rincian + t.biaya_administrasi + t.biaya_tambahan - t.diskon);
';

COMMIT TRAN;
GO
