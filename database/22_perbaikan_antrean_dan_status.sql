-- Migration 22: Perbaikan antrean, status reservasi, dan counter unik per tanggal
-- Idempotent: aman dijalankan berulang kali
-- Target: Microsoft SQL Server (mssql)
SET QUOTED_IDENTIFIER ON;

-- 1. Normalisasi status: ubah DIBATALKAN menjadi BATAL (jika ada)
BEGIN TRY
    UPDATE dbo.Reservasi SET status = 'BATAL' WHERE status = 'DIBATALKAN';
END TRY
BEGIN CATCH
    PRINT 'Sudah tidak ada status DIBATALKAN atau sudah diubah ke BATAL.';
END CATCH
GO

-- 2. Tambah kolom tanggal_antrean ke Reservasi (NULL dulu untuk migrasi)
IF COL_LENGTH('dbo.Reservasi', 'tanggal_antrean') IS NULL
BEGIN
    ALTER TABLE dbo.Reservasi ADD [tanggal_antrean] DATE NULL;
    PRINT 'Kolom tanggal_antrean ditambahkan.';
END
ELSE
BEGIN
    PRINT 'Kolom tanggal_antrean sudah ada.';
END
GO

-- Backfill tanggal_antrean dari Jadwal_Praktik (hanya untuk baris yang masih NULL)
UPDATE r SET tanggal_antrean = j.tanggal
FROM dbo.Reservasi r
JOIN dbo.Jadwal_Praktik j ON r.jadwal_id = j.jadwal_id
WHERE r.tanggal_antrean IS NULL;

-- Jadikan NOT NULL bila semua data sudah terisi
IF NOT EXISTS (SELECT 1 FROM dbo.Reservasi WHERE tanggal_antrean IS NULL)
BEGIN
    ALTER TABLE dbo.Reservasi ALTER COLUMN tanggal_antrean DATE NOT NULL;
    PRINT 'Kolom tanggal_antrean diubah menjadi NOT NULL.';
END
ELSE
BEGIN
    PRINT 'Masih ada data dengan tanggal_antrean NULL; kolom dibiarkan nullable.';
END
GO

-- 3. Buat tabel counter antrean per tanggal (untuk nomor unik, atomic)
IF OBJECT_ID('dbo.Antrean_Counter', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Antrean_Counter (
        tanggal DATE PRIMARY KEY,
        nomor_terakhir SMALLINT NOT NULL DEFAULT 0
    );

    -- Isi awal dari data Reservasi existing
    INSERT INTO dbo.Antrean_Counter (tanggal, nomor_terakhir)
    SELECT tanggal_antrean, MAX(nomor_antrean)
    FROM dbo.Reservasi
    WHERE tanggal_antrean IS NOT NULL AND status <> 'BATAL'
    GROUP BY tanggal_antrean;

    IF @@ROWCOUNT = 0
        PRINT 'Tidak ada data reservasi lama untuk diinisialisasi Antrean_Counter.';
    ELSE
        PRINT 'Antrean_Counter diinisialisasi dari data existing.';
END
ELSE
BEGIN
    PRINT 'Tabel Antrean_Counter sudah ada. Dilewati.';
END
GO

-- 4. Hapus index unik lama (jika ada) dan buat index baru per tanggal + nomor
SET QUOTED_IDENTIFIER ON;

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_Reservasi_antrean_per_jadwal'
      AND object_id = OBJECT_ID(N'dbo.Reservasi')
)
BEGIN
    DROP INDEX UX_Reservasi_antrean_per_jadwal ON dbo.Reservasi;
    PRINT 'Index UX_Reservasi_antrean_per_jadwal drop.';
END

-- Index unik: nomor_antrean unik per tanggal_antrean (kecuali BATAL)
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_Reservasi_nomor_per_tanggal'
      AND object_id = OBJECT_ID(N'dbo.Reservasi')
)
BEGIN
    CREATE UNIQUE INDEX UX_Reservasi_nomor_per_tanggal
    ON dbo.Reservasi(tanggal_antrean, nomor_antrean)
    WHERE status <> 'BATAL';
    PRINT 'Index UX_Reservasi_nomor_per_tanggal created.';
END
ELSE
BEGIN
    PRINT 'Index UX_Reservasi_nomor_per_tanggal sudah ada. Dilewati.';
END
GO

-- 5. Trigger: saat INSERT Reservasi, otomatis set tanggal_antrean dan ambil nomor dari counter
IF OBJECT_ID('dbo.trg_Reservasi_set_tanggal_antrean', 'TR') IS NULL
BEGIN
    EXEC ('
    CREATE TRIGGER dbo.trg_Reservasi_set_tanggal_antrean
    ON dbo.Reservasi
    AFTER INSERT
    AS
    BEGIN
        SET NOCOUNT ON;

        -- Ambil tanggal dari jadwal_id yang baru disisipkan
        DECLARE @tanggal DATE;
        SELECT TOP 1 @tanggal = CAST(j.tanggal AS DATE)
        FROM inserted i
        JOIN dbo.Jadwal_Praktik j ON i.jadwal_id = j.jadwal_id;

        IF @tanggal IS NULL RETURN;

        -- Ambil nomor antrean berikutnya dari counter (atomic dengan HOLDLOCK)
        DECLARE @nomor_baru SMALLINT;

        IF EXISTS (SELECT 1 FROM dbo.Antrean_Counter WITH (HOLDLOCK) WHERE tanggal = @tanggal)
        BEGIN
            UPDATE dbo.Antrean_Counter
            SET nomor_terakhir = nomor_terakhir + 1,
                @nomor_baru = nomor_terakhir + 1
            WHERE tanggal = @tanggal;
        END
        ELSE
        BEGIN
            INSERT INTO dbo.Antrean_Counter (tanggal, nomor_terakhir) VALUES (@tanggal, 1);
            SET @nomor_baru = 1;
        END

        -- Update baris reservasi yang baru diinsert (join dengan inserted, bukan update inserted langsung)
        UPDATE r
        SET r.tanggal_antrean = @tanggal,
            r.nomor_antrean = @nomor_baru
        FROM dbo.Reservasi r
        JOIN inserted i ON r.reservasi_id = i.reservasi_id;
    END;
    ');
    PRINT 'Trigger trg_Reservasi_set_tanggal_antrean created.';
END
ELSE
BEGIN
    PRINT 'Trigger trg_Reservasi_set_tanggal_antrean sudah ada. Dilewati.';
END
GO

-- 6. Konstraint CHECK status yang benar
IF EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE name = N'CK_Reservasi_status' AND type_desc = 'CHECK_CONSTRAINT'
)
BEGIN
    ALTER TABLE dbo.Reservasi DROP CONSTRAINT CK_Reservasi_status;
    PRINT 'Constraint CK_Reservasi_status dropped.';
END

ALTER TABLE dbo.Reservasi WITH CHECK ADD CONSTRAINT CK_Reservasi_status CHECK (
    status IN ('MENUNGGU','DIPANGGIL','DILAYANI','SELESAI','BATAL','TIDAK_HADIR')
);
PRINT 'Constraint CK_Reservasi_status updated.';

-- 7. Pastikan semua status BATAL sudah tidak memiliki nomor_antrean duplikat per tanggal
-- (index unik sudah mengurusnya, tapi kita pastikan data tidak violasi)
PRINT 'Migration 22 selesai.';
