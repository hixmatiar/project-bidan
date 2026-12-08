-- =====================================================================
-- 25_pasien_kolom_opsional_nullable.sql
-- Mengizinkan NULL pada kolom Pasien yang tidak diminta saat registrasi
-- / reservasi cepat agar backend tidak perlu mengisi nilai karangan.
-- =====================================================================
USE [MiniWorldRS];
GO

ALTER TABLE dbo.[Pasien] ALTER COLUMN [tempat_lahir] NVARCHAR(100) NULL;
ALTER TABLE dbo.[Pasien] ALTER COLUMN [alamat] NVARCHAR(255) NULL;
ALTER TABLE dbo.[Pasien] ALTER COLUMN [gol_darah] VARCHAR(20) NULL;
ALTER TABLE dbo.[Pasien] ALTER COLUMN [status_pernikahan] VARCHAR(20) NULL;
ALTER TABLE dbo.[Pasien] ALTER COLUMN [pekerjaan] NVARCHAR(100) NULL;
GO
