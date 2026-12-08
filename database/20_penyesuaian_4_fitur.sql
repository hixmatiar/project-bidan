-- Migrasi Idempotent: 4 Penyesuaian Sistem (Layanan, Alergi di RME, Laporan ke Admin, Konten Publik)
SET NOCOUNT ON;
GO

-- 1. Konten_Publik: perpanjang judul menjadi NVARCHAR(150) dan tambah kolom dihapus untuk membedakan Draf vs Terhapus
IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Konten_Publik' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    IF EXISTS (
        SELECT 1
        FROM sys.columns
        WHERE object_id = OBJECT_ID('dbo.Konten_Publik')
          AND name = 'judul'
          AND max_length < 300 -- NVARCHAR(150) = 300 bytes
    )
    BEGIN
        ALTER TABLE dbo.[Konten_Publik]
        ALTER COLUMN [judul] NVARCHAR(150) NOT NULL;
    END;

    IF COL_LENGTH('dbo.Konten_Publik', 'dihapus') IS NULL
    BEGIN
        ALTER TABLE dbo.[Konten_Publik]
        ADD [dihapus] BIT NOT NULL CONSTRAINT [DF_Konten_Publik_dihapus] DEFAULT 0;
    END;
END;
GO

-- 2. Alergi_Kondisi: tambah kolom opsional kunjungan_id untuk mencatat asal kunjungan saat diinput di RME
IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Alergi_Kondisi' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    IF COL_LENGTH('dbo.Alergi_Kondisi', 'kunjungan_id') IS NULL
    BEGIN
        ALTER TABLE dbo.[Alergi_Kondisi]
        ADD [kunjungan_id] UNIQUEIDENTIFIER NULL;
    END;
END;
GO
