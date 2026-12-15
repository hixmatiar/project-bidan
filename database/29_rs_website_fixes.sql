-- =====================================================================
-- 29_rs_website_fixes.sql
-- Perbaikan website RS:
--   1) Tambah profesi "Lainnya" (kategori NON_MEDIS)
--   2) Lebarkan Laporan_Insiden.jenis dari VARCHAR(20) ke VARCHAR(50)
-- Idempoten & aman dijalankan berulang di database yang sudah ada.
-- =====================================================================
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

-- 1. Profesi Lainnya
IF NOT EXISTS (SELECT 1 FROM dbo.Profesi WHERE kode = 'LAINNYA')
BEGIN
    INSERT INTO dbo.Profesi (profesi_id, kode, nama, kategori)
    VALUES (NEWID(), 'LAINNYA', N'Lainnya', 'NON_MEDIS');
END
GO

-- 2. Lebarkan jenis laporan insiden (VARCHAR(20) -> VARCHAR(50))
IF COL_LENGTH('dbo.Laporan_Insiden', 'jenis') < 50
BEGIN
    ALTER TABLE dbo.Laporan_Insiden ALTER COLUMN jenis VARCHAR(50) NOT NULL;
END
GO
