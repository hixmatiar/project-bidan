-- Migration 21: public education content + profile/contact refresh.
-- Idempotent: safe to run repeatedly against MiniWorldRS.
SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRAN;

IF COL_LENGTH('dbo.Konten_Publik', 'dihapus') IS NULL
BEGIN
    ALTER TABLE dbo.[Konten_Publik] ADD [dihapus] BIT NOT NULL CONSTRAINT [DF_Konten_Publik_dihapus] DEFAULT 0;
END;

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Konten_tipe' AND parent_object_id = OBJECT_ID('dbo.Konten_Publik'))
BEGIN
    ALTER TABLE dbo.[Konten_Publik] DROP CONSTRAINT [CK_Konten_tipe];
END;

ALTER TABLE dbo.[Konten_Publik] ADD CONSTRAINT [CK_Konten_tipe]
    CHECK (tipe IN ('PROFIL','LAYANAN','KONTAK','GALERI','TESTIMONI','EDUKASI'));

-- Profile row (one per tipe).
IF EXISTS (SELECT 1 FROM dbo.[Konten_Publik] WHERE tipe = 'PROFIL')
BEGIN
    UPDATE dbo.[Konten_Publik]
       SET judul = N'Praktik Mandiri Bidan & Pelayanan Umum',
           isi = N'Melayani asuhan kehamilan, persalinan, KB, imunisasi, tumbuh kembang anak, dan konsultasi penyakit umum dalam satu pintu.',
           media_url = '',
           urutan = 1,
           terbit = 1,
           dihapus = 0,
           updated_at = SYSDATETIME()
     WHERE tipe = 'PROFIL';
END
ELSE
BEGIN
    INSERT INTO dbo.[Konten_Publik] (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus)
    VALUES (NEWID(), 'PROFIL', N'Praktik Mandiri Bidan & Pelayanan Umum',
            N'Melayani asuhan kehamilan, persalinan, KB, imunisasi, tumbuh kembang anak, dan konsultasi penyakit umum dalam satu pintu.',
            '', 1, 1, 0);
END;

-- Contact row (one per tipe).
IF EXISTS (SELECT 1 FROM dbo.[Konten_Publik] WHERE tipe = 'KONTAK')
BEGIN
    UPDATE dbo.[Konten_Publik]
       SET judul = N'Hubungi Kami',
           isi = N'Perumahan bougenville lestari Blk. FG - FH No.12, RT.22, Kenali Besar, Simpang rimbo, Kota Jambi, Jambi 36361 | Telepon/WA: 085377998889 | Email: info@bidanriaindrasti.id',
           media_url = '',
           urutan = 2,
           terbit = 1,
           dihapus = 0,
           updated_at = SYSDATETIME()
     WHERE tipe = 'KONTAK';
END
ELSE
BEGIN
    INSERT INTO dbo.[Konten_Publik] (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus)
    VALUES (NEWID(), 'KONTAK', N'Hubungi Kami',
            N'Perumahan bougenville lestari Blk. FG - FH No.12, RT.22, Kenali Besar, Simpang rimbo, Kota Jambi, Jambi 36361 | Telepon/WA: 085377998889 | Email: info@bidanriaindrasti.id',
            '', 2, 1, 0);
END;

-- Education articles (one per title).
IF EXISTS (SELECT 1 FROM dbo.[Konten_Publik] WHERE tipe = 'EDUKASI' AND judul = N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)')
BEGIN
    UPDATE dbo.[Konten_Publik]
       SET isi = N'Pemeriksaan kehamilan rutin membantu memantau kesehatan ibu dan janin, mendeteksi risiko lebih awal, serta memastikan persiapan persalinan yang aman. Jadwalkan ANC sesuai anjuran tenaga kesehatan.',
           media_url = '',
           urutan = 3,
           terbit = 1,
           dihapus = 0,
           updated_at = SYSDATETIME()
     WHERE tipe = 'EDUKASI' AND judul = N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)';
END
ELSE
BEGIN
    INSERT INTO dbo.[Konten_Publik] (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus)
    VALUES (NEWID(), 'EDUKASI', N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)',
            N'Pemeriksaan kehamilan rutin membantu memantau kesehatan ibu dan janin, mendeteksi risiko lebih awal, serta memastikan persiapan persalinan yang aman. Jadwalkan ANC sesuai anjuran tenaga kesehatan.',
            '', 3, 1, 0);
END;

IF EXISTS (SELECT 1 FROM dbo.[Konten_Publik] WHERE tipe = 'EDUKASI' AND judul = N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai')
BEGIN
    UPDATE dbo.[Konten_Publik]
       SET isi = N'Segera hubungi fasilitas kesehatan jika terjadi perdarahan, nyeri perut hebat, demam tinggi, gerakan janin berkurang, atau keluar cairan sebelum waktunya. Jangan menunda pemeriksaan.',
           media_url = '',
           urutan = 4,
           terbit = 1,
           dihapus = 0,
           updated_at = SYSDATETIME()
     WHERE tipe = 'EDUKASI' AND judul = N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai';
END
ELSE
BEGIN
    INSERT INTO dbo.[Konten_Publik] (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus)
    VALUES (NEWID(), 'EDUKASI', N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai',
            N'Segera hubungi fasilitas kesehatan jika terjadi perdarahan, nyeri perut hebat, demam tinggi, gerakan janin berkurang, atau keluar cairan sebelum waktunya. Jangan menunda pemeriksaan.',
            '', 4, 1, 0);
END;

COMMIT;
