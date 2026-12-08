-- Migration 23: nomor antrean murni dari trigger (aman concurrent) + index unik per tanggal
-- Idempotent: aman dijalankan berulang kali
-- Target: Microsoft SQL Server (mssql)
SET QUOTED_IDENTIFIER ON;
SET XACT_ABORT ON;

-- 1. Drop index unik lama agar kolom nomor_antrean bisa dibuat NULLABLE sementara.
IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_Reservasi_nomor_per_tanggal'
      AND object_id = OBJECT_ID(N'dbo.Reservasi')
)
BEGIN
    DROP INDEX UX_Reservasi_nomor_per_tanggal ON dbo.Reservasi;
    PRINT 'Index UX_Reservasi_nomor_per_tanggal drop sementara.';
END
GO

-- 2. INSERT tidak lagi menghitung MAX+1; trigger AFTER INSERT mengisi nomor dari Antrean_Counter.
--    NULL hanya transien di dalam transaksi INSERT (sebelum trigger jalan).
IF EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.Reservasi')
      AND name = N'nomor_antrean'
      AND is_nullable = 0
)
BEGIN
    ALTER TABLE dbo.Reservasi ALTER COLUMN nomor_antrean SMALLINT NULL;
    PRINT 'Kolom nomor_antrean diubah menjadi NULLABLE (diisi trigger).';
END
GO

-- 3. Index unik tetap berlaku untuk baris yang sudah punya nomor; baris BATAL dikecualikan.
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_Reservasi_nomor_per_tanggal'
      AND object_id = OBJECT_ID(N'dbo.Reservasi')
)
BEGIN
    CREATE UNIQUE INDEX UX_Reservasi_nomor_per_tanggal
    ON dbo.Reservasi(tanggal_antrean, nomor_antrean)
    WHERE status <> 'BATAL' AND nomor_antrean IS NOT NULL;
    PRINT 'Index UX_Reservasi_nomor_per_tanggal dibuat (filter nomor_antrean IS NOT NULL).';
END
GO

-- 4. Sinkronkan counter dengan nomor existing agar trigger tidak menabrak index unik.
UPDATE c
   SET c.nomor_terakhir = x.nomor_maks
  FROM dbo.Antrean_Counter c
  JOIN (
        SELECT tanggal_antrean AS tanggal, MAX(nomor_antrean) AS nomor_maks
          FROM dbo.Reservasi
         WHERE status <> 'BATAL' AND nomor_antrean IS NOT NULL AND tanggal_antrean IS NOT NULL
         GROUP BY tanggal_antrean
  ) x ON x.tanggal = c.tanggal
 WHERE c.nomor_terakhir < x.nomor_maks;

INSERT INTO dbo.Antrean_Counter (tanggal, nomor_terakhir)
SELECT x.tanggal, x.nomor_maks
  FROM (
        SELECT tanggal_antrean AS tanggal, MAX(nomor_antrean) AS nomor_maks
          FROM dbo.Reservasi
         WHERE status <> 'BATAL' AND nomor_antrean IS NOT NULL AND tanggal_antrean IS NOT NULL
         GROUP BY tanggal_antrean
  ) x
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Antrean_Counter c WHERE c.tanggal = x.tanggal);
PRINT 'Antrean_Counter disinkronkan dengan nomor_antrean existing.';
GO

-- 5. Ganti pola IF EXISTS (HOLDLOCK) lalu UPDATE yang rawan deadlock konversi S->X
--    saat banyak INSERT bersamaan. UPDATE ... WITH (UPDLOCK, HOLDLOCK) mengambil U lock
--    langsung sehingga transaksi serial pada baris counter tanpa saling menunggu upgrade.
CREATE OR ALTER TRIGGER dbo.trg_Reservasi_set_tanggal_antrean
ON dbo.Reservasi
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @tanggal DATE;
    SELECT TOP 1 @tanggal = CAST(j.tanggal AS DATE)
      FROM inserted i
      JOIN dbo.Jadwal_Praktik j ON i.jadwal_id = j.jadwal_id;

    IF @tanggal IS NULL RETURN;

    DECLARE @nomor_baru SMALLINT = NULL;

    UPDATE dbo.Antrean_Counter WITH (UPDLOCK, HOLDLOCK)
       SET @nomor_baru = nomor_terakhir + 1,
           nomor_terakhir = nomor_terakhir + 1
     WHERE tanggal = @tanggal;

    IF @nomor_baru IS NULL
    BEGIN
        INSERT INTO dbo.Antrean_Counter (tanggal, nomor_terakhir) VALUES (@tanggal, 1);
        SET @nomor_baru = 1;
    END

    UPDATE r
       SET r.tanggal_antrean = @tanggal,
           r.nomor_antrean = @nomor_baru
      FROM dbo.Reservasi r
      JOIN inserted i ON r.reservasi_id = i.reservasi_id;
END;
GO
