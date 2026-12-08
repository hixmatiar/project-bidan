/* Migration 24: Pemisahan Resep vs Penyerahan Obat, Validasi Mutasi Stok, Riwayat & Unik Antrean */

IF COL_LENGTH('dbo.Resep', 'status_penyerahan') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep]
    ADD [status_penyerahan] VARCHAR(30) NULL;
END;
GO

UPDATE dbo.[Resep]
   SET [status_penyerahan] = CASE
     WHEN UPPER(ISNULL([status], '')) = 'DISERAHKAN' THEN 'SUDAH_DISERAHKAN'
     ELSE 'BELUM_DISERAHKAN'
   END
 WHERE [status_penyerahan] IS NULL;
GO

IF COL_LENGTH('dbo.Resep', 'status_penyerahan') IS NOT NULL
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM sys.default_constraints dc
     JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
    WHERE dc.parent_object_id = OBJECT_ID('dbo.Resep') AND c.name = 'status_penyerahan'
  )
  BEGIN
    ALTER TABLE dbo.[Resep] ALTER COLUMN [status_penyerahan] VARCHAR(30) NOT NULL;
    ALTER TABLE dbo.[Resep]
      ADD CONSTRAINT [DF_Resep_status_penyerahan] DEFAULT ('BELUM_DISERAHKAN') FOR [status_penyerahan];
  END;

  IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID('dbo.Resep') AND name = 'CK_Resep_status_penyerahan'
  )
  BEGIN
    ALTER TABLE dbo.[Resep]
      ADD CONSTRAINT [CK_Resep_status_penyerahan]
      CHECK ([status_penyerahan] IN ('BELUM_DISERAHKAN', 'DISERAHKAN_SEBAGIAN', 'SUDAH_DISERAHKAN', 'DITEBUS_LUAR'));
  END;
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'qty_diserahkan') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [qty_diserahkan] DECIMAL(12,2) NOT NULL CONSTRAINT [DF_Resep_Detail_qty_diserahkan] DEFAULT (0);
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'qty_ditebus_luar') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [qty_ditebus_luar] DECIMAL(12,2) NOT NULL CONSTRAINT [DF_Resep_Detail_qty_ditebus_luar] DEFAULT (0);
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'status_penyerahan') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [status_penyerahan] VARCHAR(30) NOT NULL CONSTRAINT [DF_Resep_Detail_status_penyerahan] DEFAULT ('BELUM_DISERAHKAN');
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'sumber_pemenuhan') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [sumber_pemenuhan] VARCHAR(30) NULL;
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'waktu_penyerahan') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [waktu_penyerahan] DATETIME2 NULL;
END;
GO

IF COL_LENGTH('dbo.Resep_Detail', 'diserahkan_oleh') IS NULL
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD [diserahkan_oleh] UNIQUEIDENTIFIER NULL;
END;
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.check_constraints
  WHERE parent_object_id = OBJECT_ID('dbo.Resep_Detail') AND name = 'CK_Resep_Detail_status_penyerahan'
)
BEGIN
  ALTER TABLE dbo.[Resep_Detail]
    ADD CONSTRAINT [CK_Resep_Detail_status_penyerahan]
    CHECK ([status_penyerahan] IN ('BELUM_DISERAHKAN', 'DISERAHKAN_SEBAGIAN', 'SUDAH_DISERAHKAN', 'DITEBUS_LUAR'));
END;
GO

/* Backfill item resep lama yang memang sudah tercatat diserahkan sebelumnya */
UPDATE rd
   SET rd.qty_diserahkan = rd.jumlah,
       rd.status_penyerahan = 'SUDAH_DISERAHKAN',
       rd.sumber_pemenuhan = 'PMB'
  FROM dbo.[Resep_Detail] rd
  JOIN dbo.[Resep] r ON r.resep_id = rd.resep_id
 WHERE UPPER(ISNULL(r.status, '')) = 'DISERAHKAN'
   AND rd.qty_diserahkan = 0
   AND rd.qty_ditebus_luar = 0
   AND rd.status_penyerahan = 'BELUM_DISERAHKAN';
GO

/* Tambah kolom riwayat pembatalan & update pada Reservasi */
IF COL_LENGTH('dbo.Reservasi', 'alasan_batal') IS NULL
BEGIN
  ALTER TABLE dbo.[Reservasi] ADD [alasan_batal] NVARCHAR(500) NULL;
END;
GO

IF COL_LENGTH('dbo.Reservasi', 'dibatalkan_oleh') IS NULL
BEGIN
  ALTER TABLE dbo.[Reservasi] ADD [dibatalkan_oleh] UNIQUEIDENTIFIER NULL;
END;
GO

IF COL_LENGTH('dbo.Reservasi', 'dibatalkan_at') IS NULL
BEGIN
  ALTER TABLE dbo.[Reservasi] ADD [dibatalkan_at] DATETIME2 NULL;
END;
GO

IF COL_LENGTH('dbo.Reservasi', 'updated_at') IS NULL
BEGIN
  ALTER TABLE dbo.[Reservasi] ADD [updated_at] DATETIME2 NULL;
END;
GO

/* Tabel Riwayat Perubahan / Pembatalan / Reschedule Antrean */
IF OBJECT_ID('dbo.Reservasi_Riwayat', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.[Reservasi_Riwayat] (
    [riwayat_id] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [PK_Reservasi_Riwayat] PRIMARY KEY DEFAULT NEWID(),
    [reservasi_id] UNIQUEIDENTIFIER NOT NULL,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [aksi] VARCHAR(30) NOT NULL,
    [jadwal_lama_id] UNIQUEIDENTIFIER NULL,
    [jadwal_baru_id] UNIQUEIDENTIFIER NULL,
    [tanggal_lama] DATE NULL,
    [tanggal_baru] DATE NULL,
    [status_lama] VARCHAR(20) NULL,
    [status_baru] VARCHAR(20) NULL,
    [alasan] NVARCHAR(500) NULL,
    [staf_id] UNIQUEIDENTIFIER NULL,
    [waktu] DATETIME2 NOT NULL CONSTRAINT [DF_Reservasi_Riwayat_waktu] DEFAULT SYSDATETIME()
  );
  CREATE INDEX [IX_Reservasi_Riwayat_reservasi] ON dbo.[Reservasi_Riwayat]([reservasi_id], [waktu] DESC);
END;
GO

/* Unique filtered index mencegah pasien memiliki >1 reservasi aktif pada jadwal/sesi yang sama */
IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE object_id = OBJECT_ID('dbo.Reservasi') AND name = 'UX_Reservasi_pasien_jadwal_aktif'
)
BEGIN
  CREATE UNIQUE INDEX [UX_Reservasi_pasien_jadwal_aktif]
    ON dbo.[Reservasi] ([pasien_id], [jadwal_id])
    WHERE [status] IN ('MENUNGGU', 'DIPANGGIL', 'DILAYANI');
END;
GO
