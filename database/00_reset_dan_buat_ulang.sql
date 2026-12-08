-- =====================================================================
-- 00_reset_dan_buat_ulang.sql
-- ---------------------------------------------------------------------
-- SKRIP ALL-IN-ONE UNTUK SQL SERVER MANAGEMENT STUDIO (SSMS)
--
-- Cara pakai:
--   1. Buka file ini di SSMS.
--   2. Pastikan terkoneksi ke instance yang benar (mis. localhost).
--   3. Tekan F5 / Execute SATU KALI dari awal sampai akhir.
--      (Tidak perlu SQLCMD mode.)
--
-- Yang dilakukan skrip ini:
--   - Menghapus database lama  : PraktikBidan  (jika ada)
--   - Menghapus database aktif : MiniWorldRS   (dibuat ulang dari nol)
--   - Membuat database baru    : MiniWorldRS
--   - Membuat 97 tabel, fungsi, view, 9 stored procedure,
--     trigger audit, sequence No. RM, dan seluruh data seed/demo.
--
-- PERINGATAN: seluruh data di MiniWorldRS lama akan hilang.
-- =====================================================================
USE master;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

PRINT '>>> Menghapus database lama (PraktikBidan)...';
IF DB_ID(N'PraktikBidan') IS NOT NULL
BEGIN
    ALTER DATABASE [PraktikBidan] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [PraktikBidan];
    PRINT '    PraktikBidan dihapus.';
END
ELSE
    PRINT '    PraktikBidan tidak ditemukan, dilewati.';
GO

PRINT '>>> Menghapus database MiniWorldRS lama...';
IF DB_ID(N'MiniWorldRS') IS NOT NULL
BEGIN
    ALTER DATABASE [MiniWorldRS] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [MiniWorldRS];
    PRINT '    MiniWorldRS lama dihapus.';
END
ELSE
    PRINT '    MiniWorldRS belum ada, dilewati.';
GO

PRINT '>>> Membuat database baru MiniWorldRS...';
CREATE DATABASE [MiniWorldRS];
GO
ALTER DATABASE [MiniWorldRS] SET RECOVERY SIMPLE;
GO
PRINT '    Database baru dibuat.';
GO
-- =====================================================================
-- BAGIAN 1 : TABEL INTI (dari 03_ddl_schema_gabungan.sql)
-- =====================================================================
PRINT '>>> Membuat 95 tabel inti...';
GO
-- =====================================================================
-- 03_ddl_schema_gabungan.sql
-- Mini World Rumah Sakit + praktik mandiri bidan -- 95 tabel.
-- Diturunkan otomatis dari TSD.md Bagian 4.3/4.4 oleh generate_ddl.py.
-- Jalankan pada database kosong, lalu 04, 05, 06, 07, 08.
-- =====================================================================
USE MiniWorldRS;
GO
SET XACT_ABORT ON;
GO

-- No. 1: Rumah_Sakit
CREATE TABLE dbo.[Rumah_Sakit] (
    [rumah_sakit_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode_rs] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [kelas] VARCHAR(20) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [no_izin] VARCHAR(20) NOT NULL,
    [alamat] NVARCHAR(255) NOT NULL,
    [telepon] VARCHAR(16) NOT NULL,
    [direktur_staf_id] UNIQUEIDENTIFIER NULL,
    CONSTRAINT [UQ_Rumah_Sakit_kode_rs] UNIQUE ([kode_rs])
);
GO
-- No. 2: Gedung
CREATE TABLE dbo.[Gedung] (
    [gedung_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [rumah_sakit_id] UNIQUEIDENTIFIER NOT NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jumlah_lantai] SMALLINT NOT NULL
);
GO
-- No. 3: Unit_Pelayanan
CREATE TABLE dbo.[Unit_Pelayanan] (
    [unit_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [rumah_sakit_id] UNIQUEIDENTIFIER NOT NULL,
    [induk_unit_id] UNIQUEIDENTIFIER NULL,
    [kepala_staf_id] UNIQUEIDENTIFIER NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    CONSTRAINT [UQ_Unit_Pelayanan_kode] UNIQUE ([kode])
);
GO
-- No. 4: Ruangan
CREATE TABLE dbo.[Ruangan] (
    [ruangan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [gedung_id] UNIQUEIDENTIFIER NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [lantai] SMALLINT NOT NULL,
    [kapasitas] SMALLINT NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Ruangan_kode] UNIQUE ([kode])
);
GO
-- No. 5: Kelas_Perawatan
CREATE TABLE dbo.[Kelas_Perawatan] (
    [kelas_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [urutan] SMALLINT NOT NULL,
    CONSTRAINT [UQ_Kelas_Perawatan_kode] UNIQUE ([kode])
);
GO
-- No. 6: Tempat_Tidur
CREATE TABLE dbo.[Tempat_Tidur] (
    [bed_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [ruangan_id] UNIQUEIDENTIFIER NOT NULL,
    [kelas_id] UNIQUEIDENTIFIER NOT NULL,
    [no_bed] VARCHAR(30) NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 7: Profesi
CREATE TABLE dbo.[Profesi] (
    [profesi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [kategori] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Profesi_kode] UNIQUE ([kode])
);
GO
-- No. 8: Spesialisasi
CREATE TABLE dbo.[Spesialisasi] (
    [spesialisasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    CONSTRAINT [UQ_Spesialisasi_kode] UNIQUE ([kode])
);
GO
-- No. 9: Staf
CREATE TABLE dbo.[Staf] (
    [staf_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [nip] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis_kelamin] VARCHAR(20) NOT NULL,
    [tgl_lahir] DATE NOT NULL,
    [no_telepon] VARCHAR(16) NOT NULL,
    [alamat] NVARCHAR(255) NOT NULL,
    [profesi_id] UNIQUEIDENTIFIER NOT NULL,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [jabatan] NVARCHAR(100) NOT NULL,
    [status_kepegawaian] VARCHAR(20) NOT NULL,
    [tgl_masuk] DATE NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    [email] VARCHAR(254) NULL,
    CONSTRAINT [UQ_Staf_nip] UNIQUE ([nip])
);
GO
-- No. 10: Staf_Medis
CREATE TABLE dbo.[Staf_Medis] (
    [staf_id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
    [no_str] VARCHAR(30) NOT NULL,
    [masa_berlaku_str] DATE NOT NULL,
    [no_sip] VARCHAR(30) NOT NULL,
    [spesialisasi_id] UNIQUEIDENTIFIER NULL,
    CONSTRAINT [UQ_Staf_Medis_no_str] UNIQUE ([no_str])
);
GO
-- No. 11: Shift
CREATE TABLE dbo.[Shift] (
    [shift_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [nama] NVARCHAR(100) NOT NULL,
    [jam_mulai] TIME(0) NOT NULL,
    [jam_selesai] TIME(0) NOT NULL
);
GO
-- No. 12: Penugasan_Shift
CREATE TABLE dbo.[Penugasan_Shift] (
    [penugasan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [shift_id] UNIQUEIDENTIFIER NOT NULL,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL
);
GO
-- No. 13: Cuti_Staf
CREATE TABLE dbo.[Cuti_Staf] (
    [cuti_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tgl_mulai] DATE NOT NULL,
    [tgl_selesai] DATE NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 14: Peran
CREATE TABLE dbo.[Peran] (
    [peran_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    CONSTRAINT [UQ_Peran_kode] UNIQUE ([kode])
);
GO
-- No. 15: Akun_Pengguna
CREATE TABLE dbo.[Akun_Pengguna] (
    [akun_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [staf_id] UNIQUEIDENTIFIER NULL,
    [peran_id] UNIQUEIDENTIFIER NOT NULL,
    [username] NVARCHAR(50) NOT NULL,
    [password_hash] VARCHAR(100) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    [percobaan_gagal] SMALLINT NOT NULL,
    [terkunci_sampai] DATETIME2 NULL,
    [last_login_at] DATETIME2 NULL,
    [pasien_id] UNIQUEIDENTIFIER NULL,
    [sub_peran] VARCHAR(20) NULL,
    CONSTRAINT [UQ_Akun_Pengguna_username] UNIQUE ([username])
);
GO
-- No. 16: Otp_Reset
CREATE TABLE dbo.[Otp_Reset] (
    [otp_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [akun_id] UNIQUEIDENTIFIER NOT NULL,
    [kode_hash] VARCHAR(100) NOT NULL,
    [expired_at] DATETIME2 NOT NULL,
    [dipakai] BIT NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 17: Pasien
CREATE TABLE dbo.[Pasien] (
    [pasien_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [no_rm] VARCHAR(30) NOT NULL,
    [nik] CHAR(16) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis_kelamin] VARCHAR(20) NOT NULL,
    [tgl_lahir] DATE NOT NULL,
    [tempat_lahir] NVARCHAR(100) NOT NULL,
    [alamat] NVARCHAR(255) NOT NULL,
    [no_telepon] VARCHAR(16) NOT NULL,
    [gol_darah] VARCHAR(20) NOT NULL,
    [status_pernikahan] VARCHAR(20) NOT NULL,
    [pekerjaan] NVARCHAR(100) NOT NULL,
    [ibu_pasien_id] UNIQUEIDENTIFIER NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    [email] VARCHAR(254) NULL,
    CONSTRAINT [UQ_Pasien_no_rm] UNIQUE ([no_rm]),
    CONSTRAINT [UQ_Pasien_nik] UNIQUE ([nik])
);
GO
-- No. 18: Kontak_Darurat
CREATE TABLE dbo.[Kontak_Darurat] (
    [kontak_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [hubungan] VARCHAR(20) NOT NULL,
    [no_telepon] VARCHAR(16) NOT NULL
);
GO
-- No. 19: Penjamin
CREATE TABLE dbo.[Penjamin] (
    [penjamin_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [no_kontrak] VARCHAR(30) NOT NULL,
    [kontak] VARCHAR(16) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1
);
GO
-- No. 20: Kepesertaan_Pasien
CREATE TABLE dbo.[Kepesertaan_Pasien] (
    [kepesertaan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [penjamin_id] UNIQUEIDENTIFIER NOT NULL,
    [no_kartu] VARCHAR(30) NOT NULL,
    [kelas_hak] VARCHAR(20) NOT NULL,
    [berlaku_dari] DATE NOT NULL,
    [berlaku_sampai] DATE NULL
);
GO
-- No. 21: Jadwal_Praktik
CREATE TABLE dbo.[Jadwal_Praktik] (
    [jadwal_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [ruangan_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL,
    [jam_mulai] TIME(0) NOT NULL,
    [jam_selesai] TIME(0) NOT NULL,
    [kuota_maks] SMALLINT NOT NULL,
    [durasi_per_pasien] SMALLINT NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1
);
GO
-- No. 22: Reservasi
CREATE TABLE dbo.[Reservasi] (
    [reservasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [jadwal_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [dibuat_oleh] UNIQUEIDENTIFIER NULL,
    [nomor_antrean] SMALLINT NOT NULL,
    [estimasi_jam] TIME(0) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [metode_daftar] VARCHAR(20) NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 23: Kunjungan
CREATE TABLE dbo.[Kunjungan] (
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [reservasi_id] UNIQUEIDENTIFIER NULL,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [dpjp_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [penjamin_id] UNIQUEIDENTIFIER NOT NULL,
    [koreksi_dari_id] UNIQUEIDENTIFIER NULL,
    [jenis_kunjungan] VARCHAR(20) NOT NULL,
    [tgl_masuk] DATE NOT NULL,
    [tgl_keluar] DATE NULL,
    [cara_keluar] VARCHAR(20) NULL,
    [status] VARCHAR(20) NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 24: Rujukan
CREATE TABLE dbo.[Rujukan] (
    [rujukan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [diagnosa_id] UNIQUEIDENTIFIER NULL,
    [arah] VARCHAR(20) NOT NULL,
    [faskes_asal_tujuan] NVARCHAR(100) NOT NULL,
    [alasan] NVARCHAR(MAX) NOT NULL,
    [no_surat] VARCHAR(30) NOT NULL,
    [tanggal] DATE NOT NULL
);
GO
-- No. 25: Triase
CREATE TABLE dbo.[Triase] (
    [triase_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [level] VARCHAR(20) NOT NULL,
    [keluhan_utama] VARCHAR(20) NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    [keputusan] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Triase_kunjungan_id] UNIQUE ([kunjungan_id])
);
GO
-- No. 26: Rawat_Inap
CREATE TABLE dbo.[Rawat_Inap] (
    [rawat_inap_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [bed_id] UNIQUEIDENTIFIER NOT NULL,
    [tgl_masuk] DATE NOT NULL,
    [tgl_keluar] DATE NULL,
    [alasan_pindah] NVARCHAR(MAX) NULL,
    [catatan_pulang] NVARCHAR(MAX) NULL
);
GO
-- No. 27: Visite
CREATE TABLE dbo.[Visite] (
    [visite_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    [catatan] NVARCHAR(MAX) NULL
);
GO
-- No. 28: Pemeriksaan
CREATE TABLE dbo.[Pemeriksaan] (
    [pemeriksaan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [keluhan] NVARCHAR(MAX) NOT NULL,
    [pemeriksaan_fisik] NVARCHAR(MAX) NOT NULL,
    [asesmen] NVARCHAR(MAX) NOT NULL,
    [rencana] NVARCHAR(MAX) NOT NULL,
    [catatan_bebas] NVARCHAR(MAX) NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 29: Tanda_Vital
CREATE TABLE dbo.[Tanda_Vital] (
    [vital_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pemeriksaan_id] UNIQUEIDENTIFIER NOT NULL,
    [sistolik] SMALLINT NOT NULL,
    [diastolik] SMALLINT NOT NULL,
    [nadi] SMALLINT NOT NULL,
    [suhu] DECIMAL(4,1) NOT NULL,
    [frekuensi_napas] SMALLINT NOT NULL,
    [spo2] SMALLINT NOT NULL,
    [berat_badan] DECIMAL(5,1) NOT NULL,
    [tinggi_badan] DECIMAL(5,1) NOT NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 30: Diagnosa
CREATE TABLE dbo.[Diagnosa] (
    [diagnosa_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode_icd] VARCHAR(30) NULL,
    [nama] NVARCHAR(100) NOT NULL
);
GO
-- No. 31: Kunjungan_Diagnosa
CREATE TABLE dbo.[Kunjungan_Diagnosa] (
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [diagnosa_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [keterangan] NVARCHAR(MAX) NULL,
    CONSTRAINT [PK_Kunjungan_Diagnosa] PRIMARY KEY ([kunjungan_id], [diagnosa_id])
);
GO
-- No. 32: Alergi_Kondisi
CREATE TABLE dbo.[Alergi_Kondisi] (
    [alergi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [obat_id] UNIQUEIDENTIFIER NULL,
    [dicatat_oleh] UNIQUEIDENTIFIER NOT NULL,
    [kategori] VARCHAR(20) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [keterangan] NVARCHAR(MAX) NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 33: Catatan_Keperawatan
CREATE TABLE dbo.[Catatan_Keperawatan] (
    [catatan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [isi] NVARCHAR(MAX) NOT NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 34: Konsultasi
CREATE TABLE dbo.[Konsultasi] (
    [konsultasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [dokter_peminta_id] UNIQUEIDENTIFIER NOT NULL,
    [dokter_tujuan_id] UNIQUEIDENTIFIER NOT NULL,
    [pertanyaan] NVARCHAR(MAX) NOT NULL,
    [jawaban] NVARCHAR(MAX) NULL,
    [waktu] DATETIME2 NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 35: Persetujuan_Tindakan
CREATE TABLE dbo.[Persetujuan_Tindakan] (
    [persetujuan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [pemberi_persetujuan] NVARCHAR(100) NOT NULL,
    [hubungan] VARCHAR(20) NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 36: Dokumen_Medis
CREATE TABLE dbo.[Dokumen_Medis] (
    [dokumen_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [no_dokumen] VARCHAR(30) NOT NULL,
    [isi] NVARCHAR(MAX) NOT NULL,
    [tgl_terbit] DATE NOT NULL,
    CONSTRAINT [UQ_Dokumen_Medis_no_dokumen] UNIQUE ([no_dokumen])
);
GO
-- No. 37: Kehamilan
CREATE TABLE dbo.[Kehamilan] (
    [kehamilan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [hpht] DATE NOT NULL,
    [hpl] DATE NOT NULL,
    [gravida] SMALLINT NOT NULL,
    [paritas] SMALLINT NOT NULL,
    [abortus] SMALLINT NOT NULL,
    [status_risiko] VARCHAR(20) NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 38: Pemeriksaan_ANC
CREATE TABLE dbo.[Pemeriksaan_ANC] (
    [anc_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kehamilan_id] UNIQUEIDENTIFIER NOT NULL,
    [pemeriksaan_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_ke] SMALLINT NOT NULL,
    [usia_kehamilan_minggu] SMALLINT NOT NULL,
    [tinggi_fundus] DECIMAL(4,1) NOT NULL,
    [djj] SMALLINT NOT NULL,
    [letak_janin] VARCHAR(20) NOT NULL,
    [tablet_fe_diberikan] VARCHAR(20) NOT NULL
);
GO
-- No. 39: Persalinan
CREATE TABLE dbo.[Persalinan] (
    [persalinan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kehamilan_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [penolong_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [waktu_persalinan] DATETIME2 NOT NULL,
    [jenis_persalinan] VARCHAR(20) NOT NULL,
    [komplikasi] NVARCHAR(MAX) NULL,
    [kondisi_ibu] VARCHAR(20) NOT NULL
);
GO
-- No. 40: Bayi_Lahir
CREATE TABLE dbo.[Bayi_Lahir] (
    [bayi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [persalinan_id] UNIQUEIDENTIFIER NOT NULL,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [berat_lahir_gram] INT NOT NULL,
    [panjang_lahir_cm] DECIMAL(4,1) NOT NULL,
    [apgar_1] SMALLINT NOT NULL,
    [apgar_5] SMALLINT NOT NULL,
    [kondisi] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Bayi_Lahir_pasien_id] UNIQUE ([pasien_id])
);
GO
-- No. 41: Vaksin
CREATE TABLE dbo.[Vaksin] (
    [vaksin_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jumlah_dosis_standar] SMALLINT NOT NULL,
    [usia_anjuran] VARCHAR(20) NOT NULL
);
GO
-- No. 42: Imunisasi_Pasien
CREATE TABLE dbo.[Imunisasi_Pasien] (
    [imunisasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [vaksin_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [batch_id] UNIQUEIDENTIFIER NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [dosis_ke] SMALLINT NOT NULL,
    [tanggal] DATE NOT NULL
);
GO
-- No. 43: Metode_KB
CREATE TABLE dbo.[Metode_KB] (
    [metode_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [obat_id] UNIQUEIDENTIFIER NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL
);
GO
-- No. 44: Pelayanan_KB
CREATE TABLE dbo.[Pelayanan_KB] (
    [kb_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [metode_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL,
    [kontrol_berikutnya] DATE NULL,
    [efek_samping] NVARCHAR(MAX) NULL
);
GO
-- No. 47: Layanan_Medis
CREATE TABLE dbo.[Layanan_Medis] (
    [layanan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [kategori] VARCHAR(20) NOT NULL,
    [satuan] VARCHAR(20) NOT NULL,
    [kode_icd9] VARCHAR(30) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    CONSTRAINT [UQ_Layanan_Medis_kode] UNIQUE ([kode])
);
GO
-- No. 48: Tindakan_Kunjungan
CREATE TABLE dbo.[Tindakan_Kunjungan] (
    [tindakan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(10,2) NOT NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 49: Paket_Layanan
CREATE TABLE dbo.[Paket_Layanan] (
    [paket_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    CONSTRAINT [UQ_Paket_Layanan_kode] UNIQUE ([kode])
);
GO
-- No. 50: Paket_Detail
CREATE TABLE dbo.[Paket_Detail] (
    [paket_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(10,2) NOT NULL,
    CONSTRAINT [PK_Paket_Detail] PRIMARY KEY ([paket_id], [layanan_id])
);
GO
-- No. 51: Harga_Layanan
CREATE TABLE dbo.[Harga_Layanan] (
    [harga_layanan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [kelas_id] UNIQUEIDENTIFIER NULL,
    [penjamin_id] UNIQUEIDENTIFIER NULL,
    [diubah_oleh] UNIQUEIDENTIFIER NOT NULL,
    [harga] DECIMAL(14,2) NOT NULL,
    [berlaku_dari] DATE NOT NULL,
    [berlaku_sampai] DATE NULL,
    [alasan] NVARCHAR(MAX) NOT NULL
);
GO
-- No. 52: Harga_Paket
CREATE TABLE dbo.[Harga_Paket] (
    [harga_paket_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [paket_id] UNIQUEIDENTIFIER NOT NULL,
    [diubah_oleh] UNIQUEIDENTIFIER NOT NULL,
    [harga] DECIMAL(14,2) NOT NULL,
    [berlaku_dari] DATE NOT NULL,
    [berlaku_sampai] DATE NULL,
    [alasan] NVARCHAR(MAX) NOT NULL
);
GO
-- No. 53: Operasi
CREATE TABLE dbo.[Operasi] (
    [operasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [ruangan_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis_anestesi] VARCHAR(20) NOT NULL,
    [jadwal_mulai] DATETIME2 NOT NULL,
    [waktu_mulai] DATETIME2 NOT NULL,
    [waktu_selesai] DATETIME2 NULL,
    [status] VARCHAR(20) NOT NULL,
    [laporan] NVARCHAR(MAX) NULL
);
GO
-- No. 54: Tim_Operasi
CREATE TABLE dbo.[Tim_Operasi] (
    [operasi_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [peran_operasi] VARCHAR(20) NOT NULL,
    CONSTRAINT [PK_Tim_Operasi] PRIMARY KEY ([operasi_id], [staf_id])
);
GO
-- No. 55: Order_Penunjang
CREATE TABLE dbo.[Order_Penunjang] (
    [order_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_pemesan_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [waktu_order] DATETIME2 NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 56: Order_Penunjang_Detail
CREATE TABLE dbo.[Order_Penunjang_Detail] (
    [order_detail_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [order_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 57: Parameter_Lab
CREATE TABLE dbo.[Parameter_Lab] (
    [parameter_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [satuan] VARCHAR(20) NOT NULL,
    [nilai_rujukan_min] DECIMAL(12,3) NOT NULL,
    [nilai_rujukan_maks] DECIMAL(12,3) NOT NULL
);
GO
-- No. 58: Hasil_Lab
CREATE TABLE dbo.[Hasil_Lab] (
    [hasil_lab_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [order_detail_id] UNIQUEIDENTIFIER NOT NULL,
    [parameter_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [nilai] VARCHAR(50) NOT NULL,
    [flag] VARCHAR(20) NOT NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 59: Hasil_Radiologi
CREATE TABLE dbo.[Hasil_Radiologi] (
    [hasil_rad_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [order_detail_id] UNIQUEIDENTIFIER NOT NULL,
    [radiolog_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [temuan] NVARCHAR(MAX) NOT NULL,
    [kesan] NVARCHAR(MAX) NOT NULL,
    [berkas_gambar] VARCHAR(255) NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    CONSTRAINT [UQ_Hasil_Radiologi_order_detail_id] UNIQUE ([order_detail_id])
);
GO
-- No. 60: Pendonor
CREATE TABLE dbo.[Pendonor] (
    [pendonor_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [nama] NVARCHAR(100) NOT NULL,
    [gol_darah] VARCHAR(20) NOT NULL,
    [rhesus] VARCHAR(20) NOT NULL,
    [tgl_lahir] DATE NOT NULL,
    [no_telepon] VARCHAR(16) NOT NULL
);
GO
-- No. 61: Kantong_Darah
CREATE TABLE dbo.[Kantong_Darah] (
    [kantong_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pendonor_id] UNIQUEIDENTIFIER NULL,
    [no_kantong] VARCHAR(30) NOT NULL,
    [komponen] VARCHAR(20) NOT NULL,
    [gol_darah] VARCHAR(20) NOT NULL,
    [rhesus] VARCHAR(20) NOT NULL,
    [volume_ml] INT NOT NULL,
    [tgl_ambil] DATE NOT NULL,
    [tgl_kedaluwarsa] DATE NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Kantong_Darah_no_kantong] UNIQUE ([no_kantong])
);
GO
-- No. 62: Transfusi
CREATE TABLE dbo.[Transfusi] (
    [transfusi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [kantong_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [waktu_mulai] DATETIME2 NOT NULL,
    [waktu_selesai] DATETIME2 NULL,
    [reaksi] VARCHAR(20) NULL,
    CONSTRAINT [UQ_Transfusi_kantong_id] UNIQUE ([kantong_id])
);
GO
-- No. 63: Obat
CREATE TABLE dbo.[Obat] (
    [obat_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama_generik] NVARCHAR(100) NOT NULL,
    [nama_dagang] NVARCHAR(100) NOT NULL,
    [kategori] VARCHAR(20) NOT NULL,
    [bentuk] VARCHAR(20) NOT NULL,
    [satuan] VARCHAR(20) NOT NULL,
    [kekuatan] VARCHAR(50) NOT NULL,
    [golongan] VARCHAR(20) NOT NULL,
    [stok_minimum] DECIMAL(10,2) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1,
    CONSTRAINT [UQ_Obat_kode] UNIQUE ([kode])
);
GO
-- No. 64: Pemasok
CREATE TABLE dbo.[Pemasok] (
    [pemasok_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [nama] NVARCHAR(100) NOT NULL,
    [alamat] NVARCHAR(255) NOT NULL,
    [kontak] VARCHAR(16) NOT NULL,
    [npwp] VARCHAR(30) NOT NULL,
    [aktif] BIT NOT NULL DEFAULT 1
);
GO
-- No. 65: Gudang
CREATE TABLE dbo.[Gudang] (
    [gudang_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL
);
GO
-- No. 66: Purchase_Order
CREATE TABLE dbo.[Purchase_Order] (
    [po_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pemasok_id] UNIQUEIDENTIFIER NOT NULL,
    [dibuat_oleh] UNIQUEIDENTIFIER NOT NULL,
    [no_po] VARCHAR(30) NOT NULL,
    [tgl] DATE NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Purchase_Order_no_po] UNIQUE ([no_po])
);
GO
-- No. 67: PO_Detail
CREATE TABLE dbo.[PO_Detail] (
    [po_id] UNIQUEIDENTIFIER NOT NULL,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [harga_satuan] DECIMAL(14,2) NOT NULL,
    CONSTRAINT [PK_PO_Detail] PRIMARY KEY ([po_id], [obat_id])
);
GO
-- No. 68: Penerimaan_Barang
CREATE TABLE dbo.[Penerimaan_Barang] (
    [penerimaan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [po_id] UNIQUEIDENTIFIER NULL,
    [pemasok_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [no_faktur] VARCHAR(30) NOT NULL,
    [tgl] DATE NOT NULL
);
GO
-- No. 69: Batch_Obat
CREATE TABLE dbo.[Batch_Obat] (
    [batch_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [penerimaan_id] UNIQUEIDENTIFIER NULL,
    [no_batch] VARCHAR(30) NOT NULL,
    [tgl_kedaluwarsa] DATE NOT NULL,
    [harga_beli] DECIMAL(14,2) NOT NULL,
    [tgl_masuk] DATE NOT NULL
);
GO
-- No. 70: Stok_Batch
CREATE TABLE dbo.[Stok_Batch] (
    [batch_id] UNIQUEIDENTIFIER NOT NULL,
    [gudang_id] UNIQUEIDENTIFIER NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    CONSTRAINT [PK_Stok_Batch] PRIMARY KEY ([batch_id], [gudang_id])
);
GO
-- No. 71: Mutasi_Stok
CREATE TABLE dbo.[Mutasi_Stok] (
    [mutasi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [batch_id] UNIQUEIDENTIFIER NOT NULL,
    [gudang_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    [keterangan] NVARCHAR(MAX) NULL
);
GO
-- No. 72: Resep
CREATE TABLE dbo.[Resep] (
    [resep_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [override_alergi] BIT NOT NULL,
    [alasan_override] NVARCHAR(MAX) NULL
);
GO
-- No. 73: Resep_Detail
CREATE TABLE dbo.[Resep_Detail] (
    [resep_id] UNIQUEIDENTIFIER NOT NULL,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [aturan_pakai] NVARCHAR(MAX) NOT NULL,
    CONSTRAINT [PK_Resep_Detail] PRIMARY KEY ([resep_id], [obat_id])
);
GO
-- No. 74: Pengeluaran_Obat
CREATE TABLE dbo.[Pengeluaran_Obat] (
    [pengeluaran_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [resep_id] UNIQUEIDENTIFIER NOT NULL,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [batch_id] UNIQUEIDENTIFIER NOT NULL,
    [gudang_id] UNIQUEIDENTIFIER NOT NULL,
    [apoteker_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [waktu] DATETIME2 NOT NULL
);
GO
-- No. 75: Stok_Opname
CREATE TABLE dbo.[Stok_Opname] (
    [opname_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [gudang_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 76: Opname_Detail
CREATE TABLE dbo.[Opname_Detail] (
    [opname_id] UNIQUEIDENTIFIER NOT NULL,
    [batch_id] UNIQUEIDENTIFIER NOT NULL,
    [stok_sistem] DECIMAL(10,2) NOT NULL,
    [stok_fisik] DECIMAL(10,2) NOT NULL,
    CONSTRAINT [PK_Opname_Detail] PRIMARY KEY ([opname_id], [batch_id])
);
GO
-- No. 77: Harga_Obat
CREATE TABLE dbo.[Harga_Obat] (
    [harga_obat_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [obat_id] UNIQUEIDENTIFIER NOT NULL,
    [diubah_oleh] UNIQUEIDENTIFIER NOT NULL,
    [harga_jual] DECIMAL(14,2) NOT NULL,
    [berlaku_dari] DATE NOT NULL,
    [berlaku_sampai] DATE NULL,
    [alasan] NVARCHAR(MAX) NOT NULL
);
GO
-- No. 78: Jenis_Diet
CREATE TABLE dbo.[Jenis_Diet] (
    [diet_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [keterangan] NVARCHAR(MAX) NULL,
    CONSTRAINT [UQ_Jenis_Diet_kode] UNIQUE ([kode])
);
GO
-- No. 79: Order_Gizi
CREATE TABLE dbo.[Order_Gizi] (
    [order_gizi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [rawat_inap_id] UNIQUEIDENTIFIER NOT NULL,
    [diet_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [tanggal] DATE NOT NULL,
    [waktu_makan] DATETIME2 NOT NULL,
    [catatan] NVARCHAR(MAX) NULL
);
GO
-- No. 80: Sesi_Terapi
CREATE TABLE dbo.[Sesi_Terapi] (
    [sesi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [aset_id] UNIQUEIDENTIFIER NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [mulai] DATETIME2 NOT NULL,
    [selesai] DATETIME2 NULL,
    [catatan] NVARCHAR(MAX) NULL
);
GO
-- No. 81: Ambulans
CREATE TABLE dbo.[Ambulans] (
    [ambulans_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [aset_id] UNIQUEIDENTIFIER NULL,
    [plat_nomor] VARCHAR(30) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tahun] SMALLINT NOT NULL,
    [kapasitas] SMALLINT NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [tgl_kir_berikutnya] DATE NOT NULL,
    CONSTRAINT [UQ_Ambulans_plat_nomor] UNIQUE ([plat_nomor])
);
GO
-- No. 82: Perjalanan_Ambulans
CREATE TABLE dbo.[Perjalanan_Ambulans] (
    [perjalanan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [ambulans_id] UNIQUEIDENTIFIER NOT NULL,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NULL,
    [layanan_id] UNIQUEIDENTIFIER NOT NULL,
    [sopir_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [pendamping_staf_id] UNIQUEIDENTIFIER NULL,
    [asal] NVARCHAR(255) NOT NULL,
    [tujuan] NVARCHAR(255) NOT NULL,
    [waktu_berangkat] DATETIME2 NOT NULL,
    [waktu_tiba] DATETIME2 NULL,
    [jarak_km] DECIMAL(7,1) NOT NULL,
    [status] VARCHAR(20) NOT NULL
);
GO
-- No. 83: Set_Instrumen
CREATE TABLE dbo.[Set_Instrumen] (
    [set_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [jumlah_item] SMALLINT NOT NULL,
    CONSTRAINT [UQ_Set_Instrumen_kode] UNIQUE ([kode])
);
GO
-- No. 84: Siklus_Sterilisasi
CREATE TABLE dbo.[Siklus_Sterilisasi] (
    [siklus_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [set_id] UNIQUEIDENTIFIER NOT NULL,
    [aset_id] UNIQUEIDENTIFIER NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [metode] VARCHAR(20) NOT NULL,
    [mulai] DATETIME2 NOT NULL,
    [selesai] DATETIME2 NULL,
    [hasil_indikator] NVARCHAR(MAX) NOT NULL
);
GO
-- No. 85: Transaksi_Laundry
CREATE TABLE dbo.[Transaksi_Laundry] (
    [laundry_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis_linen] VARCHAR(20) NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [tgl_kirim] DATE NOT NULL,
    [tgl_selesai] DATE NULL
);
GO
-- No. 86: Limbah
CREATE TABLE dbo.[Limbah] (
    [limbah_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [berat_kg] DECIMAL(8,2) NOT NULL,
    [tgl] DATE NOT NULL,
    [vendor_pengangkut] NVARCHAR(100) NOT NULL
);
GO
-- No. 87: Pemulasaran_Jenazah
CREATE TABLE dbo.[Pemulasaran_Jenazah] (
    [pemulasaran_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [pasien_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NULL,
    [ruangan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [waktu_meninggal] DATETIME2 NOT NULL,
    [penyebab] NVARCHAR(MAX) NOT NULL,
    [waktu_masuk] DATETIME2 NOT NULL,
    [waktu_diserahkan] DATETIME2 NULL,
    [penerima] NVARCHAR(100) NOT NULL
);
GO
-- No. 88: Aset
CREATE TABLE dbo.[Aset] (
    [aset_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [ruangan_id] UNIQUEIDENTIFIER NULL,
    [kode] VARCHAR(30) NOT NULL,
    [nama] NVARCHAR(100) NOT NULL,
    [kategori] VARCHAR(20) NOT NULL,
    [tgl_perolehan] DATE NOT NULL,
    [harga_perolehan] DECIMAL(14,2) NOT NULL,
    [kondisi] VARCHAR(20) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    CONSTRAINT [UQ_Aset_kode] UNIQUE ([kode])
);
GO
-- No. 89: Pemeliharaan_Aset
CREATE TABLE dbo.[Pemeliharaan_Aset] (
    [pemeliharaan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [aset_id] UNIQUEIDENTIFIER NOT NULL,
    [teknisi_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tanggal] DATE NOT NULL,
    [biaya] DECIMAL(14,2) NOT NULL,
    [hasil] NVARCHAR(MAX) NULL,
    [jadwal_berikutnya] DATE NULL
);
GO
-- No. 90: Tagihan
CREATE TABLE dbo.[Tagihan] (
    [tagihan_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [total_tagihan] DECIMAL(14,2) NOT NULL,
    [total_dibayar] DECIMAL(14,2) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [tgl_terbit] DATE NOT NULL,
    CONSTRAINT [UQ_Tagihan_kunjungan_id] UNIQUE ([kunjungan_id])
);
GO
-- No. 91: Tagihan_Rincian
CREATE TABLE dbo.[Tagihan_Rincian] (
    [rincian_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [tagihan_id] UNIQUEIDENTIFIER NOT NULL,
    [obat_id] UNIQUEIDENTIFIER NULL,
    [layanan_id] UNIQUEIDENTIFIER NULL,
    [paket_id] UNIQUEIDENTIFIER NULL,
    [qty] DECIMAL(10,2) NOT NULL,
    [harga_satuan] DECIMAL(14,2) NOT NULL,
    [subtotal] DECIMAL(14,2) NOT NULL
);
GO
-- No. 92: Pembayaran
CREATE TABLE dbo.[Pembayaran] (
    [pembayaran_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [tagihan_id] UNIQUEIDENTIFIER NOT NULL,
    [penjamin_id] UNIQUEIDENTIFIER NOT NULL,
    [kasir_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jumlah] DECIMAL(10,2) NOT NULL,
    [metode] VARCHAR(20) NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [waktu_bayar] DATETIME2 NOT NULL
);
GO
-- No. 93: Klaim_Penjamin
CREATE TABLE dbo.[Klaim_Penjamin] (
    [klaim_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [tagihan_id] UNIQUEIDENTIFIER NOT NULL,
    [penjamin_id] UNIQUEIDENTIFIER NOT NULL,
    [no_sep] VARCHAR(30) NOT NULL,
    [kode_grup_tarif] VARCHAR(30) NOT NULL,
    [tarif_klaim] DECIMAL(14,2) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [tgl_ajuan] DATE NOT NULL,
    [tgl_dibayar] DATE NULL
);
GO
-- No. 94: Notifikasi_Log
CREATE TABLE dbo.[Notifikasi_Log] (
    [notif_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [reservasi_id] UNIQUEIDENTIFIER NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tujuan] NVARCHAR(255) NOT NULL,
    [pesan] NVARCHAR(500) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [retry_count] SMALLINT NOT NULL,
    [waktu_kirim] DATETIME2 NOT NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 95: Konten_Publik
CREATE TABLE dbo.[Konten_Publik] (
    [konten_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [tipe] VARCHAR(20) NOT NULL,
    [judul] NVARCHAR(150) NOT NULL,
    [isi] NVARCHAR(MAX) NOT NULL,
    [media_url] VARCHAR(255) NOT NULL,
    [urutan] SMALLINT NOT NULL,
    [terbit] BIT NOT NULL DEFAULT 1,
    [dihapus] BIT NOT NULL DEFAULT 0,
    [updated_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO
-- No. 96: Audit_Log
CREATE TABLE dbo.[Audit_Log] (
    [log_id] BIGINT IDENTITY(1,1) NOT NULL,
    [akun_id] UNIQUEIDENTIFIER NULL,
    [aksi] VARCHAR(40) NOT NULL,
    [tabel] VARCHAR(40) NOT NULL,
    [id_baris] VARCHAR(40) NOT NULL,
    [nilai_lama] NVARCHAR(MAX) NOT NULL,
    [nilai_baru] NVARCHAR(MAX) NOT NULL,
    [ip_address] VARCHAR(45) NOT NULL,
    [waktu] DATETIME2 NOT NULL,
    [user_ref] NVARCHAR(50) NULL,
    [keterangan] NVARCHAR(200) NULL
);
GO
-- No. 97: Laporan_Insiden
CREATE TABLE dbo.[Laporan_Insiden] (
    [insiden_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [kunjungan_id] UNIQUEIDENTIFIER NULL,
    [unit_id] UNIQUEIDENTIFIER NOT NULL,
    [pelapor_staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tingkat_keparahan] VARCHAR(20) NOT NULL,
    [deskripsi] NVARCHAR(MAX) NOT NULL,
    [tindak_lanjut] NVARCHAR(MAX) NULL,
    [status] VARCHAR(20) NOT NULL,
    [tgl] DATE NOT NULL
);
GO


GO
-- =====================================================================
-- BAGIAN 2 : TABEL EKSTENSI KIA (dari 04_ddl_ekstensi_bidan_v3.sql)
-- =====================================================================
PRINT '>>> Membuat 2 tabel ekstensi (Asuhan_BBL, Pemeriksaan_Bayi)...';
GO
-- =====================================================================
-- 04_ddl_ekstensi_bidan_v3.sql
-- Ekstensi KIA: 2 tabel asuhan bayi baru lahir (total 97 tabel).
-- (Kolom v3 lain -- email, pasien_id, sub_peran, catatan_pulang, CHECK
--  peran 5 role -- sudah final di 03, lihat catatan generate_ddl.py)
-- =====================================================================
USE MiniWorldRS;
GO

-- No. 45: Asuhan_BBL
CREATE TABLE dbo.[Asuhan_BBL] (
    [asuhan_bbl_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [bayi_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [imd] BIT NOT NULL DEFAULT 0,
    [vit_k1] BIT NOT NULL DEFAULT 0,
    [salep_mata] BIT NOT NULL DEFAULT 0,
    [hb0] BIT NOT NULL DEFAULT 0,
    [keadaan_umum] VARCHAR(20) NOT NULL,
    [catatan] NVARCHAR(500) NULL,
    [dicatat_pada] DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT [UQ_Asuhan_BBL_bayi_id] UNIQUE ([bayi_id])
);
GO
-- No. 46: Pemeriksaan_Bayi
CREATE TABLE dbo.[Pemeriksaan_Bayi] (
    [pemeriksaan_bayi_id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    [bayi_id] UNIQUEIDENTIFIER NOT NULL,
    [kunjungan_id] UNIQUEIDENTIFIER NOT NULL,
    [staf_id] UNIQUEIDENTIFIER NOT NULL,
    [jenis] VARCHAR(20) NOT NULL,
    [tgl_pemeriksaan] DATE NOT NULL,
    [berat_gram] INT NOT NULL,
    [panjang_cm] DECIMAL(4,1) NOT NULL,
    [lingkar_kepala_cm] DECIMAL(4,1) NULL,
    [suhu_c] DECIMAL(3,1) NULL,
    [kondisi_tali_pusat] VARCHAR(20) NULL,
    [menyusu] VARCHAR(20) NULL,
    [ikterus] BIT NOT NULL DEFAULT 0,
    [tanda_bahaya] BIT NOT NULL DEFAULT 0,
    [tgl_kontrol_berikutnya] DATE NULL,
    [catatan] NVARCHAR(500) NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO


GO
-- =====================================================================
-- BAGIAN 3 : FOREIGN KEY (194 relasi)
-- =====================================================================
PRINT '>>> Membuat foreign key...';
GO
-- ===== Foreign keys (ditambahkan setelah semua tabel ada => siklus aman) =====
ALTER TABLE dbo.[Rumah_Sakit] ADD CONSTRAINT [FK_Rumah_Sakit_direktur_staf_id] FOREIGN KEY ([direktur_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Gedung] ADD CONSTRAINT [FK_Gedung_rumah_sakit_id] FOREIGN KEY ([rumah_sakit_id]) REFERENCES dbo.[Rumah_Sakit] ([rumah_sakit_id]);
ALTER TABLE dbo.[Unit_Pelayanan] ADD CONSTRAINT [FK_Unit_Pelayanan_rumah_sakit_id] FOREIGN KEY ([rumah_sakit_id]) REFERENCES dbo.[Rumah_Sakit] ([rumah_sakit_id]);
ALTER TABLE dbo.[Unit_Pelayanan] ADD CONSTRAINT [FK_Unit_Pelayanan_induk_unit_id] FOREIGN KEY ([induk_unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Unit_Pelayanan] ADD CONSTRAINT [FK_Unit_Pelayanan_kepala_staf_id] FOREIGN KEY ([kepala_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Ruangan] ADD CONSTRAINT [FK_Ruangan_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Ruangan] ADD CONSTRAINT [FK_Ruangan_gedung_id] FOREIGN KEY ([gedung_id]) REFERENCES dbo.[Gedung] ([gedung_id]);
ALTER TABLE dbo.[Tempat_Tidur] ADD CONSTRAINT [FK_Tempat_Tidur_ruangan_id] FOREIGN KEY ([ruangan_id]) REFERENCES dbo.[Ruangan] ([ruangan_id]);
ALTER TABLE dbo.[Tempat_Tidur] ADD CONSTRAINT [FK_Tempat_Tidur_kelas_id] FOREIGN KEY ([kelas_id]) REFERENCES dbo.[Kelas_Perawatan] ([kelas_id]);
ALTER TABLE dbo.[Staf] ADD CONSTRAINT [FK_Staf_profesi_id] FOREIGN KEY ([profesi_id]) REFERENCES dbo.[Profesi] ([profesi_id]);
ALTER TABLE dbo.[Staf] ADD CONSTRAINT [FK_Staf_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Staf_Medis] ADD CONSTRAINT [FK_Staf_Medis_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Staf_Medis] ADD CONSTRAINT [FK_Staf_Medis_spesialisasi_id] FOREIGN KEY ([spesialisasi_id]) REFERENCES dbo.[Spesialisasi] ([spesialisasi_id]);
ALTER TABLE dbo.[Penugasan_Shift] ADD CONSTRAINT [FK_Penugasan_Shift_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Penugasan_Shift] ADD CONSTRAINT [FK_Penugasan_Shift_shift_id] FOREIGN KEY ([shift_id]) REFERENCES dbo.[Shift] ([shift_id]);
ALTER TABLE dbo.[Penugasan_Shift] ADD CONSTRAINT [FK_Penugasan_Shift_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Cuti_Staf] ADD CONSTRAINT [FK_Cuti_Staf_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Akun_Pengguna] ADD CONSTRAINT [FK_Akun_Pengguna_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Akun_Pengguna] ADD CONSTRAINT [FK_Akun_Pengguna_peran_id] FOREIGN KEY ([peran_id]) REFERENCES dbo.[Peran] ([peran_id]);
ALTER TABLE dbo.[Akun_Pengguna] ADD CONSTRAINT [FK_Akun_Pengguna_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Otp_Reset] ADD CONSTRAINT [FK_Otp_Reset_akun_id] FOREIGN KEY ([akun_id]) REFERENCES dbo.[Akun_Pengguna] ([akun_id]);
ALTER TABLE dbo.[Pasien] ADD CONSTRAINT [FK_Pasien_ibu_pasien_id] FOREIGN KEY ([ibu_pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Kontak_Darurat] ADD CONSTRAINT [FK_Kontak_Darurat_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Kepesertaan_Pasien] ADD CONSTRAINT [FK_Kepesertaan_Pasien_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Kepesertaan_Pasien] ADD CONSTRAINT [FK_Kepesertaan_Pasien_penjamin_id] FOREIGN KEY ([penjamin_id]) REFERENCES dbo.[Penjamin] ([penjamin_id]);
ALTER TABLE dbo.[Jadwal_Praktik] ADD CONSTRAINT [FK_Jadwal_Praktik_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Jadwal_Praktik] ADD CONSTRAINT [FK_Jadwal_Praktik_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Jadwal_Praktik] ADD CONSTRAINT [FK_Jadwal_Praktik_ruangan_id] FOREIGN KEY ([ruangan_id]) REFERENCES dbo.[Ruangan] ([ruangan_id]);
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [FK_Reservasi_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [FK_Reservasi_jadwal_id] FOREIGN KEY ([jadwal_id]) REFERENCES dbo.[Jadwal_Praktik] ([jadwal_id]);
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [FK_Reservasi_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [FK_Reservasi_dibuat_oleh] FOREIGN KEY ([dibuat_oleh]) REFERENCES dbo.[Akun_Pengguna] ([akun_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_reservasi_id] FOREIGN KEY ([reservasi_id]) REFERENCES dbo.[Reservasi] ([reservasi_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_dpjp_staf_id] FOREIGN KEY ([dpjp_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_penjamin_id] FOREIGN KEY ([penjamin_id]) REFERENCES dbo.[Penjamin] ([penjamin_id]);
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [FK_Kunjungan_koreksi_dari_id] FOREIGN KEY ([koreksi_dari_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Rujukan] ADD CONSTRAINT [FK_Rujukan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Rujukan] ADD CONSTRAINT [FK_Rujukan_diagnosa_id] FOREIGN KEY ([diagnosa_id]) REFERENCES dbo.[Diagnosa] ([diagnosa_id]);
ALTER TABLE dbo.[Triase] ADD CONSTRAINT [FK_Triase_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Triase] ADD CONSTRAINT [FK_Triase_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Rawat_Inap] ADD CONSTRAINT [FK_Rawat_Inap_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Rawat_Inap] ADD CONSTRAINT [FK_Rawat_Inap_bed_id] FOREIGN KEY ([bed_id]) REFERENCES dbo.[Tempat_Tidur] ([bed_id]);
ALTER TABLE dbo.[Visite] ADD CONSTRAINT [FK_Visite_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Visite] ADD CONSTRAINT [FK_Visite_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Pemeriksaan] ADD CONSTRAINT [FK_Pemeriksaan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Pemeriksaan] ADD CONSTRAINT [FK_Pemeriksaan_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Tanda_Vital] ADD CONSTRAINT [FK_Tanda_Vital_pemeriksaan_id] FOREIGN KEY ([pemeriksaan_id]) REFERENCES dbo.[Pemeriksaan] ([pemeriksaan_id]);
ALTER TABLE dbo.[Kunjungan_Diagnosa] ADD CONSTRAINT [FK_Kunjungan_Diagnosa_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Kunjungan_Diagnosa] ADD CONSTRAINT [FK_Kunjungan_Diagnosa_diagnosa_id] FOREIGN KEY ([diagnosa_id]) REFERENCES dbo.[Diagnosa] ([diagnosa_id]);
ALTER TABLE dbo.[Alergi_Kondisi] ADD CONSTRAINT [FK_Alergi_Kondisi_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Alergi_Kondisi] ADD CONSTRAINT [FK_Alergi_Kondisi_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Alergi_Kondisi] ADD CONSTRAINT [FK_Alergi_Kondisi_dicatat_oleh] FOREIGN KEY ([dicatat_oleh]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Catatan_Keperawatan] ADD CONSTRAINT [FK_Catatan_Keperawatan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Catatan_Keperawatan] ADD CONSTRAINT [FK_Catatan_Keperawatan_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Konsultasi] ADD CONSTRAINT [FK_Konsultasi_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Konsultasi] ADD CONSTRAINT [FK_Konsultasi_dokter_peminta_id] FOREIGN KEY ([dokter_peminta_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Konsultasi] ADD CONSTRAINT [FK_Konsultasi_dokter_tujuan_id] FOREIGN KEY ([dokter_tujuan_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Persetujuan_Tindakan] ADD CONSTRAINT [FK_Persetujuan_Tindakan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Persetujuan_Tindakan] ADD CONSTRAINT [FK_Persetujuan_Tindakan_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Persetujuan_Tindakan] ADD CONSTRAINT [FK_Persetujuan_Tindakan_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Dokumen_Medis] ADD CONSTRAINT [FK_Dokumen_Medis_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Dokumen_Medis] ADD CONSTRAINT [FK_Dokumen_Medis_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Kehamilan] ADD CONSTRAINT [FK_Kehamilan_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Pemeriksaan_ANC] ADD CONSTRAINT [FK_Pemeriksaan_ANC_kehamilan_id] FOREIGN KEY ([kehamilan_id]) REFERENCES dbo.[Kehamilan] ([kehamilan_id]);
ALTER TABLE dbo.[Pemeriksaan_ANC] ADD CONSTRAINT [FK_Pemeriksaan_ANC_pemeriksaan_id] FOREIGN KEY ([pemeriksaan_id]) REFERENCES dbo.[Pemeriksaan] ([pemeriksaan_id]);
ALTER TABLE dbo.[Persalinan] ADD CONSTRAINT [FK_Persalinan_kehamilan_id] FOREIGN KEY ([kehamilan_id]) REFERENCES dbo.[Kehamilan] ([kehamilan_id]);
ALTER TABLE dbo.[Persalinan] ADD CONSTRAINT [FK_Persalinan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Persalinan] ADD CONSTRAINT [FK_Persalinan_penolong_staf_id] FOREIGN KEY ([penolong_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Bayi_Lahir] ADD CONSTRAINT [FK_Bayi_Lahir_persalinan_id] FOREIGN KEY ([persalinan_id]) REFERENCES dbo.[Persalinan] ([persalinan_id]);
ALTER TABLE dbo.[Bayi_Lahir] ADD CONSTRAINT [FK_Bayi_Lahir_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Vaksin] ADD CONSTRAINT [FK_Vaksin_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Imunisasi_Pasien] ADD CONSTRAINT [FK_Imunisasi_Pasien_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Imunisasi_Pasien] ADD CONSTRAINT [FK_Imunisasi_Pasien_vaksin_id] FOREIGN KEY ([vaksin_id]) REFERENCES dbo.[Vaksin] ([vaksin_id]);
ALTER TABLE dbo.[Imunisasi_Pasien] ADD CONSTRAINT [FK_Imunisasi_Pasien_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Imunisasi_Pasien] ADD CONSTRAINT [FK_Imunisasi_Pasien_batch_id] FOREIGN KEY ([batch_id]) REFERENCES dbo.[Batch_Obat] ([batch_id]);
ALTER TABLE dbo.[Imunisasi_Pasien] ADD CONSTRAINT [FK_Imunisasi_Pasien_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Metode_KB] ADD CONSTRAINT [FK_Metode_KB_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Pelayanan_KB] ADD CONSTRAINT [FK_Pelayanan_KB_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Pelayanan_KB] ADD CONSTRAINT [FK_Pelayanan_KB_metode_id] FOREIGN KEY ([metode_id]) REFERENCES dbo.[Metode_KB] ([metode_id]);
ALTER TABLE dbo.[Pelayanan_KB] ADD CONSTRAINT [FK_Pelayanan_KB_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Asuhan_BBL] ADD CONSTRAINT [FK_Asuhan_BBL_bayi_id] FOREIGN KEY ([bayi_id]) REFERENCES dbo.[Bayi_Lahir] ([bayi_id]);
ALTER TABLE dbo.[Asuhan_BBL] ADD CONSTRAINT [FK_Asuhan_BBL_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [FK_Pemeriksaan_Bayi_bayi_id] FOREIGN KEY ([bayi_id]) REFERENCES dbo.[Bayi_Lahir] ([bayi_id]);
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [FK_Pemeriksaan_Bayi_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [FK_Pemeriksaan_Bayi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Layanan_Medis] ADD CONSTRAINT [FK_Layanan_Medis_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Tindakan_Kunjungan] ADD CONSTRAINT [FK_Tindakan_Kunjungan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Tindakan_Kunjungan] ADD CONSTRAINT [FK_Tindakan_Kunjungan_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Tindakan_Kunjungan] ADD CONSTRAINT [FK_Tindakan_Kunjungan_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Paket_Detail] ADD CONSTRAINT [FK_Paket_Detail_paket_id] FOREIGN KEY ([paket_id]) REFERENCES dbo.[Paket_Layanan] ([paket_id]);
ALTER TABLE dbo.[Paket_Detail] ADD CONSTRAINT [FK_Paket_Detail_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Harga_Layanan] ADD CONSTRAINT [FK_Harga_Layanan_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Harga_Layanan] ADD CONSTRAINT [FK_Harga_Layanan_kelas_id] FOREIGN KEY ([kelas_id]) REFERENCES dbo.[Kelas_Perawatan] ([kelas_id]);
ALTER TABLE dbo.[Harga_Layanan] ADD CONSTRAINT [FK_Harga_Layanan_penjamin_id] FOREIGN KEY ([penjamin_id]) REFERENCES dbo.[Penjamin] ([penjamin_id]);
ALTER TABLE dbo.[Harga_Layanan] ADD CONSTRAINT [FK_Harga_Layanan_diubah_oleh] FOREIGN KEY ([diubah_oleh]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Harga_Paket] ADD CONSTRAINT [FK_Harga_Paket_paket_id] FOREIGN KEY ([paket_id]) REFERENCES dbo.[Paket_Layanan] ([paket_id]);
ALTER TABLE dbo.[Harga_Paket] ADD CONSTRAINT [FK_Harga_Paket_diubah_oleh] FOREIGN KEY ([diubah_oleh]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Operasi] ADD CONSTRAINT [FK_Operasi_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Operasi] ADD CONSTRAINT [FK_Operasi_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Operasi] ADD CONSTRAINT [FK_Operasi_ruangan_id] FOREIGN KEY ([ruangan_id]) REFERENCES dbo.[Ruangan] ([ruangan_id]);
ALTER TABLE dbo.[Tim_Operasi] ADD CONSTRAINT [FK_Tim_Operasi_operasi_id] FOREIGN KEY ([operasi_id]) REFERENCES dbo.[Operasi] ([operasi_id]);
ALTER TABLE dbo.[Tim_Operasi] ADD CONSTRAINT [FK_Tim_Operasi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Order_Penunjang] ADD CONSTRAINT [FK_Order_Penunjang_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Order_Penunjang] ADD CONSTRAINT [FK_Order_Penunjang_staf_pemesan_id] FOREIGN KEY ([staf_pemesan_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Order_Penunjang_Detail] ADD CONSTRAINT [FK_Order_Penunjang_Detail_order_id] FOREIGN KEY ([order_id]) REFERENCES dbo.[Order_Penunjang] ([order_id]);
ALTER TABLE dbo.[Order_Penunjang_Detail] ADD CONSTRAINT [FK_Order_Penunjang_Detail_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Parameter_Lab] ADD CONSTRAINT [FK_Parameter_Lab_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Hasil_Lab] ADD CONSTRAINT [FK_Hasil_Lab_order_detail_id] FOREIGN KEY ([order_detail_id]) REFERENCES dbo.[Order_Penunjang_Detail] ([order_detail_id]);
ALTER TABLE dbo.[Hasil_Lab] ADD CONSTRAINT [FK_Hasil_Lab_parameter_id] FOREIGN KEY ([parameter_id]) REFERENCES dbo.[Parameter_Lab] ([parameter_id]);
ALTER TABLE dbo.[Hasil_Lab] ADD CONSTRAINT [FK_Hasil_Lab_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Hasil_Radiologi] ADD CONSTRAINT [FK_Hasil_Radiologi_order_detail_id] FOREIGN KEY ([order_detail_id]) REFERENCES dbo.[Order_Penunjang_Detail] ([order_detail_id]);
ALTER TABLE dbo.[Hasil_Radiologi] ADD CONSTRAINT [FK_Hasil_Radiologi_radiolog_staf_id] FOREIGN KEY ([radiolog_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Kantong_Darah] ADD CONSTRAINT [FK_Kantong_Darah_pendonor_id] FOREIGN KEY ([pendonor_id]) REFERENCES dbo.[Pendonor] ([pendonor_id]);
ALTER TABLE dbo.[Transfusi] ADD CONSTRAINT [FK_Transfusi_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Transfusi] ADD CONSTRAINT [FK_Transfusi_kantong_id] FOREIGN KEY ([kantong_id]) REFERENCES dbo.[Kantong_Darah] ([kantong_id]);
ALTER TABLE dbo.[Transfusi] ADD CONSTRAINT [FK_Transfusi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Gudang] ADD CONSTRAINT [FK_Gudang_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Purchase_Order] ADD CONSTRAINT [FK_Purchase_Order_pemasok_id] FOREIGN KEY ([pemasok_id]) REFERENCES dbo.[Pemasok] ([pemasok_id]);
ALTER TABLE dbo.[Purchase_Order] ADD CONSTRAINT [FK_Purchase_Order_dibuat_oleh] FOREIGN KEY ([dibuat_oleh]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[PO_Detail] ADD CONSTRAINT [FK_PO_Detail_po_id] FOREIGN KEY ([po_id]) REFERENCES dbo.[Purchase_Order] ([po_id]);
ALTER TABLE dbo.[PO_Detail] ADD CONSTRAINT [FK_PO_Detail_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Penerimaan_Barang] ADD CONSTRAINT [FK_Penerimaan_Barang_po_id] FOREIGN KEY ([po_id]) REFERENCES dbo.[Purchase_Order] ([po_id]);
ALTER TABLE dbo.[Penerimaan_Barang] ADD CONSTRAINT [FK_Penerimaan_Barang_pemasok_id] FOREIGN KEY ([pemasok_id]) REFERENCES dbo.[Pemasok] ([pemasok_id]);
ALTER TABLE dbo.[Penerimaan_Barang] ADD CONSTRAINT [FK_Penerimaan_Barang_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Batch_Obat] ADD CONSTRAINT [FK_Batch_Obat_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Batch_Obat] ADD CONSTRAINT [FK_Batch_Obat_penerimaan_id] FOREIGN KEY ([penerimaan_id]) REFERENCES dbo.[Penerimaan_Barang] ([penerimaan_id]);
ALTER TABLE dbo.[Stok_Batch] ADD CONSTRAINT [FK_Stok_Batch_batch_id] FOREIGN KEY ([batch_id]) REFERENCES dbo.[Batch_Obat] ([batch_id]);
ALTER TABLE dbo.[Stok_Batch] ADD CONSTRAINT [FK_Stok_Batch_gudang_id] FOREIGN KEY ([gudang_id]) REFERENCES dbo.[Gudang] ([gudang_id]);
ALTER TABLE dbo.[Mutasi_Stok] ADD CONSTRAINT [FK_Mutasi_Stok_batch_id] FOREIGN KEY ([batch_id]) REFERENCES dbo.[Batch_Obat] ([batch_id]);
ALTER TABLE dbo.[Mutasi_Stok] ADD CONSTRAINT [FK_Mutasi_Stok_gudang_id] FOREIGN KEY ([gudang_id]) REFERENCES dbo.[Gudang] ([gudang_id]);
ALTER TABLE dbo.[Mutasi_Stok] ADD CONSTRAINT [FK_Mutasi_Stok_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Mutasi_Stok] ADD CONSTRAINT [FK_Mutasi_Stok_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Resep] ADD CONSTRAINT [FK_Resep_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Resep] ADD CONSTRAINT [FK_Resep_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Resep_Detail] ADD CONSTRAINT [FK_Resep_Detail_resep_id] FOREIGN KEY ([resep_id]) REFERENCES dbo.[Resep] ([resep_id]);
ALTER TABLE dbo.[Resep_Detail] ADD CONSTRAINT [FK_Resep_Detail_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Pengeluaran_Obat] ADD CONSTRAINT [FK_Pengeluaran_Obat_resep_id] FOREIGN KEY ([resep_id]) REFERENCES dbo.[Resep] ([resep_id]);
ALTER TABLE dbo.[Pengeluaran_Obat] ADD CONSTRAINT [FK_Pengeluaran_Obat_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Pengeluaran_Obat] ADD CONSTRAINT [FK_Pengeluaran_Obat_batch_id] FOREIGN KEY ([batch_id]) REFERENCES dbo.[Batch_Obat] ([batch_id]);
ALTER TABLE dbo.[Pengeluaran_Obat] ADD CONSTRAINT [FK_Pengeluaran_Obat_gudang_id] FOREIGN KEY ([gudang_id]) REFERENCES dbo.[Gudang] ([gudang_id]);
ALTER TABLE dbo.[Pengeluaran_Obat] ADD CONSTRAINT [FK_Pengeluaran_Obat_apoteker_staf_id] FOREIGN KEY ([apoteker_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Stok_Opname] ADD CONSTRAINT [FK_Stok_Opname_gudang_id] FOREIGN KEY ([gudang_id]) REFERENCES dbo.[Gudang] ([gudang_id]);
ALTER TABLE dbo.[Stok_Opname] ADD CONSTRAINT [FK_Stok_Opname_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Opname_Detail] ADD CONSTRAINT [FK_Opname_Detail_opname_id] FOREIGN KEY ([opname_id]) REFERENCES dbo.[Stok_Opname] ([opname_id]);
ALTER TABLE dbo.[Opname_Detail] ADD CONSTRAINT [FK_Opname_Detail_batch_id] FOREIGN KEY ([batch_id]) REFERENCES dbo.[Batch_Obat] ([batch_id]);
ALTER TABLE dbo.[Harga_Obat] ADD CONSTRAINT [FK_Harga_Obat_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Harga_Obat] ADD CONSTRAINT [FK_Harga_Obat_diubah_oleh] FOREIGN KEY ([diubah_oleh]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Order_Gizi] ADD CONSTRAINT [FK_Order_Gizi_rawat_inap_id] FOREIGN KEY ([rawat_inap_id]) REFERENCES dbo.[Rawat_Inap] ([rawat_inap_id]);
ALTER TABLE dbo.[Order_Gizi] ADD CONSTRAINT [FK_Order_Gizi_diet_id] FOREIGN KEY ([diet_id]) REFERENCES dbo.[Jenis_Diet] ([diet_id]);
ALTER TABLE dbo.[Order_Gizi] ADD CONSTRAINT [FK_Order_Gizi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Sesi_Terapi] ADD CONSTRAINT [FK_Sesi_Terapi_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Sesi_Terapi] ADD CONSTRAINT [FK_Sesi_Terapi_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Sesi_Terapi] ADD CONSTRAINT [FK_Sesi_Terapi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Sesi_Terapi] ADD CONSTRAINT [FK_Sesi_Terapi_aset_id] FOREIGN KEY ([aset_id]) REFERENCES dbo.[Aset] ([aset_id]);
ALTER TABLE dbo.[Ambulans] ADD CONSTRAINT [FK_Ambulans_aset_id] FOREIGN KEY ([aset_id]) REFERENCES dbo.[Aset] ([aset_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_ambulans_id] FOREIGN KEY ([ambulans_id]) REFERENCES dbo.[Ambulans] ([ambulans_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_sopir_staf_id] FOREIGN KEY ([sopir_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Perjalanan_Ambulans] ADD CONSTRAINT [FK_Perjalanan_Ambulans_pendamping_staf_id] FOREIGN KEY ([pendamping_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Set_Instrumen] ADD CONSTRAINT [FK_Set_Instrumen_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Siklus_Sterilisasi] ADD CONSTRAINT [FK_Siklus_Sterilisasi_set_id] FOREIGN KEY ([set_id]) REFERENCES dbo.[Set_Instrumen] ([set_id]);
ALTER TABLE dbo.[Siklus_Sterilisasi] ADD CONSTRAINT [FK_Siklus_Sterilisasi_aset_id] FOREIGN KEY ([aset_id]) REFERENCES dbo.[Aset] ([aset_id]);
ALTER TABLE dbo.[Siklus_Sterilisasi] ADD CONSTRAINT [FK_Siklus_Sterilisasi_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Transaksi_Laundry] ADD CONSTRAINT [FK_Transaksi_Laundry_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Transaksi_Laundry] ADD CONSTRAINT [FK_Transaksi_Laundry_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Limbah] ADD CONSTRAINT [FK_Limbah_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Limbah] ADD CONSTRAINT [FK_Limbah_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Pemulasaran_Jenazah] ADD CONSTRAINT [FK_Pemulasaran_Jenazah_pasien_id] FOREIGN KEY ([pasien_id]) REFERENCES dbo.[Pasien] ([pasien_id]);
ALTER TABLE dbo.[Pemulasaran_Jenazah] ADD CONSTRAINT [FK_Pemulasaran_Jenazah_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Pemulasaran_Jenazah] ADD CONSTRAINT [FK_Pemulasaran_Jenazah_ruangan_id] FOREIGN KEY ([ruangan_id]) REFERENCES dbo.[Ruangan] ([ruangan_id]);
ALTER TABLE dbo.[Pemulasaran_Jenazah] ADD CONSTRAINT [FK_Pemulasaran_Jenazah_staf_id] FOREIGN KEY ([staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Aset] ADD CONSTRAINT [FK_Aset_ruangan_id] FOREIGN KEY ([ruangan_id]) REFERENCES dbo.[Ruangan] ([ruangan_id]);
ALTER TABLE dbo.[Pemeliharaan_Aset] ADD CONSTRAINT [FK_Pemeliharaan_Aset_aset_id] FOREIGN KEY ([aset_id]) REFERENCES dbo.[Aset] ([aset_id]);
ALTER TABLE dbo.[Pemeliharaan_Aset] ADD CONSTRAINT [FK_Pemeliharaan_Aset_teknisi_staf_id] FOREIGN KEY ([teknisi_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Tagihan] ADD CONSTRAINT [FK_Tagihan_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [FK_Tagihan_Rincian_tagihan_id] FOREIGN KEY ([tagihan_id]) REFERENCES dbo.[Tagihan] ([tagihan_id]);
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [FK_Tagihan_Rincian_obat_id] FOREIGN KEY ([obat_id]) REFERENCES dbo.[Obat] ([obat_id]);
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [FK_Tagihan_Rincian_layanan_id] FOREIGN KEY ([layanan_id]) REFERENCES dbo.[Layanan_Medis] ([layanan_id]);
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [FK_Tagihan_Rincian_paket_id] FOREIGN KEY ([paket_id]) REFERENCES dbo.[Paket_Layanan] ([paket_id]);
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [FK_Pembayaran_tagihan_id] FOREIGN KEY ([tagihan_id]) REFERENCES dbo.[Tagihan] ([tagihan_id]);
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [FK_Pembayaran_penjamin_id] FOREIGN KEY ([penjamin_id]) REFERENCES dbo.[Penjamin] ([penjamin_id]);
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [FK_Pembayaran_kasir_staf_id] FOREIGN KEY ([kasir_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
ALTER TABLE dbo.[Klaim_Penjamin] ADD CONSTRAINT [FK_Klaim_Penjamin_tagihan_id] FOREIGN KEY ([tagihan_id]) REFERENCES dbo.[Tagihan] ([tagihan_id]);
ALTER TABLE dbo.[Klaim_Penjamin] ADD CONSTRAINT [FK_Klaim_Penjamin_penjamin_id] FOREIGN KEY ([penjamin_id]) REFERENCES dbo.[Penjamin] ([penjamin_id]);
ALTER TABLE dbo.[Notifikasi_Log] ADD CONSTRAINT [FK_Notifikasi_Log_reservasi_id] FOREIGN KEY ([reservasi_id]) REFERENCES dbo.[Reservasi] ([reservasi_id]);
ALTER TABLE dbo.[Audit_Log] ADD CONSTRAINT [FK_Audit_Log_akun_id] FOREIGN KEY ([akun_id]) REFERENCES dbo.[Akun_Pengguna] ([akun_id]);
ALTER TABLE dbo.[Laporan_Insiden] ADD CONSTRAINT [FK_Laporan_Insiden_kunjungan_id] FOREIGN KEY ([kunjungan_id]) REFERENCES dbo.[Kunjungan] ([kunjungan_id]);
ALTER TABLE dbo.[Laporan_Insiden] ADD CONSTRAINT [FK_Laporan_Insiden_unit_id] FOREIGN KEY ([unit_id]) REFERENCES dbo.[Unit_Pelayanan] ([unit_id]);
ALTER TABLE dbo.[Laporan_Insiden] ADD CONSTRAINT [FK_Laporan_Insiden_pelapor_staf_id] FOREIGN KEY ([pelapor_staf_id]) REFERENCES dbo.[Staf] ([staf_id]);
GO


GO
-- =====================================================================
-- BAGIAN 4 : CHECK CONSTRAINT & INDEX
-- =====================================================================
PRINT '>>> Membuat check constraint dan index...';
GO
-- ===== CHECK constraints =====
ALTER TABLE dbo.[Tempat_Tidur] ADD CONSTRAINT [CK_Tempat_Tidur_status] CHECK (status IN ('KOSONG','TERISI','PEMBERSIHAN'));
ALTER TABLE dbo.[Staf] ADD CONSTRAINT [CK_Staf_email] CHECK (email IS NULL OR email LIKE '_%@_%._%');
ALTER TABLE dbo.[Peran] ADD CONSTRAINT [CK_Peran_kode] CHECK (kode IN ('SUPERADMIN','ADMIN_LOKAL','DOKTER','STAFF','PASIEN'));
ALTER TABLE dbo.[Akun_Pengguna] ADD CONSTRAINT [CK_Akun_Pengguna_pemilik] CHECK ((CASE WHEN staf_id IS NULL THEN 0 ELSE 1 END) + (CASE WHEN pasien_id IS NULL THEN 0 ELSE 1 END) = 1);
ALTER TABLE dbo.[Akun_Pengguna] ADD CONSTRAINT [CK_Akun_Pengguna_sub_peran] CHECK (sub_peran IS NULL OR sub_peran IN ('PERAWAT','RESEPSIONIS'));
ALTER TABLE dbo.[Pasien] ADD CONSTRAINT [CK_Pasien_1] CHECK (LEN(nik) = 16);
ALTER TABLE dbo.[Pasien] ADD CONSTRAINT [CK_Pasien_email] CHECK (email IS NULL OR email LIKE '_%@_%._%');
ALTER TABLE dbo.[Penjamin] ADD CONSTRAINT [CK_Penjamin_jenis] CHECK (jenis IN ('MANDIRI','BPJS','ASURANSI'));
ALTER TABLE dbo.[Jadwal_Praktik] ADD CONSTRAINT [CK_Jadwal_Praktik_1] CHECK (kuota_maks > 0);
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [CK_Reservasi_status] CHECK (status IN ('MENUNGGU','DIPANGGIL','SELESAI','DIBATALKAN'));
ALTER TABLE dbo.[Reservasi] ADD CONSTRAINT [CK_Reservasi_metode] CHECK (metode_daftar IN ('ONLINE','MANUAL_ADMIN'));
ALTER TABLE dbo.[Kunjungan] ADD CONSTRAINT [CK_Kunjungan_jenis] CHECK (jenis_kunjungan IN ('RAWAT_JALAN','IGD','RAWAT_INAP','PERSALINAN','KONTROL'));
ALTER TABLE dbo.[Alergi_Kondisi] ADD CONSTRAINT [CK_Alergi_kategori] CHECK (kategori IN ('ALERGI_OBAT','KEHAMILAN_RISTI','PENYAKIT_BAWAAN'));
ALTER TABLE dbo.[Harga_Layanan] ADD CONSTRAINT [CK_Harga_Layanan_1] CHECK (harga > 0);
ALTER TABLE dbo.[Harga_Paket] ADD CONSTRAINT [CK_Harga_Paket_1] CHECK (harga > 0);
ALTER TABLE dbo.[Obat] ADD CONSTRAINT [CK_Obat_kategori] CHECK (kategori IN ('OBAT','ALKES','PRODUK_KESEHATAN'));
ALTER TABLE dbo.[Stok_Batch] ADD CONSTRAINT [CK_Stok_Batch_1] CHECK (jumlah >= 0);
ALTER TABLE dbo.[Mutasi_Stok] ADD CONSTRAINT [CK_Mutasi_jenis] CHECK (jenis IN ('MASUK','PAKAI','KOREKSI','KEDALUWARSA','TRANSFER'));
ALTER TABLE dbo.[Harga_Obat] ADD CONSTRAINT [CK_Harga_Obat_1] CHECK (harga_jual > 0);
ALTER TABLE dbo.[Tagihan] ADD CONSTRAINT [CK_Tagihan_1] CHECK (total_dibayar <= total_tagihan);
ALTER TABLE dbo.[Tagihan] ADD CONSTRAINT [CK_Tagihan_status] CHECK (status IN ('BELUM_LUNAS','LUNAS'));
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [CK_Tagihan_Rincian_1] CHECK (qty > 0);
ALTER TABLE dbo.[Tagihan_Rincian] ADD CONSTRAINT [CK_Tagihan_Rincian_2] CHECK ((CASE WHEN obat_id IS NULL THEN 0 ELSE 1 END + CASE WHEN layanan_id IS NULL THEN 0 ELSE 1 END + CASE WHEN paket_id IS NULL THEN 0 ELSE 1 END) = 1);
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [CK_Pembayaran_1] CHECK (jumlah > 0);
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [CK_Pembayaran_metode] CHECK (metode IN ('TUNAI','TRANSFER','QRIS','KARTU','BPJS'));
ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [CK_Pembayaran_jenis] CHECK (jenis IN ('PELUNASAN','UANG_MUKA','CICILAN'));
ALTER TABLE dbo.[Notifikasi_Log] ADD CONSTRAINT [CK_Notifikasi_status] CHECK (status IN ('ANTRE','TERKIRIM','GAGAL'));
ALTER TABLE dbo.[Konten_Publik] ADD CONSTRAINT [CK_Konten_tipe] CHECK (tipe IN ('PROFIL','LAYANAN','KONTAK','GALERI','TESTIMONI','EDUKASI'));
GO


GO
-- ===== Indexes =====
CREATE UNIQUE INDEX [UX_Staf_email] ON dbo.[Staf] (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX [UX_Akun_Pengguna_staf_id] ON dbo.[Akun_Pengguna] (staf_id) WHERE staf_id IS NOT NULL;
CREATE UNIQUE INDEX [UX_Akun_Pengguna_pasien_id] ON dbo.[Akun_Pengguna] (pasien_id) WHERE pasien_id IS NOT NULL;
CREATE INDEX [IX_Pasien_nama] ON dbo.[Pasien] (nama);
CREATE UNIQUE INDEX [UX_Reservasi_antrean_per_jadwal] ON dbo.[Reservasi] (jadwal_id, nomor_antrean) WHERE status <> 'DIBATALKAN';
CREATE INDEX [IX_Reservasi_jadwal_status] ON dbo.[Reservasi] (jadwal_id, status);
CREATE UNIQUE INDEX [UX_Kunjungan_reservasi_id] ON dbo.[Kunjungan] (reservasi_id) WHERE reservasi_id IS NOT NULL;
CREATE INDEX [IX_Kunjungan_pasien_tgl] ON dbo.[Kunjungan] (pasien_id, tgl_masuk);
CREATE UNIQUE INDEX [UX_Diagnosa_kode_icd] ON dbo.[Diagnosa] (kode_icd) WHERE kode_icd IS NOT NULL;
CREATE UNIQUE INDEX [UX_Ambulans_aset_id] ON dbo.[Ambulans] (aset_id) WHERE aset_id IS NOT NULL;
CREATE INDEX [IX_Audit_waktu] ON dbo.[Audit_Log] (waktu);
GO

GO
-- ===== CHECK constraints =====
ALTER TABLE dbo.[Asuhan_BBL] ADD CONSTRAINT [CK_Asuhan_BBL_keadaan] CHECK (keadaan_umum IN ('BAIK','PERLU_PEMANTAUAN','RUJUK'));
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [CK_Pemeriksaan_Bayi_jenis] CHECK (jenis IN ('KN1','KN2','KN3','TUMBUH_KEMBANG'));
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [CK_Pemeriksaan_Bayi_berat] CHECK (berat_gram > 0);
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [CK_Pemeriksaan_Bayi_tali_pusat] CHECK (kondisi_tali_pusat IS NULL OR kondisi_tali_pusat IN ('KERING','BASAH','INFEKSI'));
ALTER TABLE dbo.[Pemeriksaan_Bayi] ADD CONSTRAINT [CK_Pemeriksaan_Bayi_menyusu] CHECK (menyusu IS NULL OR menyusu IN ('ASI_EKSKLUSIF','CAMPURAN','FORMULA'));
GO


GO
-- ===== Indexes =====
CREATE UNIQUE INDEX [UX_Pemeriksaan_Bayi_KN] ON dbo.[Pemeriksaan_Bayi] (bayi_id, jenis) WHERE jenis IN ('KN1','KN2','KN3');
CREATE INDEX [IX_Pemeriksaan_Bayi_bayi_tgl] ON dbo.[Pemeriksaan_Bayi] (bayi_id, tgl_pemeriksaan);
GO

-- Dukungan metode pembayaran BPJS (sesuai arahan user & integrasi billing)
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_Pembayaran_metode')
BEGIN
    ALTER TABLE dbo.[Pembayaran] DROP CONSTRAINT [CK_Pembayaran_metode];
    ALTER TABLE dbo.[Pembayaran] ADD CONSTRAINT [CK_Pembayaran_metode] CHECK (metode IN ('TUNAI','TRANSFER','QRIS','KARTU','BPJS'));
END
GO

GO
-- =====================================================================
-- BAGIAN 05 : 05_functions_views.sql
-- =====================================================================
PRINT '>>> Menjalankan 05_functions_views.sql...';
GO
-- =====================================================================
-- 05_functions_views.sql
-- 5 scalar function + 18 view pendukung backend (TSD Bagian 1.3/5).
-- Jalankan setelah 03 & 04.
-- =====================================================================
USE MiniWorldRS;
GO

-- ===== Scalar Functions =====
CREATE OR ALTER FUNCTION dbo.fn_usia_hari (@tgl_lahir DATE, @tgl_ukur DATE)
RETURNS INT
AS
BEGIN
    RETURN DATEDIFF(DAY, @tgl_lahir, @tgl_ukur);
END
GO

CREATE OR ALTER FUNCTION dbo.fn_usia_bulan (@tgl_lahir DATE, @tgl_ukur DATE)
RETURNS INT
AS
BEGIN
    RETURN DATEDIFF(MONTH, @tgl_lahir, @tgl_ukur);
END
GO

CREATE OR ALTER FUNCTION dbo.fn_hpl (@hpht DATE)
RETURNS DATE
AS
BEGIN
    RETURN DATEADD(DAY, 280, @hpht);
END
GO

CREATE OR ALTER FUNCTION dbo.fn_sisa_kuota (@jadwal_id UNIQUEIDENTIFIER)
RETURNS INT
AS
BEGIN
    DECLARE @kuota INT, @terpakai INT;
    SELECT @kuota = kuota_maks FROM dbo.Jadwal_Praktik WHERE jadwal_id = @jadwal_id;
    SELECT @terpakai = COUNT(*) FROM dbo.Reservasi
     WHERE jadwal_id = @jadwal_id AND status <> 'DIBATALKAN';
    RETURN ISNULL(@kuota, 0) - ISNULL(@terpakai, 0);
END
GO

CREATE OR ALTER FUNCTION dbo.fn_total_tagihan (@kunjungan_id UNIQUEIDENTIFIER)
RETURNS DECIMAL(14, 2)
AS
BEGIN
    DECLARE @total DECIMAL(14, 2);
    SELECT @total = ISNULL(SUM(subtotal), 0)
      FROM dbo.Tagihan_Rincian r
      JOIN dbo.Tagihan t ON t.tagihan_id = r.tagihan_id
     WHERE t.kunjungan_id = @kunjungan_id;
    RETURN @total;
END
GO

-- ===== Views =====
CREATE OR ALTER VIEW dbo.v_sesi_sisa_kuota
AS
SELECT j.jadwal_id,
       j.jadwal_id                AS sesi_id,
       j.staf_id,
       j.unit_id,
       j.ruangan_id,
       j.tanggal,
       j.jam_mulai,
       j.jam_selesai,
       j.kuota_maks,
       j.durasi_per_pasien,
       j.aktif,
       j.aktif                    AS is_active,
       dbo.fn_sisa_kuota(j.jadwal_id) AS sisa_kuota
  FROM dbo.Jadwal_Praktik j;
GO

CREATE OR ALTER VIEW dbo.v_grafik_tumbuh_kembang_bayi
AS
SELECT pb.pemeriksaan_bayi_id,
       pb.bayi_id,
       p.nama                       AS nama_bayi,
       p.tgl_lahir,
       pb.jenis,
       pb.tgl_pemeriksaan,
       dbo.fn_usia_hari(p.tgl_lahir, pb.tgl_pemeriksaan)  AS usia_hari,
       dbo.fn_usia_bulan(p.tgl_lahir, pb.tgl_pemeriksaan) AS usia_bulan,
       pb.berat_gram,
       pb.panjang_cm,
       pb.lingkar_kepala_cm,
       pb.tanda_bahaya
  FROM dbo.Pemeriksaan_Bayi pb
  JOIN dbo.Bayi_Lahir b ON b.bayi_id = pb.bayi_id
  JOIN dbo.Pasien p ON p.pasien_id = b.pasien_id;
GO

CREATE OR ALTER VIEW dbo.v_daftar_pasien
AS
SELECT pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir,
       alamat, no_telepon, email, ibu_pasien_id, created_at
  FROM dbo.Pasien;
GO

CREATE OR ALTER VIEW dbo.v_antrean_harian
AS
SELECT r.reservasi_id,
       r.jadwal_id,
       r.nomor_antrean,
       r.estimasi_jam,
       r.status,
       r.metode_daftar,
       p.pasien_id,
       p.no_rm,
       p.nama       AS nama_pasien,
       l.nama       AS nama_layanan,
       j.tanggal,
       j.jam_mulai,
       s.nama       AS nama_dokter_bidan
  FROM dbo.Reservasi r
  JOIN dbo.Pasien p ON p.pasien_id = r.pasien_id
  JOIN dbo.Jadwal_Praktik j ON j.jadwal_id = r.jadwal_id
  JOIN dbo.Layanan_Medis l ON l.layanan_id = r.layanan_id
  JOIN dbo.Staf s ON s.staf_id = j.staf_id
 WHERE j.tanggal = CAST(SYSDATETIME() AS DATE);
GO

CREATE OR ALTER VIEW dbo.v_kunjungan_detail
AS
SELECT k.kunjungan_id,
       k.tgl_masuk,
       k.tgl_keluar,
       k.jenis_kunjungan,
       k.status,
       k.cara_keluar,
       p.pasien_id,
       p.no_rm,
       p.nama       AS nama_pasien,
       u.nama       AS unit,
       s.nama       AS dpjp,
       pj.nama      AS penjamin
  FROM dbo.Kunjungan k
  JOIN dbo.Pasien p ON p.pasien_id = k.pasien_id
  JOIN dbo.Unit_Pelayanan u ON u.unit_id = k.unit_id
  JOIN dbo.Staf s ON s.staf_id = k.dpjp_staf_id
  JOIN dbo.Penjamin pj ON pj.penjamin_id = k.penjamin_id;
GO

CREATE OR ALTER VIEW dbo.v_alergi_aktif
AS
SELECT a.alergi_id,
       a.pasien_id,
       a.kategori,
       a.nama,
       a.keterangan,
       o.nama_generik AS nama_obat,
       a.created_at
  FROM dbo.Alergi_Kondisi a
  LEFT JOIN dbo.Obat o ON o.obat_id = a.obat_id
 WHERE a.aktif = 1;
GO

CREATE OR ALTER VIEW dbo.v_stok_tersedia
AS
SELECT sb.batch_id,
       sb.gudang_id,
       g.nama        AS nama_gudang,
       b.obat_id,
       o.kode,
       o.nama_generik,
       o.satuan,
       b.no_batch,
       b.tgl_kedaluwarsa,
       sb.jumlah
  FROM dbo.Stok_Batch sb
  JOIN dbo.Batch_Obat b ON b.batch_id = sb.batch_id
  JOIN dbo.Obat o ON o.obat_id = b.obat_id
  JOIN dbo.Gudang g ON g.gudang_id = sb.gudang_id
 WHERE sb.jumlah > 0;
GO

CREATE OR ALTER VIEW dbo.v_obat_stok_minimum
AS
SELECT o.obat_id,
       o.kode,
       o.nama_generik,
       o.satuan,
       o.stok_minimum,
       ISNULL(SUM(sb.jumlah), 0) AS stok_total
  FROM dbo.Obat o
  LEFT JOIN dbo.Batch_Obat b ON b.obat_id = o.obat_id
  LEFT JOIN dbo.Stok_Batch sb ON sb.batch_id = b.batch_id
 WHERE o.aktif = 1
 GROUP BY o.obat_id, o.kode, o.nama_generik, o.satuan, o.stok_minimum
HAVING ISNULL(SUM(sb.jumlah), 0) < o.stok_minimum;
GO

CREATE OR ALTER VIEW dbo.v_obat_kedaluwarsa
AS
SELECT b.batch_id,
       b.obat_id,
       o.nama_generik,
       b.no_batch,
       b.tgl_kedaluwarsa,
       DATEDIFF(DAY, CAST(SYSDATETIME() AS DATE), b.tgl_kedaluwarsa) AS sisa_hari,
       sb.gudang_id,
       sb.jumlah
  FROM dbo.Batch_Obat b
  JOIN dbo.Obat o ON o.obat_id = b.obat_id
  JOIN dbo.Stok_Batch sb ON sb.batch_id = b.batch_id
 WHERE sb.jumlah > 0
   AND b.tgl_kedaluwarsa <= DATEADD(DAY, 60, CAST(SYSDATETIME() AS DATE));
GO

CREATE OR ALTER VIEW dbo.v_okupansi_bed
AS
SELECT r.ruangan_id,
       r.nama       AS nama_ruangan,
       r.unit_id,
       k.kelas_id,
       k.nama       AS kelas,
       COUNT(*)                                        AS total_bed,
       SUM(CASE WHEN t.status = 'TERISI' THEN 1 ELSE 0 END) AS bed_terisi,
       SUM(CASE WHEN t.status = 'KOSONG' THEN 1 ELSE 0 END) AS bed_kosong,
       CAST(100.0 * SUM(CASE WHEN t.status = 'TERISI' THEN 1 ELSE 0 END) / COUNT(*) AS DECIMAL(5, 2)) AS bor_persen
  FROM dbo.Tempat_Tidur t
  JOIN dbo.Ruangan r ON r.ruangan_id = t.ruangan_id
  JOIN dbo.Kelas_Perawatan k ON k.kelas_id = t.kelas_id
 GROUP BY r.ruangan_id, r.nama, r.unit_id, k.kelas_id, k.nama;
GO

CREATE OR ALTER VIEW dbo.v_ringkasan_kunjungan_harian
AS
SELECT CAST(k.tgl_masuk AS DATE) AS tanggal,
       u.unit_id,
       u.nama AS unit,
       COUNT(*) AS jumlah_kunjungan,
       SUM(CASE WHEN k.jenis_kunjungan = 'RAWAT_JALAN' THEN 1 ELSE 0 END) AS rawat_jalan,
       SUM(CASE WHEN k.jenis_kunjungan = 'IGD' THEN 1 ELSE 0 END) AS igd,
       SUM(CASE WHEN k.jenis_kunjungan = 'RAWAT_INAP' THEN 1 ELSE 0 END) AS rawat_inap
  FROM dbo.Kunjungan k
  JOIN dbo.Unit_Pelayanan u ON u.unit_id = k.unit_id
 GROUP BY CAST(k.tgl_masuk AS DATE), u.unit_id, u.nama;
GO

CREATE OR ALTER VIEW dbo.v_rekap_pendapatan_bulanan
AS
SELECT YEAR(t.tgl_terbit)  AS tahun,
       MONTH(t.tgl_terbit) AS bulan,
       COUNT(DISTINCT t.tagihan_id)  AS jumlah_tagihan,
       SUM(t.total_tagihan)          AS total_tagihan,
       SUM(t.total_dibayar)          AS total_dibayar,
       SUM(t.total_tagihan - t.total_dibayar) AS sisa_piutang
  FROM dbo.Tagihan t
 GROUP BY YEAR(t.tgl_terbit), MONTH(t.tgl_terbit);
GO

CREATE OR ALTER VIEW dbo.v_tren_diagnosa_top10
AS
SELECT TOP 10
       d.diagnosa_id,
       d.kode_icd,
       d.nama,
       COUNT(*) AS jumlah_kasus
  FROM dbo.Kunjungan_Diagnosa kd
  JOIN dbo.Diagnosa d ON d.diagnosa_id = kd.diagnosa_id
 GROUP BY d.diagnosa_id, d.kode_icd, d.nama
 ORDER BY COUNT(*) DESC;
GO

CREATE OR ALTER VIEW dbo.v_jam_tersibuk
AS
SELECT DATEPART(HOUR, k.created_at) AS jam,
       COUNT(*) AS jumlah_kunjungan
  FROM dbo.Kunjungan k
 WHERE k.created_at >= DATEADD(DAY, -30, SYSDATETIME())
 GROUP BY DATEPART(HOUR, k.created_at);
GO

CREATE OR ALTER VIEW dbo.v_jadwal_h1_reservasi
AS
SELECT r.reservasi_id,
       p.email,
       p.nama   AS nama_pasien,
       j.tanggal,
       j.jam_mulai,
       s.nama   AS nama_dokter_bidan
  FROM dbo.Reservasi r
  JOIN dbo.Pasien p ON p.pasien_id = r.pasien_id
  JOIN dbo.Jadwal_Praktik j ON j.jadwal_id = r.jadwal_id
  JOIN dbo.Staf s ON s.staf_id = j.staf_id
 WHERE r.status = 'MENUNGGU'
   AND j.tanggal = DATEADD(DAY, 1, CAST(SYSDATETIME() AS DATE))
   AND p.email IS NOT NULL;
GO

CREATE OR ALTER VIEW dbo.v_jadwal_h1_kontrol_kb
AS
SELECT kb.kb_id,
       p.email,
       p.nama   AS nama_pasien,
       m.nama   AS metode_kb,
       kb.kontrol_berikutnya
  FROM dbo.Pelayanan_KB kb
  JOIN dbo.Pasien p ON p.pasien_id = kb.pasien_id
  JOIN dbo.Metode_KB m ON m.metode_id = kb.metode_id
 WHERE kb.kontrol_berikutnya = DATEADD(DAY, 1, CAST(SYSDATETIME() AS DATE))
   AND p.email IS NOT NULL;
GO

CREATE OR ALTER VIEW dbo.v_jadwal_h1_neonatal
AS
SELECT pb.pemeriksaan_bayi_id,
       p.email,
       p.nama   AS nama_bayi,
       pb.jenis,
       pb.tgl_kontrol_berikutnya
  FROM dbo.Pemeriksaan_Bayi pb
  JOIN dbo.Bayi_Lahir b ON b.bayi_id = pb.bayi_id
  JOIN dbo.Pasien p ON p.pasien_id = b.pasien_id
 WHERE pb.tgl_kontrol_berikutnya = DATEADD(DAY, 1, CAST(SYSDATETIME() AS DATE))
   AND p.email IS NOT NULL;
GO

CREATE OR ALTER VIEW dbo.v_pasien_bayi
AS
SELECT b.bayi_id,
       b.persalinan_id,
       b.pasien_id,
       p.nama       AS nama_bayi,
       p.tgl_lahir,
       ibu.pasien_id AS ibu_pasien_id,
       ibu.no_rm     AS no_rm_ibu,
       ibu.nama      AS nama_ibu,
       b.berat_lahir_gram,
       b.panjang_lahir_cm,
       b.apgar_1,
       b.apgar_5,
       b.kondisi
  FROM dbo.Bayi_Lahir b
  JOIN dbo.Pasien p ON p.pasien_id = b.pasien_id
  LEFT JOIN dbo.Pasien ibu ON ibu.pasien_id = p.ibu_pasien_id;
GO

GO
-- =====================================================================
-- BAGIAN 06 : 06_stored_procedures.sql
-- =====================================================================
PRINT '>>> Menjalankan 06_stored_procedures.sql...';
GO
-- =====================================================================
-- 06_stored_procedures.sql
-- 9 stored procedure atomik (TSD Bagian 1.3 & 5).
-- Kode hasil: 0 = sukses, selain itu pesan error di @kode_hasil (ERR-*).
-- Jalankan setelah 03 & 04.
-- =====================================================================
USE MiniWorldRS;
GO

-- =====================================================================
-- 1. sp_register_pasien -- buat No. RM otomatis.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_register_pasien
    @nik            CHAR(16),
    @nama           NVARCHAR(100),
    @jenis_kelamin  VARCHAR(20),
    @tgl_lahir      DATE,
    @tempat_lahir   NVARCHAR(100),
    @alamat         NVARCHAR(255),
    @no_telepon     VARCHAR(16),
    @gol_darah      VARCHAR(20),
    @status_nikah   VARCHAR(20),
    @pekerjaan      NVARCHAR(100),
    @email          VARCHAR(254) = NULL,
    @ibu_pasien_id  UNIQUEIDENTIFIER = NULL,
    @pasien_id      UNIQUEIDENTIFIER OUTPUT,
    @no_rm          VARCHAR(30) OUTPUT,
    @kode_hasil     INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;
    IF EXISTS (SELECT 1 FROM dbo.Pasien WHERE nik = @nik)
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        DECLARE @urut INT = (SELECT ISNULL(MAX(TRY_CAST(RIGHT(no_rm, 6) AS INT)), 0) + 1 FROM dbo.Pasien);
        SET @no_rm = 'RM' + FORMAT(SYSDATETIME(), 'yyyyMM') + RIGHT('000000' + CAST(@urut AS VARCHAR(6)), 6);
        SET @pasien_id = NEWID();

        INSERT INTO dbo.Pasien (pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir,
                                alamat, no_telepon, gol_darah, status_pernikahan, pekerjaan, ibu_pasien_id, email)
        VALUES (@pasien_id, @no_rm, @nik, @nama, @jenis_kelamin, @tgl_lahir, @tempat_lahir,
                @alamat, @no_telepon, @gol_darah, @status_nikah, @pekerjaan, @ibu_pasien_id, @email);
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 2. sp_simpan_kunjungan -- kunjungan + pemeriksaan + resep + potong stok FEFO.
--    @items_json: [{"obat_id":"...","jumlah":2,"aturan_pakai":"3x1"}]
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_simpan_kunjungan
    @pasien_id       UNIQUEIDENTIFIER,
    @unit_id         UNIQUEIDENTIFIER,
    @dpjp_staf_id    UNIQUEIDENTIFIER,
    @penjamin_id     UNIQUEIDENTIFIER,
    @jenis_kunjungan VARCHAR(20),
    @keluhan         NVARCHAR(MAX),
    @pem_fisik       NVARCHAR(MAX),
    @asesmen         NVARCHAR(MAX),
    @rencana         NVARCHAR(MAX),
    @sistolik        SMALLINT,
    @diastolik       SMALLINT,
    @nadi            SMALLINT,
    @suhu            DECIMAL(4, 1),
    @frekuensi_napas SMALLINT,
    @spo2            SMALLINT,
    @berat_badan     DECIMAL(5, 1),
    @tinggi_badan    DECIMAL(5, 1),
    @reservasi_id    UNIQUEIDENTIFIER = NULL,
    @items_json      NVARCHAR(MAX) = NULL,
    @kunjungan_id    UNIQUEIDENTIFIER OUTPUT,
    @kode_hasil      INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    BEGIN TRY
        BEGIN TRAN;
        SET @kunjungan_id = NEWID();
        INSERT INTO dbo.Kunjungan (kunjungan_id, pasien_id, reservasi_id, unit_id, dpjp_staf_id,
                                   penjamin_id, jenis_kunjungan, tgl_masuk, status)
        VALUES (@kunjungan_id, @pasien_id, @reservasi_id, @unit_id, @dpjp_staf_id,
                @penjamin_id, @jenis_kunjungan, CAST(SYSDATETIME() AS DATE), 'AKTIF');

        DECLARE @pem_id UNIQUEIDENTIFIER = NEWID();
        INSERT INTO dbo.Pemeriksaan (pemeriksaan_id, kunjungan_id, staf_id, keluhan, pemeriksaan_fisik,
                                     asesmen, rencana, waktu)
        VALUES (@pem_id, @kunjungan_id, @dpjp_staf_id, @keluhan, @pem_fisik, @asesmen, @rencana, SYSDATETIME());

        INSERT INTO dbo.Tanda_Vital (vital_id, pemeriksaan_id, sistolik, diastolik, nadi, suhu,
                                     frekuensi_napas, spo2, berat_badan, tinggi_badan, waktu)
        VALUES (NEWID(), @pem_id, @sistolik, @diastolik, @nadi, @suhu,
                @frekuensi_napas, @spo2, @berat_badan, @tinggi_badan, SYSDATETIME());

        IF @items_json IS NOT NULL AND LEN(LTRIM(RTRIM(@items_json))) > 2
        BEGIN
            DECLARE @resep_id UNIQUEIDENTIFIER = NEWID();
            INSERT INTO dbo.Resep (resep_id, kunjungan_id, staf_id, tanggal, status, override_alergi)
            VALUES (@resep_id, @kunjungan_id, @dpjp_staf_id, CAST(SYSDATETIME() AS DATE), 'BARU', 0);

            INSERT INTO dbo.Resep_Detail (resep_id, obat_id, jumlah, aturan_pakai)
            SELECT @resep_id, CAST(j.obat_id AS UNIQUEIDENTIFIER), j.jumlah, ISNULL(j.aturan_pakai, '')
              FROM OPENJSON(@items_json) WITH (
                    obat_id UNIQUEIDENTIFIER '$.obat_id',
                    jumlah DECIMAL(10, 2) '$.jumlah',
                    aturan_pakai NVARCHAR(MAX) '$.aturan_pakai'
              ) j;

            DECLARE @gudang_id UNIQUEIDENTIFIER =
                (SELECT TOP 1 gudang_id FROM dbo.Gudang WHERE unit_id = @unit_id ORDER BY nama);
            IF @gudang_id IS NULL
                SELECT TOP 1 @gudang_id = gudang_id FROM dbo.Gudang ORDER BY nama;

            IF @gudang_id IS NOT NULL
                EXEC dbo.sp_pengeluaran_resep_fefo @resep_id, @gudang_id, @dpjp_staf_id, @kunjungan_id, @kode_hasil OUTPUT;
        END

        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 3. sp_admisi_rawat_inap -- alokasi bed, tandai TERISI.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_admisi_rawat_inap
    @kunjungan_id  UNIQUEIDENTIFIER,
    @bed_id        UNIQUEIDENTIFIER,
    @rawat_inap_id UNIQUEIDENTIFIER OUTPUT,
    @kode_hasil    INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    IF EXISTS (SELECT 1 FROM dbo.Tempat_Tidur WHERE bed_id = @bed_id AND status <> 'KOSONG')
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        SET @rawat_inap_id = NEWID();
        INSERT INTO dbo.Rawat_Inap (rawat_inap_id, kunjungan_id, bed_id, tgl_masuk)
        VALUES (@rawat_inap_id, @kunjungan_id, @bed_id, CAST(SYSDATETIME() AS DATE));

        UPDATE dbo.Tempat_Tidur SET status = 'TERISI' WHERE bed_id = @bed_id;
        UPDATE dbo.Kunjungan SET jenis_kunjungan = 'RAWAT_INAP' WHERE kunjungan_id = @kunjungan_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 4. sp_pindah_bed -- mutasi bed: lama PEMBERSIHAN, baru TERISI.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_pindah_bed
    @rawat_inap_id UNIQUEIDENTIFIER,
    @bed_baru_id   UNIQUEIDENTIFIER,
    @alasan        NVARCHAR(MAX),
    @kode_hasil    INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    DECLARE @bed_lama UNIQUEIDENTIFIER;
    SELECT @bed_lama = bed_id FROM dbo.Rawat_Inap WHERE rawat_inap_id = @rawat_inap_id;
    IF @bed_lama IS NULL
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END
    IF EXISTS (SELECT 1 FROM dbo.Tempat_Tidur WHERE bed_id = @bed_baru_id AND status <> 'KOSONG')
    BEGIN
        SET @kode_hasil = -2;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        UPDATE dbo.Rawat_Inap SET bed_id = @bed_baru_id, alasan_pindah = @alasan
         WHERE rawat_inap_id = @rawat_inap_id;
        UPDATE dbo.Tempat_Tidur SET status = 'PEMBERSIHAN' WHERE bed_id = @bed_lama;
        UPDATE dbo.Tempat_Tidur SET status = 'TERISI' WHERE bed_id = @bed_baru_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -3;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 5. sp_pulang_rawat_inap -- tutup episode rawat inap secara atomik (TSD 5).
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_pulang_rawat_inap
    @rawat_inap_id UNIQUEIDENTIFIER,
    @cara_keluar   VARCHAR(20),
    @catatan_pulang NVARCHAR(MAX) = NULL,
    @kode_hasil    INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    DECLARE @kunjungan_id UNIQUEIDENTIFIER, @bed_id UNIQUEIDENTIFIER;
    SELECT @kunjungan_id = kunjungan_id, @bed_id = bed_id
      FROM dbo.Rawat_Inap WHERE rawat_inap_id = @rawat_inap_id AND tgl_keluar IS NULL;
    IF @kunjungan_id IS NULL
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        UPDATE dbo.Rawat_Inap
           SET tgl_keluar = CAST(SYSDATETIME() AS DATE), catatan_pulang = @catatan_pulang
         WHERE rawat_inap_id = @rawat_inap_id;

        UPDATE dbo.Tempat_Tidur SET status = 'PEMBERSIHAN' WHERE bed_id = @bed_id;

        UPDATE dbo.Kunjungan
           SET tgl_keluar = CAST(SYSDATETIME() AS DATE),
               cara_keluar = @cara_keluar,
               status = 'SELESAI'
         WHERE kunjungan_id = @kunjungan_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 6. sp_terima_batch_obat -- penerimaan barang: batch + stok + mutasi MASUK.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_terima_batch_obat
    @obat_id         UNIQUEIDENTIFIER,
    @gudang_id       UNIQUEIDENTIFIER,
    @staf_id         UNIQUEIDENTIFIER,
    @no_batch        VARCHAR(30),
    @tgl_kedaluwarsa DATE,
    @harga_beli      DECIMAL(14, 2),
    @jumlah          DECIMAL(10, 2),
    @pemasok_id      UNIQUEIDENTIFIER = NULL,
    @batch_id        UNIQUEIDENTIFIER OUTPUT,
    @kode_hasil      INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;
    IF @jumlah <= 0
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        SET @batch_id = NEWID();
        INSERT INTO dbo.Batch_Obat (batch_id, obat_id, no_batch, tgl_kedaluwarsa, harga_beli, tgl_masuk)
        VALUES (@batch_id, @obat_id, @no_batch, @tgl_kedaluwarsa, @harga_beli, CAST(SYSDATETIME() AS DATE));

        INSERT INTO dbo.Stok_Batch (batch_id, gudang_id, jumlah)
        VALUES (@batch_id, @gudang_id, @jumlah);

        INSERT INTO dbo.Mutasi_Stok (mutasi_id, batch_id, gudang_id, staf_id, jenis, jumlah, waktu, keterangan)
        VALUES (NEWID(), @batch_id, @gudang_id, @staf_id, 'MASUK', @jumlah, SYSDATETIME(),
                CONCAT('Penerimaan batch ', @no_batch));
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 7. sp_pengeluaran_resep_fefo -- potong stok per batch, urut kedaluwarsa.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_pengeluaran_resep_fefo
    @resep_id      UNIQUEIDENTIFIER,
    @gudang_id     UNIQUEIDENTIFIER,
    @staf_id       UNIQUEIDENTIFIER,
    @kunjungan_id  UNIQUEIDENTIFIER = NULL,
    @kode_hasil    INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    DECLARE @obat_id UNIQUEIDENTIFIER, @butuh DECIMAL(10, 2);

    BEGIN TRY
        BEGIN TRAN;
        DECLARE cur CURSOR LOCAL FAST_FORWARD FOR
            SELECT obat_id, jumlah FROM dbo.Resep_Detail WHERE resep_id = @resep_id;
        OPEN cur;
        FETCH NEXT FROM cur INTO @obat_id, @butuh;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            DECLARE @batch_id UNIQUEIDENTIFIER, @tersedia DECIMAL(10, 2);

            WHILE @butuh > 0
            BEGIN
                SET @batch_id = NULL;
                SELECT TOP 1 @batch_id = sb.batch_id, @tersedia = sb.jumlah
                  FROM dbo.Stok_Batch sb
                  JOIN dbo.Batch_Obat b ON b.batch_id = sb.batch_id
                 WHERE sb.gudang_id = @gudang_id
                   AND b.obat_id = @obat_id
                   AND sb.jumlah > 0
                 ORDER BY b.tgl_kedaluwarsa ASC, b.tgl_masuk ASC;

                IF @batch_id IS NULL
                BEGIN
                    SET @kode_hasil = -1;
                    ROLLBACK;
                    CLOSE cur;
                    DEALLOCATE cur;
                    RETURN;
                END

                DECLARE @ambil DECIMAL(10, 2) = CASE WHEN @tersedia >= @butuh THEN @butuh ELSE @tersedia END;

                UPDATE dbo.Stok_Batch SET jumlah = jumlah - @ambil
                 WHERE batch_id = @batch_id AND gudang_id = @gudang_id;

                INSERT INTO dbo.Pengeluaran_Obat (pengeluaran_id, resep_id, obat_id, batch_id, gudang_id,
                                                  apoteker_staf_id, jumlah, waktu)
                VALUES (NEWID(), @resep_id, @obat_id, @batch_id, @gudang_id, @staf_id, @ambil, SYSDATETIME());

                INSERT INTO dbo.Mutasi_Stok (mutasi_id, batch_id, gudang_id, kunjungan_id, staf_id,
                                             jenis, jumlah, waktu, keterangan)
                VALUES (NEWID(), @batch_id, @gudang_id, @kunjungan_id, @staf_id, 'PAKAI', @ambil,
                        SYSDATETIME(), CONCAT('Resep ', CAST(@resep_id AS VARCHAR(36))));

                SET @butuh = @butuh - @ambil;
            END
            FETCH NEXT FROM cur INTO @obat_id, @butuh;
        END
        CLOSE cur;
        DEALLOCATE cur;

        UPDATE dbo.Resep SET status = 'DISERAHKAN' WHERE resep_id = @resep_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 8. sp_buat_tagihan_kunjungan -- tagihan dari tindakan + obat (idempoten).
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_buat_tagihan_kunjungan
    @kunjungan_id UNIQUEIDENTIFIER,
    @tagihan_id   UNIQUEIDENTIFIER OUTPUT,
    @kode_hasil   INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    SELECT @tagihan_id = tagihan_id FROM dbo.Tagihan WHERE kunjungan_id = @kunjungan_id;
    IF @tagihan_id IS NOT NULL
        RETURN;

    BEGIN TRY
        BEGIN TRAN;
        SET @tagihan_id = NEWID();
        INSERT INTO dbo.Tagihan (tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
        VALUES (@tagihan_id, @kunjungan_id, 0, 0, 'BELUM_LUNAS', CAST(SYSDATETIME() AS DATE));

        INSERT INTO dbo.Tagihan_Rincian (rincian_id, tagihan_id, layanan_id, qty, harga_satuan, subtotal)
        SELECT NEWID(), @tagihan_id, tk.layanan_id, tk.qty,
               ISNULL((SELECT TOP 1 hl.harga FROM dbo.Harga_Layanan hl
                        WHERE hl.layanan_id = tk.layanan_id
                          AND hl.berlaku_dari <= CAST(SYSDATETIME() AS DATE)
                          AND (hl.berlaku_sampai IS NULL OR hl.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                        ORDER BY hl.berlaku_dari DESC), 0),
               tk.qty * ISNULL((SELECT TOP 1 hl.harga FROM dbo.Harga_Layanan hl
                        WHERE hl.layanan_id = tk.layanan_id
                          AND hl.berlaku_dari <= CAST(SYSDATETIME() AS DATE)
                          AND (hl.berlaku_sampai IS NULL OR hl.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                        ORDER BY hl.berlaku_dari DESC), 0)
          FROM dbo.Tindakan_Kunjungan tk
         WHERE tk.kunjungan_id = @kunjungan_id;

        INSERT INTO dbo.Tagihan_Rincian (rincian_id, tagihan_id, obat_id, qty, harga_satuan, subtotal)
        SELECT NEWID(), @tagihan_id, po.obat_id, po.jumlah,
               ISNULL((SELECT TOP 1 ho.harga_jual FROM dbo.Harga_Obat ho
                        WHERE ho.obat_id = po.obat_id
                          AND ho.berlaku_dari <= CAST(SYSDATETIME() AS DATE)
                          AND (ho.berlaku_sampai IS NULL OR ho.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                        ORDER BY ho.berlaku_dari DESC), 0),
               po.jumlah * ISNULL((SELECT TOP 1 ho.harga_jual FROM dbo.Harga_Obat ho
                        WHERE ho.obat_id = po.obat_id
                          AND ho.berlaku_dari <= CAST(SYSDATETIME() AS DATE)
                          AND (ho.berlaku_sampai IS NULL OR ho.berlaku_sampai >= CAST(SYSDATETIME() AS DATE))
                        ORDER BY ho.berlaku_dari DESC), 0)
          FROM dbo.Pengeluaran_Obat po
          JOIN dbo.Resep r ON r.resep_id = po.resep_id
         WHERE r.kunjungan_id = @kunjungan_id;

        UPDATE dbo.Tagihan
           SET total_tagihan = (SELECT ISNULL(SUM(subtotal), 0) FROM dbo.Tagihan_Rincian WHERE tagihan_id = @tagihan_id)
         WHERE tagihan_id = @tagihan_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -2;
        THROW;
    END CATCH
END
GO

-- =====================================================================
-- 9. sp_bayar_tagihan -- pembayaran + update status lunas.
-- =====================================================================
CREATE OR ALTER PROCEDURE dbo.sp_bayar_tagihan
    @tagihan_id   UNIQUEIDENTIFIER,
    @jumlah       DECIMAL(10, 2),
    @metode       VARCHAR(20),
    @jenis        VARCHAR(20),
    @penjamin_id  UNIQUEIDENTIFIER,
    @kasir_staf_id UNIQUEIDENTIFIER,
    @kode_hasil   INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @kode_hasil = 0;

    DECLARE @total DECIMAL(14, 2), @dibayar DECIMAL(14, 2);
    SELECT @total = total_tagihan, @dibayar = total_dibayar FROM dbo.Tagihan WHERE tagihan_id = @tagihan_id;
    IF @total IS NULL
    BEGIN
        SET @kode_hasil = -1;
        RETURN;
    END
    IF @dibayar + @jumlah > @total
    BEGIN
        SET @kode_hasil = -2;
        RETURN;
    END

    BEGIN TRY
        BEGIN TRAN;
        INSERT INTO dbo.Pembayaran (pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id,
                                    jumlah, metode, jenis, waktu_bayar)
        VALUES (NEWID(), @tagihan_id, @penjamin_id, @kasir_staf_id, @jumlah, @metode, @jenis, SYSDATETIME());

        UPDATE dbo.Tagihan
           SET total_dibayar = total_dibayar + @jumlah,
               status = CASE WHEN total_dibayar + @jumlah >= total_tagihan THEN 'LUNAS' ELSE 'BELUM_LUNAS' END
         WHERE tagihan_id = @tagihan_id;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        SET @kode_hasil = -3;
        THROW;
    END CATCH
END
GO

GO
-- =====================================================================
-- BAGIAN 07 : 07_audit_triggers.sql
-- =====================================================================
PRINT '>>> Menjalankan 07_audit_triggers.sql...';
GO
-- =====================================================================
-- 07_audit_triggers.sql
-- 27 trigger audit per tabel + trg_audit_logs_immutable (lihat TSD 1.3).
-- Diturunkan otomatis oleh generate_ddl.py.
-- SESSION_CONTEXT('akun_id'), ('user_ref') & ('keterangan') di-set backend per request.
-- =====================================================================
USE MiniWorldRS;
GO

-- Trigger harus dibuat dengan SET option ini agar INSERT/UPDATE pada tabel
-- ber-filtered index tidak gagal saat trigger dieksekusi.
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pasien] ON dbo.[Pasien]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pasien',
        CAST(COALESCE((SELECT TOP 1 [pasien_id] FROM deleted), (SELECT TOP 1 [pasien_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat, no_telepon, gol_darah, status_pernikahan, pekerjaan, ibu_pasien_id, created_at, email FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat, no_telepon, gol_darah, status_pernikahan, pekerjaan, ibu_pasien_id, created_at, email FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pasien' WHEN 'UPDATE' THEN N'Ubah Pasien' ELSE N'Hapus Pasien' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_staf] ON dbo.[Staf]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Staf',
        CAST(COALESCE((SELECT TOP 1 [staf_id] FROM deleted), (SELECT TOP 1 [staf_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT staf_id, nip, nama, jenis_kelamin, tgl_lahir, no_telepon, alamat, profesi_id, unit_id, jabatan, status_kepegawaian, tgl_masuk, aktif, email FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT staf_id, nip, nama, jenis_kelamin, tgl_lahir, no_telepon, alamat, profesi_id, unit_id, jabatan, status_kepegawaian, tgl_masuk, aktif, email FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Staf' WHEN 'UPDATE' THEN N'Ubah Staf' ELSE N'Hapus Staf' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_akun_pengguna] ON dbo.[Akun_Pengguna]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Akun_Pengguna',
        CAST(COALESCE((SELECT TOP 1 [akun_id] FROM deleted), (SELECT TOP 1 [akun_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT akun_id, staf_id, peran_id, username, aktif, percobaan_gagal, terkunci_sampai, last_login_at, pasien_id, sub_peran FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT akun_id, staf_id, peran_id, username, aktif, percobaan_gagal, terkunci_sampai, last_login_at, pasien_id, sub_peran FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Akun_Pengguna' WHEN 'UPDATE' THEN N'Ubah Akun_Pengguna' ELSE N'Hapus Akun_Pengguna' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_jadwal_praktik] ON dbo.[Jadwal_Praktik]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Jadwal_Praktik',
        CAST(COALESCE((SELECT TOP 1 [jadwal_id] FROM deleted), (SELECT TOP 1 [jadwal_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT jadwal_id, staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT jadwal_id, staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Jadwal_Praktik' WHEN 'UPDATE' THEN N'Ubah Jadwal_Praktik' ELSE N'Hapus Jadwal_Praktik' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_reservasi] ON dbo.[Reservasi]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Reservasi',
        CAST(COALESCE((SELECT TOP 1 [reservasi_id] FROM deleted), (SELECT TOP 1 [reservasi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT reservasi_id, pasien_id, jadwal_id, layanan_id, dibuat_oleh, nomor_antrean, estimasi_jam, status, metode_daftar, created_at FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT reservasi_id, pasien_id, jadwal_id, layanan_id, dibuat_oleh, nomor_antrean, estimasi_jam, status, metode_daftar, created_at FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Mendaftar Antrian' WHEN 'UPDATE' THEN N'Ubah Reservasi' ELSE N'Batal Antrian' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_kunjungan] ON dbo.[Kunjungan]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Kunjungan',
        CAST(COALESCE((SELECT TOP 1 [kunjungan_id] FROM deleted), (SELECT TOP 1 [kunjungan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT kunjungan_id, pasien_id, reservasi_id, unit_id, dpjp_staf_id, penjamin_id, koreksi_dari_id, jenis_kunjungan, tgl_masuk, tgl_keluar, cara_keluar, status, created_at FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT kunjungan_id, pasien_id, reservasi_id, unit_id, dpjp_staf_id, penjamin_id, koreksi_dari_id, jenis_kunjungan, tgl_masuk, tgl_keluar, cara_keluar, status, created_at FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Kunjungan' WHEN 'UPDATE' THEN N'Ubah Kunjungan' ELSE N'Hapus Kunjungan' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pemeriksaan] ON dbo.[Pemeriksaan]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pemeriksaan',
        CAST(COALESCE((SELECT TOP 1 [pemeriksaan_id] FROM deleted), (SELECT TOP 1 [pemeriksaan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT pemeriksaan_id, kunjungan_id, staf_id, keluhan, pemeriksaan_fisik, asesmen, rencana, catatan_bebas, waktu FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT pemeriksaan_id, kunjungan_id, staf_id, keluhan, pemeriksaan_fisik, asesmen, rencana, catatan_bebas, waktu FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pemeriksaan' WHEN 'UPDATE' THEN N'Ubah Pemeriksaan' ELSE N'Hapus Pemeriksaan' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_alergi_kondisi] ON dbo.[Alergi_Kondisi]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Alergi_Kondisi',
        CAST(COALESCE((SELECT TOP 1 [alergi_id] FROM deleted), (SELECT TOP 1 [alergi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT alergi_id, pasien_id, obat_id, dicatat_oleh, kategori, nama, keterangan, aktif, created_at FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT alergi_id, pasien_id, obat_id, dicatat_oleh, kategori, nama, keterangan, aktif, created_at FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Alergi_Kondisi' WHEN 'UPDATE' THEN N'Ubah Alergi_Kondisi' ELSE N'Hapus Alergi_Kondisi' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_kunjungan_diagnosa] ON dbo.[Kunjungan_Diagnosa]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Kunjungan_Diagnosa',
        CAST(COALESCE((SELECT TOP 1 [kunjungan_id] FROM deleted), (SELECT TOP 1 [kunjungan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT kunjungan_id, diagnosa_id, jenis, keterangan FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT kunjungan_id, diagnosa_id, jenis, keterangan FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Kunjungan_Diagnosa' WHEN 'UPDATE' THEN N'Ubah Kunjungan_Diagnosa' ELSE N'Hapus Kunjungan_Diagnosa' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_kehamilan] ON dbo.[Kehamilan]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Kehamilan',
        CAST(COALESCE((SELECT TOP 1 [kehamilan_id] FROM deleted), (SELECT TOP 1 [kehamilan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT kehamilan_id, pasien_id, hpht, hpl, gravida, paritas, abortus, status_risiko, status FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT kehamilan_id, pasien_id, hpht, hpl, gravida, paritas, abortus, status_risiko, status FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Kehamilan' WHEN 'UPDATE' THEN N'Ubah Kehamilan' ELSE N'Hapus Kehamilan' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_persalinan] ON dbo.[Persalinan]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Persalinan',
        CAST(COALESCE((SELECT TOP 1 [persalinan_id] FROM deleted), (SELECT TOP 1 [persalinan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT persalinan_id, kehamilan_id, kunjungan_id, penolong_staf_id, waktu_persalinan, jenis_persalinan, komplikasi, kondisi_ibu FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT persalinan_id, kehamilan_id, kunjungan_id, penolong_staf_id, waktu_persalinan, jenis_persalinan, komplikasi, kondisi_ibu FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Persalinan' WHEN 'UPDATE' THEN N'Ubah Persalinan' ELSE N'Hapus Persalinan' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_bayi_lahir] ON dbo.[Bayi_Lahir]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Bayi_Lahir',
        CAST(COALESCE((SELECT TOP 1 [bayi_id] FROM deleted), (SELECT TOP 1 [bayi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT bayi_id, persalinan_id, pasien_id, berat_lahir_gram, panjang_lahir_cm, apgar_1, apgar_5, kondisi FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT bayi_id, persalinan_id, pasien_id, berat_lahir_gram, panjang_lahir_cm, apgar_1, apgar_5, kondisi FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Bayi_Lahir' WHEN 'UPDATE' THEN N'Ubah Bayi_Lahir' ELSE N'Hapus Bayi_Lahir' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_asuhan_bbl] ON dbo.[Asuhan_BBL]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Asuhan_BBL',
        CAST(COALESCE((SELECT TOP 1 [asuhan_bbl_id] FROM deleted), (SELECT TOP 1 [asuhan_bbl_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT asuhan_bbl_id, bayi_id, staf_id, imd, vit_k1, salep_mata, hb0, keadaan_umum, catatan, dicatat_pada FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT asuhan_bbl_id, bayi_id, staf_id, imd, vit_k1, salep_mata, hb0, keadaan_umum, catatan, dicatat_pada FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Asuhan_BBL' WHEN 'UPDATE' THEN N'Ubah Asuhan_BBL' ELSE N'Hapus Asuhan_BBL' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pemeriksaan_bayi] ON dbo.[Pemeriksaan_Bayi]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pemeriksaan_Bayi',
        CAST(COALESCE((SELECT TOP 1 [pemeriksaan_bayi_id] FROM deleted), (SELECT TOP 1 [pemeriksaan_bayi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT pemeriksaan_bayi_id, bayi_id, kunjungan_id, staf_id, jenis, tgl_pemeriksaan, berat_gram, panjang_cm, lingkar_kepala_cm, suhu_c, kondisi_tali_pusat, menyusu, ikterus, tanda_bahaya, tgl_kontrol_berikutnya, catatan, created_at FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT pemeriksaan_bayi_id, bayi_id, kunjungan_id, staf_id, jenis, tgl_pemeriksaan, berat_gram, panjang_cm, lingkar_kepala_cm, suhu_c, kondisi_tali_pusat, menyusu, ikterus, tanda_bahaya, tgl_kontrol_berikutnya, catatan, created_at FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pemeriksaan_Bayi' WHEN 'UPDATE' THEN N'Ubah Pemeriksaan_Bayi' ELSE N'Hapus Pemeriksaan_Bayi' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_imunisasi_pasien] ON dbo.[Imunisasi_Pasien]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Imunisasi_Pasien',
        CAST(COALESCE((SELECT TOP 1 [imunisasi_id] FROM deleted), (SELECT TOP 1 [imunisasi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT imunisasi_id, pasien_id, vaksin_id, kunjungan_id, batch_id, staf_id, dosis_ke, tanggal FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT imunisasi_id, pasien_id, vaksin_id, kunjungan_id, batch_id, staf_id, dosis_ke, tanggal FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Imunisasi_Pasien' WHEN 'UPDATE' THEN N'Ubah Imunisasi_Pasien' ELSE N'Hapus Imunisasi_Pasien' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pelayanan_kb] ON dbo.[Pelayanan_KB]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pelayanan_KB',
        CAST(COALESCE((SELECT TOP 1 [kb_id] FROM deleted), (SELECT TOP 1 [kb_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT kb_id, pasien_id, metode_id, kunjungan_id, tanggal, kontrol_berikutnya, efek_samping FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT kb_id, pasien_id, metode_id, kunjungan_id, tanggal, kontrol_berikutnya, efek_samping FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pelayanan_KB' WHEN 'UPDATE' THEN N'Ubah Pelayanan_KB' ELSE N'Hapus Pelayanan_KB' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_rawat_inap] ON dbo.[Rawat_Inap]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Rawat_Inap',
        CAST(COALESCE((SELECT TOP 1 [rawat_inap_id] FROM deleted), (SELECT TOP 1 [rawat_inap_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT rawat_inap_id, kunjungan_id, bed_id, tgl_masuk, tgl_keluar, alasan_pindah, catatan_pulang FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT rawat_inap_id, kunjungan_id, bed_id, tgl_masuk, tgl_keluar, alasan_pindah, catatan_pulang FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Rawat_Inap' WHEN 'UPDATE' THEN N'Ubah Rawat_Inap' ELSE N'Hapus Rawat_Inap' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_tempat_tidur] ON dbo.[Tempat_Tidur]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Tempat_Tidur',
        CAST(COALESCE((SELECT TOP 1 [bed_id] FROM deleted), (SELECT TOP 1 [bed_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT bed_id, ruangan_id, kelas_id, no_bed, status FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT bed_id, ruangan_id, kelas_id, no_bed, status FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Tempat_Tidur' WHEN 'UPDATE' THEN N'Ubah Tempat_Tidur' ELSE N'Hapus Tempat_Tidur' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_operasi] ON dbo.[Operasi]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Operasi',
        CAST(COALESCE((SELECT TOP 1 [operasi_id] FROM deleted), (SELECT TOP 1 [operasi_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT operasi_id, kunjungan_id, layanan_id, ruangan_id, jenis_anestesi, jadwal_mulai, waktu_mulai, waktu_selesai, status, laporan FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT operasi_id, kunjungan_id, layanan_id, ruangan_id, jenis_anestesi, jadwal_mulai, waktu_mulai, waktu_selesai, status, laporan FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Operasi' WHEN 'UPDATE' THEN N'Ubah Operasi' ELSE N'Hapus Operasi' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_order_penunjang] ON dbo.[Order_Penunjang]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Order_Penunjang',
        CAST(COALESCE((SELECT TOP 1 [order_id] FROM deleted), (SELECT TOP 1 [order_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT order_id, kunjungan_id, staf_pemesan_id, jenis, waktu_order, status FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT order_id, kunjungan_id, staf_pemesan_id, jenis, waktu_order, status FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Order_Penunjang' WHEN 'UPDATE' THEN N'Ubah Order_Penunjang' ELSE N'Hapus Order_Penunjang' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_obat] ON dbo.[Obat]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Obat',
        CAST(COALESCE((SELECT TOP 1 [obat_id] FROM deleted), (SELECT TOP 1 [obat_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT obat_id, kode, nama_generik, nama_dagang, kategori, bentuk, satuan, kekuatan, golongan, stok_minimum, aktif FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT obat_id, kode, nama_generik, nama_dagang, kategori, bentuk, satuan, kekuatan, golongan, stok_minimum, aktif FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Obat' WHEN 'UPDATE' THEN N'Ubah Obat' ELSE N'Hapus Obat' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_batch_obat] ON dbo.[Batch_Obat]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Batch_Obat',
        CAST(COALESCE((SELECT TOP 1 [batch_id] FROM deleted), (SELECT TOP 1 [batch_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT batch_id, obat_id, penerimaan_id, no_batch, tgl_kedaluwarsa, harga_beli, tgl_masuk FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT batch_id, obat_id, penerimaan_id, no_batch, tgl_kedaluwarsa, harga_beli, tgl_masuk FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Batch_Obat' WHEN 'UPDATE' THEN N'Ubah Batch_Obat' ELSE N'Hapus Batch_Obat' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_stok_batch] ON dbo.[Stok_Batch]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Stok_Batch',
        CAST(COALESCE((SELECT TOP 1 [batch_id] FROM deleted), (SELECT TOP 1 [batch_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT batch_id, gudang_id, jumlah FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT batch_id, gudang_id, jumlah FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Stok_Batch' WHEN 'UPDATE' THEN N'Ubah Stok_Batch' ELSE N'Hapus Stok_Batch' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_resep] ON dbo.[Resep]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Resep',
        CAST(COALESCE((SELECT TOP 1 [resep_id] FROM deleted), (SELECT TOP 1 [resep_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT resep_id, kunjungan_id, staf_id, tanggal, status, override_alergi, alasan_override FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT resep_id, kunjungan_id, staf_id, tanggal, status, override_alergi, alasan_override FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Resep' WHEN 'UPDATE' THEN N'Ubah Resep' ELSE N'Hapus Resep' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pengeluaran_obat] ON dbo.[Pengeluaran_Obat]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pengeluaran_Obat',
        CAST(COALESCE((SELECT TOP 1 [pengeluaran_id] FROM deleted), (SELECT TOP 1 [pengeluaran_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT pengeluaran_id, resep_id, obat_id, batch_id, gudang_id, apoteker_staf_id, jumlah, waktu FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT pengeluaran_id, resep_id, obat_id, batch_id, gudang_id, apoteker_staf_id, jumlah, waktu FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pengeluaran_Obat' WHEN 'UPDATE' THEN N'Ubah Pengeluaran_Obat' ELSE N'Hapus Pengeluaran_Obat' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_tagihan] ON dbo.[Tagihan]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Tagihan',
        CAST(COALESCE((SELECT TOP 1 [tagihan_id] FROM deleted), (SELECT TOP 1 [tagihan_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Tagihan' WHEN 'UPDATE' THEN N'Ubah Tagihan' ELSE N'Hapus Tagihan' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_pembayaran] ON dbo.[Pembayaran]
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @aksi VARCHAR(40) =
        CASE WHEN EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted) THEN 'UPDATE'
             WHEN EXISTS (SELECT 1 FROM inserted) THEN 'INSERT'
             ELSE 'DELETE' END;
    INSERT INTO dbo.[Audit_Log] ([akun_id], [aksi], [tabel], [id_baris], [nilai_lama], [nilai_baru], [ip_address], [waktu], [user_ref], [keterangan])
    SELECT
        TRY_CAST(SESSION_CONTEXT(N'akun_id') AS UNIQUEIDENTIFIER),
        @aksi,
        N'Pembayaran',
        CAST(COALESCE((SELECT TOP 1 [pembayaran_id] FROM deleted), (SELECT TOP 1 [pembayaran_id] FROM inserted)) AS VARCHAR(40)),
        COALESCE((SELECT pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar FROM deleted FOR JSON PATH), N'[]'),
        COALESCE((SELECT pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar FROM inserted FOR JSON PATH), N'[]'),
        COALESCE(CONVERT(VARCHAR(45), CONNECTIONPROPERTY('client_net_address')), ''),
        SYSDATETIME(),
        CONVERT(NVARCHAR(50), SESSION_CONTEXT(N'user_ref')),
        COALESCE(
            CONVERT(NVARCHAR(200), SESSION_CONTEXT(N'keterangan')),
            CASE @aksi WHEN 'INSERT' THEN N'Tambah Pembayaran' WHEN 'UPDATE' THEN N'Ubah Pembayaran' ELSE N'Hapus Pembayaran' END);
END
GO

CREATE OR ALTER TRIGGER dbo.[trg_audit_logs_immutable] ON dbo.[Audit_Log]
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 50001, 'Audit_Log bersifat append-only: UPDATE/DELETE ditolak.', 1;
END
GO

GO
-- =====================================================================
-- BAGIAN 08 : 08_seed_bidan_rs.sql
-- =====================================================================
PRINT '>>> Menjalankan 08_seed_bidan_rs.sql...';
GO
-- =====================================================================
-- 08_seed_bidan_rs.sql
-- Seed master + akun demo 5 role + katalog layanan KIA (TSD 1.3 & 5).
-- Password semua akun demo: "password" (bcrypt cost 10).
-- Jalankan setelah 03-07. Idempoten: aman diulang.
-- =====================================================================
USE MiniWorldRS;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

BEGIN TRAN;

-- ===== Peran (5 role RBAC) =====
IF NOT EXISTS (SELECT 1 FROM dbo.Peran)
INSERT INTO dbo.Peran (peran_id, kode, nama) VALUES
 (NEWID(), 'SUPERADMIN',  'Superadmin'),
 (NEWID(), 'ADMIN_LOKAL', 'Admin Lokal'),
 (NEWID(), 'DOKTER',      'Dokter'),
 (NEWID(), 'STAFF',       'Staf'),
 (NEWID(), 'PASIEN',      'Pasien');

DECLARE @peran_super UNIQUEIDENTIFIER = (SELECT peran_id FROM dbo.Peran WHERE kode = 'SUPERADMIN');
DECLARE @peran_admin UNIQUEIDENTIFIER = (SELECT peran_id FROM dbo.Peran WHERE kode = 'ADMIN_LOKAL');
DECLARE @peran_dokter UNIQUEIDENTIFIER = (SELECT peran_id FROM dbo.Peran WHERE kode = 'DOKTER');
DECLARE @peran_staff UNIQUEIDENTIFIER = (SELECT peran_id FROM dbo.Peran WHERE kode = 'STAFF');

-- ===== Fasilitas =====
DECLARE @rs UNIQUEIDENTIFIER = (SELECT TOP 1 rumah_sakit_id FROM dbo.Rumah_Sakit);
IF @rs IS NULL
BEGIN
    SET @rs = NEWID();
    INSERT INTO dbo.Rumah_Sakit (rumah_sakit_id, kode_rs, nama, kelas, jenis, no_izin, alamat, telepon)
    VALUES (@rs, 'RS-BIDAN-01', 'Praktik Mandiri Bidan & Klinik Umum Terintegrasi', 'C', 'KLINIK',
            'IZN-2026-001', 'Jl. Kesehatan No. 1, Surakarta', '0271123456');
END

DECLARE @gedung UNIQUEIDENTIFIER = (SELECT TOP 1 gedung_id FROM dbo.Gedung);
IF @gedung IS NULL
BEGIN
    SET @gedung = NEWID();
    INSERT INTO dbo.Gedung (gedung_id, rumah_sakit_id, kode, nama, jumlah_lantai)
    VALUES (@gedung, @rs, 'GD-A', 'Gedung Utama', 2);
END

-- ===== Unit Pelayanan =====
IF NOT EXISTS (SELECT 1 FROM dbo.Unit_Pelayanan)
INSERT INTO dbo.Unit_Pelayanan (unit_id, rumah_sakit_id, kode, nama, jenis, aktif) VALUES
 (NEWID(), @rs, 'UNIT_BIDAN', 'Poli KIA / Praktik Mandiri Bidan', 'KEBIDANAN', 1),
 (NEWID(), @rs, 'POLI_UMUM',  'Poli Umum',                        'UMUM',      1),
 (NEWID(), @rs, 'IGD',        'Instalasi Gawat Darurat',          'UMUM',      1),
 (NEWID(), @rs, 'RANAP',      'Rawat Inap',                       'UMUM',      1),
 (NEWID(), @rs, 'OK',         'Kamar Operasi',                    'UMUM',      1),
 (NEWID(), @rs, 'LAB',        'Laboratorium',                     'PENUNJANG', 1),
 (NEWID(), @rs, 'RAD',        'Radiologi',                        'PENUNJANG', 1),
 (NEWID(), @rs, 'FARMASI',    'Farmasi / Depo Obat',              'PENUNJANG', 1);

DECLARE @unit_bidan UNIQUEIDENTIFIER = (SELECT unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'UNIT_BIDAN');
DECLARE @unit_umum  UNIQUEIDENTIFIER = (SELECT unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'POLI_UMUM');
DECLARE @unit_ranap UNIQUEIDENTIFIER = (SELECT unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'RANAP');
DECLARE @unit_lab   UNIQUEIDENTIFIER = (SELECT unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'LAB');
DECLARE @unit_farm  UNIQUEIDENTIFIER = (SELECT unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'FARMASI');

-- ===== Ruangan =====
IF NOT EXISTS (SELECT 1 FROM dbo.Ruangan)
INSERT INTO dbo.Ruangan (ruangan_id, unit_id, gedung_id, kode, nama, jenis, lantai, kapasitas, status) VALUES
 (NEWID(), @unit_bidan, @gedung, 'RG-BIDAN', 'Ruang Praktik Bidan', 'POLI',  1, 2, 'AKTIF'),
 (NEWID(), @unit_umum,  @gedung, 'RG-POLI',  'Ruang Poli Umum',     'POLI',  1, 2, 'AKTIF'),
 (NEWID(), @unit_ranap, @gedung, 'RG-RANAP', 'Bangsal Rawat Inap',  'BANGSAL', 2, 6, 'AKTIF');

-- ===== Kelas Perawatan =====
IF NOT EXISTS (SELECT 1 FROM dbo.Kelas_Perawatan)
INSERT INTO dbo.Kelas_Perawatan (kelas_id, kode, nama, urutan) VALUES
 (NEWID(), 'VVIP', 'VVIP', 1),
 (NEWID(), 'VIP',  'VIP',  2),
 (NEWID(), 'KLS1', 'Kelas I', 3),
 (NEWID(), 'KLS2', 'Kelas II', 4),
 (NEWID(), 'KLS3', 'Kelas III', 5);

DECLARE @rg_ranap UNIQUEIDENTIFIER = (SELECT ruangan_id FROM dbo.Ruangan WHERE kode = 'RG-RANAP');
DECLARE @kelas3   UNIQUEIDENTIFIER = (SELECT kelas_id FROM dbo.Kelas_Perawatan WHERE kode = 'KLS3');

IF NOT EXISTS (SELECT 1 FROM dbo.Tempat_Tidur)
INSERT INTO dbo.Tempat_Tidur (bed_id, ruangan_id, kelas_id, no_bed, status) VALUES
 (NEWID(), @rg_ranap, @kelas3, 'B-01', 'KOSONG'),
 (NEWID(), @rg_ranap, @kelas3, 'B-02', 'KOSONG'),
 (NEWID(), @rg_ranap, @kelas3, 'B-03', 'KOSONG');

-- ===== Profesi =====
IF NOT EXISTS (SELECT 1 FROM dbo.Profesi)
INSERT INTO dbo.Profesi (profesi_id, kode, nama, kategori) VALUES
 (NEWID(), 'DOKTER_UMUM',  'Dokter Umum',      'MEDIS'),
 (NEWID(), 'DOKTER_SP',    'Dokter Spesialis', 'MEDIS'),
 (NEWID(), 'BIDAN',        'Bidan',            'MEDIS'),
 (NEWID(), 'PERAWAT',      'Perawat',          'MEDIS'),
 (NEWID(), 'APOTEKER',     'Apoteker',         'PENUNJANG'),
 (NEWID(), 'ADMIN',        'Administrasi',     'NON_MEDIS'),
 (NEWID(), 'SOPIR',        'Sopir Ambulans',   'NON_MEDIS');

DECLARE @prof_dokter  UNIQUEIDENTIFIER = (SELECT profesi_id FROM dbo.Profesi WHERE kode = 'DOKTER_UMUM');
DECLARE @prof_bidan   UNIQUEIDENTIFIER = (SELECT profesi_id FROM dbo.Profesi WHERE kode = 'BIDAN');
DECLARE @prof_perawat UNIQUEIDENTIFIER = (SELECT profesi_id FROM dbo.Profesi WHERE kode = 'PERAWAT');
DECLARE @prof_admin   UNIQUEIDENTIFIER = (SELECT profesi_id FROM dbo.Profesi WHERE kode = 'ADMIN');

-- ===== Staf demo =====
IF NOT EXISTS (SELECT 1 FROM dbo.Staf)
INSERT INTO dbo.Staf (staf_id, nip, nama, jenis_kelamin, tgl_lahir, no_telepon, alamat,
                      profesi_id, unit_id, jabatan, status_kepegawaian, tgl_masuk, aktif, email) VALUES
 (NEWID(), 'NIP-001', 'Super Admin Sistem',    'L', '1990-01-01', '081200000001', 'Jl. Kesehatan No. 1', @prof_admin,   @unit_bidan, 'Kepala IT',        'TETAP', '2024-01-01', 1, 'superadmin@klinik.test'),
 (NEWID(), 'NIP-002', 'Admin Operasional',     'P', '1992-02-02', '081200000002', 'Jl. Kesehatan No. 2', @prof_admin,   @unit_bidan, 'Kepala Tata Usaha','TETAP', '2024-01-01', 1, 'admin@klinik.test'),
 (NEWID(), 'NIP-003', 'dr. Maizola Putri',     'P', '1988-03-03', '081200000003', 'Jl. Kesehatan No. 3', @prof_dokter,  @unit_umum,  'Dokter Umum',      'TETAP', '2024-01-01', 1, 'dokter@klinik.test'),
 (NEWID(), 'NIP-004', 'Yurlina AM., KEB.',     'P', '1985-04-04', '081200000004', 'Jl. Kesehatan No. 4', @prof_bidan,   @unit_bidan, 'Bidan Pemilik',    'TETAP', '2024-01-01', 1, 'bidan@klinik.test'),
 (NEWID(), 'NIP-005', 'Ns. Rina Kusuma',       'P', '1994-05-05', '081200000005', 'Jl. Kesehatan No. 5', @prof_perawat, @unit_ranap, 'Perawat Pelaksana','TETAP', '2024-01-01', 1, 'perawat@klinik.test'),
 (NEWID(), 'NIP-006', 'Dewi Anggraini',        'P', '1996-06-06', '081200000006', 'Jl. Kesehatan No. 6', @prof_admin,   @unit_umum,  'Resepsionis',      'TETAP', '2024-01-01', 1, 'resepsionis@klinik.test');

DECLARE @staf_super      UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-001');
DECLARE @staf_admin      UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-002');
DECLARE @staf_dokter     UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-003');
DECLARE @staf_bidan      UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-004');
DECLARE @staf_perawat    UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-005');
DECLARE @staf_resepsionis UNIQUEIDENTIFIER = (SELECT staf_id FROM dbo.Staf WHERE nip = 'NIP-006');

UPDATE dbo.Rumah_Sakit SET direktur_staf_id = @staf_super WHERE rumah_sakit_id = @rs;

-- ===== Akun demo (password: "password") =====
IF NOT EXISTS (SELECT 1 FROM dbo.Akun_Pengguna)
INSERT INTO dbo.Akun_Pengguna (akun_id, staf_id, peran_id, username, password_hash, aktif, percobaan_gagal, sub_peran) VALUES
 (NEWID(), @staf_super,       @peran_super,  'superadmin',   '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, NULL),
 (NEWID(), @staf_admin,       @peran_admin,  'admin',        '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, NULL),
 (NEWID(), @staf_dokter,      @peran_dokter, 'dokter',       '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, NULL),
 (NEWID(), @staf_bidan,       @peran_dokter, 'bidan',        '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, NULL),
 (NEWID(), @staf_perawat,     @peran_staff,  'perawat',      '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, 'PERAWAT'),
 (NEWID(), @staf_resepsionis, @peran_staff,  'resepsionis',  '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy', 1, 0, 'RESEPSIONIS');

-- ===== Penjamin =====
IF NOT EXISTS (SELECT 1 FROM dbo.Penjamin)
INSERT INTO dbo.Penjamin (penjamin_id, nama, jenis, no_kontrak, kontak, aktif) VALUES
 (NEWID(), 'Mandiri',       'MANDIRI',  'MDR-001', '0271123456', 1),
 (NEWID(), 'BPJS Kesehatan','BPJS',     'BPJS-001','0271123457', 1),
 (NEWID(), 'Asuransi Sehat','ASURANSI', 'ASR-001', '0271123458', 1);

-- ===== Layanan Medis & tarif =====
IF NOT EXISTS (SELECT 1 FROM dbo.Layanan_Medis)
INSERT INTO dbo.Layanan_Medis (layanan_id, unit_id, kode, nama, kategori, satuan, kode_icd9, aktif) VALUES
 (NEWID(), @unit_bidan, 'KIA-ANC',   'Pemeriksaan Kehamilan (ANC)',      'KEBIDANAN', 'kali', '99.01', 1),
 (NEWID(), @unit_bidan, 'KIA-PRSL',  'Persalinan Normal',                'KEBIDANAN', 'kali', '73.59', 1),
 (NEWID(), @unit_bidan, 'KIA-BBL',   'Asuhan Bayi Baru Lahir',           'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KN1',   'Kunjungan Neonatal KN1',           'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KN2',   'Kunjungan Neonatal KN2',           'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KN3',   'Kunjungan Neonatal KN3',           'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-TK',    'Pemantauan Tumbuh Kembang Bayi',   'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-IMN',   'Imunisasi Bayi',                   'KEBIDANAN', 'kali', '99.52', 1),
 (NEWID(), @unit_bidan, 'KIA-KBS',   'Pelayanan KB Suntik',              'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KBP',   'Pelayanan KB Pil',                 'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KBI',   'Pelayanan KB IUD',                 'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_bidan, 'KIA-KBM',   'Pelayanan KB Implan',              'KEBIDANAN', 'kali', '99.99', 1),
 (NEWID(), @unit_umum,  'UMU-KONS',  'Konsultasi Penyakit Umum',         'UMUM',      'kali', '99.01', 1),
 (NEWID(), @unit_lab,   'LAB-DARAH', 'Pemeriksaan Darah Lengkap',        'PENUNJANG', 'kali', '90.09', 1);

INSERT INTO dbo.Harga_Layanan (harga_layanan_id, layanan_id, penjamin_id, diubah_oleh, harga, berlaku_dari, alasan)
SELECT NEWID(), l.layanan_id, NULL, @staf_admin,
       CASE l.kode
            WHEN 'KIA-ANC'  THEN 50000 WHEN 'KIA-PRSL' THEN 1500000 WHEN 'KIA-BBL' THEN 150000
            WHEN 'KIA-KN1'  THEN 75000 WHEN 'KIA-KN2'  THEN 75000   WHEN 'KIA-KN3' THEN 75000
            WHEN 'KIA-TK'   THEN 60000 WHEN 'KIA-IMN'  THEN 50000   WHEN 'KIA-KBS' THEN 60000
            WHEN 'KIA-KBP'  THEN 30000 WHEN 'KIA-KBI'  THEN 250000  WHEN 'KIA-KBM' THEN 200000
            WHEN 'UMU-KONS' THEN 75000 ELSE 100000 END,
       '2026-01-01', 'Seed tarif awal'
  FROM dbo.Layanan_Medis l
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Harga_Layanan h WHERE h.layanan_id = l.layanan_id);

-- ===== Obat, vaksin, batch & stok =====
IF NOT EXISTS (SELECT 1 FROM dbo.Obat)
INSERT INTO dbo.Obat (obat_id, kode, nama_generik, nama_dagang, kategori, bentuk, satuan, kekuatan, golongan, stok_minimum, aktif) VALUES
 (NEWID(), 'OBT-PCT', 'Paracetamol',   'Paracetamol 500mg', 'OBAT',  'TABLET', 'tablet', '500 mg', 'BEBAS',     50,  1),
 (NEWID(), 'OBT-AMX', 'Amoxicillin',   'Amoxicillin 500mg', 'OBAT',  'KAPSUL', 'kapsul', '500 mg', 'KERAS',     50,  1),
 (NEWID(), 'OBT-FE',  'Tablet Fe',     'Tablet Tambah Darah','OBAT', 'TABLET', 'tablet', '60 mg',  'BEBAS',     100, 1),
 (NEWID(), 'OBT-BCG', 'Vaksin BCG',    'BCG Bio Farma',     'OBAT',  'INJEKSI','vial',   '1 dosis','VAKSIN',   5,   1),
 (NEWID(), 'OBT-HB0', 'Vaksin HepB0',  'HepB0 Bio Farma',   'OBAT',  'INJEKSI','vial',   '1 dosis','VAKSIN',   5,   1);

DECLARE @obat_pct UNIQUEIDENTIFIER = (SELECT obat_id FROM dbo.Obat WHERE kode = 'OBT-PCT');
DECLARE @obat_bcg UNIQUEIDENTIFIER = (SELECT obat_id FROM dbo.Obat WHERE kode = 'OBT-BCG');
DECLARE @obat_hb0 UNIQUEIDENTIFIER = (SELECT obat_id FROM dbo.Obat WHERE kode = 'OBT-HB0');

IF NOT EXISTS (SELECT 1 FROM dbo.Gudang)
INSERT INTO dbo.Gudang (gudang_id, unit_id, nama, jenis) VALUES
 (NEWID(), @unit_farm, 'Gudang Farmasi Utama', 'UTAMA'),
 (NEWID(), @unit_bidan,'Depo Obat Bidan',      'DEPO');

DECLARE @gudang_utama UNIQUEIDENTIFIER = (SELECT gudang_id FROM dbo.Gudang WHERE nama = 'Gudang Farmasi Utama');

DECLARE @batch_pct UNIQUEIDENTIFIER = NEWID();
DECLARE @batch_bcg UNIQUEIDENTIFIER = NEWID();
INSERT INTO dbo.Batch_Obat (batch_id, obat_id, no_batch, tgl_kedaluwarsa, harga_beli, tgl_masuk) VALUES
 (@batch_pct, @obat_pct, 'B-PCT-01', '2027-12-31', 300,  '2026-01-05'),
 (@batch_bcg, @obat_bcg, 'B-BCG-01', '2027-06-30', 25000,'2026-01-05'),
 (NEWID(),    @obat_hb0, 'B-HB0-01', '2027-06-30', 25000,'2026-01-05');

INSERT INTO dbo.Stok_Batch (batch_id, gudang_id, jumlah) VALUES
 (@batch_pct, @gudang_utama, 500),
 (@batch_bcg, @gudang_utama, 20),
 ((SELECT batch_id FROM dbo.Batch_Obat WHERE no_batch = 'B-HB0-01'), @gudang_utama, 20);

INSERT INTO dbo.Mutasi_Stok (mutasi_id, batch_id, gudang_id, staf_id, jenis, jumlah, waktu, keterangan)
SELECT NEWID(), sb.batch_id, sb.gudang_id, @staf_admin, 'MASUK', sb.jumlah, SYSDATETIME(), 'Seed stok awal'
  FROM dbo.Stok_Batch sb
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Mutasi_Stok m WHERE m.batch_id = sb.batch_id);

INSERT INTO dbo.Harga_Obat (harga_obat_id, obat_id, diubah_oleh, harga_jual, berlaku_dari, alasan)
SELECT NEWID(), o.obat_id, @staf_admin, 1000, '2026-01-01', 'Seed harga obat'
  FROM dbo.Obat o
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Harga_Obat ho WHERE ho.obat_id = o.obat_id);

-- ===== Vaksin =====
IF NOT EXISTS (SELECT 1 FROM dbo.Vaksin)
INSERT INTO dbo.Vaksin (vaksin_id, obat_id, nama, jumlah_dosis_standar, usia_anjuran) VALUES
 (NEWID(), @obat_bcg, 'BCG',   1, '0-1 bulan'),
 (NEWID(), @obat_hb0, 'HepB0', 1, '0-7 hari');

-- ===== Metode KB =====
IF NOT EXISTS (SELECT 1 FROM dbo.Metode_KB)
INSERT INTO dbo.Metode_KB (metode_id, obat_id, nama, jenis) VALUES
 (NEWID(), NULL, 'KB Suntik 3 Bulan', 'HORMONAL'),
 (NEWID(), NULL, 'KB Pil',            'HORMONAL'),
 (NEWID(), NULL, 'IUD',               'ALKON'),
 (NEWID(), NULL, 'Implan',            'ALKON');

-- ===== Parameter Lab =====
IF NOT EXISTS (SELECT 1 FROM dbo.Parameter_Lab)
INSERT INTO dbo.Parameter_Lab (parameter_id, layanan_id, nama, satuan, nilai_rujukan_min, nilai_rujukan_maks)
SELECT NEWID(), l.layanan_id, v.nama, v.satuan, v.vmin, v.vmax
  FROM dbo.Layanan_Medis l
 CROSS JOIN (VALUES ('Hemoglobin','g/dL',12.0,16.0),
                    ('Leukosit','10^3/uL',4.0,10.0),
                    ('Gula Darah Sewaktu','mg/dL',70,200)) v(nama, satuan, vmin, vmax)
 WHERE l.kode = 'LAB-DARAH';

-- ===== Jenis Diet =====
IF NOT EXISTS (SELECT 1 FROM dbo.Jenis_Diet)
INSERT INTO dbo.Jenis_Diet (diet_id, kode, nama, keterangan) VALUES
 (NEWID(), 'DIET-BIASA', 'Diet Biasa',        'Makanan rumah sakit standar'),
 (NEWID(), 'DIET-RENDAH', 'Diet Rendah Garam','Untuk pasien hipertensi');

-- ===== Konten publik =====
IF EXISTS (SELECT 1 FROM dbo.Konten_Publik WHERE tipe = 'PROFIL')
  UPDATE dbo.Konten_Publik
     SET judul = N'Praktik Mandiri Bidan & Pelayanan Umum',
         isi = N'Melayani asuhan kehamilan, persalinan, KB, imunisasi, tumbuh kembang anak, dan konsultasi penyakit umum dalam satu pintu.',
         media_url = '', urutan = 1, terbit = 1, dihapus = 0, updated_at = SYSDATETIME()
   WHERE tipe = 'PROFIL';
ELSE
  INSERT INTO dbo.Konten_Publik (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus) VALUES
   (NEWID(), 'PROFIL', N'Praktik Mandiri Bidan & Pelayanan Umum',
    N'Melayani asuhan kehamilan, persalinan, KB, imunisasi, tumbuh kembang anak, dan konsultasi penyakit umum dalam satu pintu.',
    '', 1, 1, 0);

IF EXISTS (SELECT 1 FROM dbo.Konten_Publik WHERE tipe = 'KONTAK')
  UPDATE dbo.Konten_Publik
     SET judul = N'Hubungi Kami',
         isi = N'Perumahan bougenville lestari Blk. FG - FH No.12, RT.22, Kenali Besar, Simpang rimbo, Kota Jambi, Jambi 36361 | Telepon/WA: 085377998889 | Email: info@bidanriaindrasti.id',
         media_url = '', urutan = 2, terbit = 1, dihapus = 0, updated_at = SYSDATETIME()
   WHERE tipe = 'KONTAK';
ELSE
  INSERT INTO dbo.Konten_Publik (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus) VALUES
   (NEWID(), 'KONTAK', N'Hubungi Kami',
    N'Perumahan bougenville lestari Blk. FG - FH No.12, RT.22, Kenali Besar, Simpang rimbo, Kota Jambi, Jambi 36361 | Telepon/WA: 085377998889 | Email: info@bidanriaindrasti.id',
    '', 2, 1, 0);

IF EXISTS (SELECT 1 FROM dbo.Konten_Publik WHERE tipe = 'EDUKASI' AND judul = N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)')
  UPDATE dbo.Konten_Publik
     SET isi = N'Pemeriksaan kehamilan rutin membantu memantau kesehatan ibu dan janin, mendeteksi risiko lebih awal, serta memastikan persiapan persalinan yang aman. Jadwalkan ANC sesuai anjuran tenaga kesehatan.',
         media_url = '', urutan = 3, terbit = 1, dihapus = 0, updated_at = SYSDATETIME()
   WHERE tipe = 'EDUKASI' AND judul = N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)';
ELSE
  INSERT INTO dbo.Konten_Publik (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus) VALUES
   (NEWID(), 'EDUKASI', N'Pentingnya Pemeriksaan Kehamilan Rutin (ANC)',
    N'Pemeriksaan kehamilan rutin membantu memantau kesehatan ibu dan janin, mendeteksi risiko lebih awal, serta memastikan persiapan persalinan yang aman. Jadwalkan ANC sesuai anjuran tenaga kesehatan.',
    '', 3, 1, 0);

IF EXISTS (SELECT 1 FROM dbo.Konten_Publik WHERE tipe = 'EDUKASI' AND judul = N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai')
  UPDATE dbo.Konten_Publik
     SET isi = N'Segera hubungi fasilitas kesehatan jika terjadi perdarahan, nyeri perut hebat, demam tinggi, gerakan janin berkurang, atau keluar cairan sebelum waktunya. Jangan menunda pemeriksaan.',
         media_url = '', urutan = 4, terbit = 1, dihapus = 0, updated_at = SYSDATETIME()
   WHERE tipe = 'EDUKASI' AND judul = N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai';
ELSE
  INSERT INTO dbo.Konten_Publik (konten_id, tipe, judul, isi, media_url, urutan, terbit, dihapus) VALUES
   (NEWID(), 'EDUKASI', N'Tanda Bahaya Kehamilan yang Perlu Diwaspadai',
    N'Segera hubungi fasilitas kesehatan jika terjadi perdarahan, nyeri perut hebat, demam tinggi, gerakan janin berkurang, atau keluar cairan sebelum waktunya. Jangan menunda pemeriksaan.',
    '', 4, 1, 0);

-- ===== Jadwal Praktik Sesi (Pagi & Sore) =====
IF NOT EXISTS (SELECT 1 FROM dbo.Jadwal_Praktik WHERE tanggal >= CAST(SYSDATETIME() AS DATE))
BEGIN
  DECLARE @staf_bdn_jdwl UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM dbo.Staf WHERE nip = 'STF-BDN-01');
  IF @staf_bdn_jdwl IS NULL SET @staf_bdn_jdwl = (SELECT TOP 1 staf_id FROM dbo.Staf WHERE aktif = 1);
  DECLARE @unit_bdn_jdwl UNIQUEIDENTIFIER = (SELECT TOP 1 unit_id FROM dbo.Unit_Pelayanan WHERE kode = 'UNIT_BIDAN');
  IF @unit_bdn_jdwl IS NULL SET @unit_bdn_jdwl = (SELECT TOP 1 unit_id FROM dbo.Unit_Pelayanan WHERE aktif = 1);
  DECLARE @rg_kia_jdwl   UNIQUEIDENTIFIER = (SELECT TOP 1 ruangan_id FROM dbo.Ruangan WHERE kode = 'RG-KIA');
  IF @rg_kia_jdwl IS NULL SET @rg_kia_jdwl = (SELECT TOP 1 ruangan_id FROM dbo.Ruangan WHERE status = 'AKTIF');

  IF @staf_bdn_jdwl IS NOT NULL AND @unit_bdn_jdwl IS NOT NULL AND @rg_kia_jdwl IS NOT NULL
  BEGIN
    DECLARE @jdwl_i INT = 0;
    WHILE @jdwl_i < 14
    BEGIN
      DECLARE @tgl_sesi DATE = DATEADD(DAY, @jdwl_i, CAST(SYSDATETIME() AS DATE));
      INSERT INTO dbo.Jadwal_Praktik (jadwal_id, staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif)
      VALUES (NEWID(), @staf_bdn_jdwl, @unit_bdn_jdwl, @rg_kia_jdwl, @tgl_sesi, '08:00:00', '12:00:00', 15, 20, 1);
      INSERT INTO dbo.Jadwal_Praktik (jadwal_id, staf_id, unit_id, ruangan_id, tanggal, jam_mulai, jam_selesai, kuota_maks, durasi_per_pasien, aktif)
      VALUES (NEWID(), @staf_bdn_jdwl, @unit_bdn_jdwl, @rg_kia_jdwl, @tgl_sesi, '16:00:00', '20:00:00', 15, 20, 1);
      SET @jdwl_i = @jdwl_i + 1;
    END
  END
END

COMMIT;
GO

SELECT 'peran' AS objek, COUNT(*) AS jumlah FROM dbo.Peran
UNION ALL SELECT 'unit',    COUNT(*) FROM dbo.Unit_Pelayanan
UNION ALL SELECT 'staf',    COUNT(*) FROM dbo.Staf
UNION ALL SELECT 'akun',    COUNT(*) FROM dbo.Akun_Pengguna
UNION ALL SELECT 'layanan', COUNT(*) FROM dbo.Layanan_Medis
UNION ALL SELECT 'obat',    COUNT(*) FROM dbo.Obat;
GO

GO
-- =====================================================================
-- BAGIAN 09 : 09_sequence_no_rm.sql
-- =====================================================================
PRINT '>>> Menjalankan 09_sequence_no_rm.sql...';
GO
use MiniWorldRS

IF NOT EXISTS (SELECT 1 FROM sys.sequences WHERE name = 'Seq_NoRM')
BEGIN
  DECLARE @start BIGINT = (
    SELECT ISNULL(MAX(CAST(no_rm AS INT)), 0) + 1
      FROM [Pasien] WHERE ISNUMERIC(no_rm) = 1 AND CAST(no_rm AS INT) < 1000000
  );
  EXEC('CREATE SEQUENCE dbo.Seq_NoRM AS BIGINT START WITH ' + @start + ' INCREMENT BY 1 CACHE 20');
END
GO

GO
-- =====================================================================
-- BAGIAN 10 : 10_bayi_apgar_nullable.sql
-- =====================================================================
PRINT '>>> Menjalankan 10_bayi_apgar_nullable.sql...';
GO
use MiniWorldRS

IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Bayi_Lahir') AND name = 'apgar_1' AND is_nullable = 0)
  ALTER TABLE [Bayi_Lahir] ALTER COLUMN apgar_1 SMALLINT NULL;
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Bayi_Lahir') AND name = 'apgar_5' AND is_nullable = 0)
  ALTER TABLE [Bayi_Lahir] ALTER COLUMN apgar_5 SMALLINT NULL;
GO

GO
-- =====================================================================
-- BAGIAN 11 : 11_audit_trigger_guard.sql
-- =====================================================================
PRINT '>>> Menjalankan 11_audit_trigger_guard.sql...';
GO
DECLARE @def NVARCHAR(MAX), @sql NVARCHAR(MAX);
DECLARE cur CURSOR LOCAL FAST_FORWARD FOR
  SELECT OBJECT_DEFINITION(t.object_id)
    FROM sys.triggers t
   WHERE t.name LIKE 'trg_audit[_]%'
     AND t.name <> 'trg_audit_logs_immutable'
     AND t.is_disabled = 0;

OPEN cur;
FETCH NEXT FROM cur INTO @def;

WHILE @@FETCH_STATUS = 0
BEGIN
  IF @def NOT LIKE '%IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted) RETURN;%'
  BEGIN
    SET @sql = REPLACE(@def, 'SET NOCOUNT ON;',
      'SET NOCOUNT ON;' + CHAR(13) + CHAR(10) +
      '    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted) RETURN;');
    SET @sql = STUFF(@sql, 1, CHARINDEX('TRIGGER', @sql) - 1, 'ALTER ');
    EXEC sp_executesql @sql;
  END
  FETCH NEXT FROM cur INTO @def;
END

CLOSE cur;
DEALLOCATE cur;
GO

GO
-- =====================================================================
-- BAGIAN 12 : 12_audit_keterangan.sql
-- =====================================================================
PRINT '>>> Menjalankan 12_audit_keterangan.sql...';
GO
-- =====================================================================
-- 12_audit_keterangan.sql
-- Migrasi DB existing: kolom keterangan pada Audit_Log (append-only).
-- Jalankan file ini, lalu jalankan ulang 07_audit_triggers.sql
-- (trigger memakai CREATE OR ALTER).
-- =====================================================================
USE MiniWorldRS;
GO

IF COL_LENGTH('dbo.Audit_Log', 'keterangan') IS NULL
    ALTER TABLE dbo.[Audit_Log] ADD [keterangan] NVARCHAR(200) NULL;
GO

GO
-- =====================================================================
-- BAGIAN 13 : 13_audit_scrub_password_hash.sql
-- =====================================================================
PRINT '>>> Menjalankan 13_audit_scrub_password_hash.sql...';
GO
-- =====================================================================
-- 13_audit_scrub_password_hash.sql
-- Satu kali: hapus kunci password_hash dari baris Audit_Log lama.
-- Audit_Log append-only, jadi trigger immutable dimatikan sementara.
-- =====================================================================
USE MiniWorldRS;
GO

ALTER TABLE dbo.[Audit_Log] DISABLE TRIGGER [trg_audit_logs_immutable];
GO

DECLARE @i INT = 0;
WHILE @i < 20
BEGIN
    UPDATE dbo.[Audit_Log]
       SET nilai_lama = JSON_MODIFY(nilai_lama, CONCAT('$[', @i, '].password_hash'), NULL),
           nilai_baru = JSON_MODIFY(nilai_baru, CONCAT('$[', @i, '].password_hash'), NULL)
     WHERE nilai_lama LIKE '%"password_hash"%' OR nilai_baru LIKE '%"password_hash"%';
    SET @i += 1;
END
GO

ALTER TABLE dbo.[Audit_Log] ENABLE TRIGGER [trg_audit_logs_immutable];
GO

GO
-- =====================================================================
-- BAGIAN 14 : 14_seed_demo_pasien.sql
-- =====================================================================
PRINT '>>> Menjalankan 14_seed_demo_pasien.sql...';
GO
-- =====================================================================
-- 14_seed_demo_pasien.sql
-- Seed 3 pasien demo + kunjungan + tagihan agar dashboard tidak kosong.
-- Idempotent: dicek berdasarkan NIK. Aman dijalankan berulang.
-- =====================================================================
USE MiniWorldRS;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

DECLARE @unit_kia UNIQUEIDENTIFIER =
  (SELECT TOP 1 unit_id FROM dbo.[Unit_Pelayanan] WHERE kode = 'UNIT_BIDAN' OR nama LIKE '%KIA%' OR nama LIKE '%Kebidanan%');
IF @unit_kia IS NULL
  SET @unit_kia = (SELECT TOP 1 unit_id FROM dbo.[Unit_Pelayanan] WHERE aktif = 1);

DECLARE @staf UNIQUEIDENTIFIER =
  (SELECT TOP 1 staf_id FROM dbo.[Staf] WHERE jabatan LIKE '%Bidan%' OR jabatan LIKE '%Dokter%' OR aktif = 1);

DECLARE @penjamin UNIQUEIDENTIFIER =
  (SELECT TOP 1 penjamin_id FROM dbo.[Penjamin] WHERE jenis = 'MANDIRI' OR nama LIKE '%Mandiri%');
IF @penjamin IS NULL
  SET @penjamin = (SELECT TOP 1 penjamin_id FROM dbo.[Penjamin] WHERE aktif = 1);

DECLARE @penjamin_bpjs UNIQUEIDENTIFIER =
  (SELECT TOP 1 penjamin_id FROM dbo.[Penjamin] WHERE jenis = 'BPJS' OR nama LIKE '%BPJS%');
IF @penjamin_bpjs IS NULL
  SET @penjamin_bpjs = @penjamin;

IF @unit_kia IS NULL OR @staf IS NULL OR @penjamin IS NULL
BEGIN
  RAISERROR('Seed demo gagal: unit KIA, staf, atau penjamin tidak ditemukan.', 16, 1);
  RETURN;
END

-- Pasien 1
IF NOT EXISTS (SELECT 1 FROM dbo.[Pasien] WHERE nik = '1571010101010001')
BEGIN
  DECLARE @p1 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Pasien]
    (pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat,
     no_telepon, gol_darah, status_pernikahan, pekerjaan, email)
  VALUES
    (@p1, RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
     '1571010101010001', N'Siti Aminah', 'P', '1995-03-12', N'Jambi',
     N'Jl. Melati No. 1', '081234567001', 'O', 'MENIKAH', N'Ibu Rumah Tangga',
     'siti.aminah@example.com');

  DECLARE @k1 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Kunjungan]
    (kunjungan_id, pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, tgl_masuk, status)
  VALUES
    (@k1, @p1, @unit_kia, @staf, @penjamin, 'RAWAT_JALAN',
     CAST(SYSDATETIME() AS DATE), 'SELESAI');

  DECLARE @t1 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Tagihan] (tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
  VALUES (@t1, @k1, 150000, 150000, 'LUNAS', CAST(SYSDATETIME() AS DATE));

  INSERT INTO dbo.[Pembayaran] (pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar)
  VALUES (NEWID(), @t1, @penjamin, @staf, 150000, 'TUNAI', 'PELUNASAN', SYSDATETIME());
END

-- Pasien 2
IF NOT EXISTS (SELECT 1 FROM dbo.[Pasien] WHERE nik = '1571010101010002')
BEGIN
  DECLARE @p2 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Pasien]
    (pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat,
     no_telepon, gol_darah, status_pernikahan, pekerjaan, email)
  VALUES
    (@p2, RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
     '1571010101010002', N'Dewi Lestari', 'P', '1992-08-21', N'Jambi',
     N'Jl. Anggrek No. 7', '081234567002', 'A', 'MENIKAH', N'Karyawan Swasta',
     'dewi.lestari@example.com');

  DECLARE @k2 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Kunjungan]
    (kunjungan_id, pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, tgl_masuk, status)
  VALUES
    (@k2, @p2, @unit_kia, @staf, @penjamin, 'KONTROL',
     CAST(SYSDATETIME() AS DATE), 'SELESAI');

  DECLARE @t2 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Tagihan] (tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
  VALUES (@t2, @k2, 200000, 200000, 'LUNAS', CAST(SYSDATETIME() AS DATE));

  INSERT INTO dbo.[Pembayaran] (pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar)
  VALUES (NEWID(), @t2, @penjamin, @staf, 200000, 'QRIS', 'PELUNASAN', SYSDATETIME());
END

-- Pasien 3
IF NOT EXISTS (SELECT 1 FROM dbo.[Pasien] WHERE nik = '1571010101010003')
BEGIN
  DECLARE @p3 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Pasien]
    (pasien_id, no_rm, nik, nama, jenis_kelamin, tgl_lahir, tempat_lahir, alamat,
     no_telepon, gol_darah, status_pernikahan, pekerjaan, email)
  VALUES
    (@p3, RIGHT('000000' + CAST(NEXT VALUE FOR dbo.Seq_NoRM AS VARCHAR(10)), 6),
     '1571010101010003', N'Rina Wulandari', 'P', '1998-11-05', N'Jambi',
     N'Jl. Kenanga No. 12', '081234567003', 'B', 'BELUM_MENIKAH', N'Mahasiswa',
     'rina.wulandari@example.com');

  DECLARE @k3 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Kunjungan]
    (kunjungan_id, pasien_id, unit_id, dpjp_staf_id, penjamin_id, jenis_kunjungan, tgl_masuk, status)
  VALUES
    (@k3, @p3, @unit_kia, @staf, @penjamin_bpjs, 'RAWAT_JALAN',
     CAST(SYSDATETIME() AS DATE), 'SELESAI');

  DECLARE @t3 UNIQUEIDENTIFIER = NEWID();
  INSERT INTO dbo.[Tagihan] (tagihan_id, kunjungan_id, total_tagihan, total_dibayar, status, tgl_terbit)
  VALUES (@t3, @k3, 175000, 0, 'BELUM_LUNAS', CAST(SYSDATETIME() AS DATE));
END
GO

GO
-- =====================================================================
-- BAGIAN 15 : 15_akun_pengguna_email_dan_pasien.sql
-- =====================================================================
PRINT '>>> Menjalankan 15_akun_pengguna_email_dan_pasien.sql...';
GO
-- =====================================================================
-- 15_akun_pengguna_email_dan_pasien.sql
-- Tambah kolom email pada Akun_Pengguna jika belum ada, serta
-- pastikan peran PASIEN terdaftar dan seed akun & data klinis pasien demo.
-- =====================================================================
USE MiniWorldRS;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- 1. Pastikan kolom-kolom ekstensi pada Akun_Pengguna tersedia
IF COL_LENGTH('dbo.Akun_Pengguna', 'pasien_id') IS NULL
BEGIN
    ALTER TABLE dbo.[Akun_Pengguna] ADD [pasien_id] UNIQUEIDENTIFIER NULL;
END
GO

IF COL_LENGTH('dbo.Akun_Pengguna', 'email') IS NULL
BEGIN
    ALTER TABLE dbo.[Akun_Pengguna] ADD [email] VARCHAR(254) NULL;
END
GO

IF COL_LENGTH('dbo.Pasien', 'email') IS NULL
BEGIN
    ALTER TABLE dbo.[Pasien] ADD [email] VARCHAR(254) NULL;
END
GO

IF COL_LENGTH('dbo.Staf', 'email') IS NULL
BEGIN
    ALTER TABLE dbo.[Staf] ADD [email] VARCHAR(254) NULL;
END
GO

IF COL_LENGTH('dbo.Akun_Pengguna', 'sub_peran') IS NULL
BEGIN
    ALTER TABLE dbo.[Akun_Pengguna] ADD [sub_peran] VARCHAR(20) NULL;
END
GO

IF COL_LENGTH('dbo.Audit_Log', 'user_ref') IS NULL
BEGIN
    ALTER TABLE dbo.[Audit_Log] ADD [user_ref] NVARCHAR(50) NULL;
END
GO

IF COL_LENGTH('dbo.Audit_Log', 'keterangan') IS NULL
BEGIN
    ALTER TABLE dbo.[Audit_Log] ADD [keterangan] NVARCHAR(200) NULL;
END
GO

-- Jadikan staf_id nullable agar akun pasien dapat dibuat
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Akun_Pengguna') AND name = 'staf_id' AND is_nullable = 0)
    ALTER TABLE dbo.[Akun_Pengguna] ALTER COLUMN [staf_id] UNIQUEIDENTIFIER NULL;
GO

-- Drop constraint unik kaku pada staf_id jika ada
DECLARE @con_name NVARCHAR(128);
SELECT @con_name = name FROM sys.key_constraints WHERE parent_object_id = OBJECT_ID('dbo.Akun_Pengguna') AND type = 'UQ' AND name LIKE '%staf%';
IF @con_name IS NOT NULL
BEGIN
    EXEC('ALTER TABLE dbo.[Akun_Pengguna] DROP CONSTRAINT [' + @con_name + ']');
END
GO

-- 2. Pastikan peran RBAC standar tersedia
IF NOT EXISTS (SELECT 1 FROM dbo.[Peran] WHERE kode = 'SUPERADMIN')
    INSERT INTO dbo.[Peran] (peran_id, kode, nama) VALUES (NEWID(), 'SUPERADMIN', 'Superadmin');

IF NOT EXISTS (SELECT 1 FROM dbo.[Peran] WHERE kode = 'ADMIN_LOKAL')
    INSERT INTO dbo.[Peran] (peran_id, kode, nama) VALUES (NEWID(), 'ADMIN_LOKAL', 'Admin Lokal');

IF NOT EXISTS (SELECT 1 FROM dbo.[Peran] WHERE kode = 'DOKTER')
    INSERT INTO dbo.[Peran] (peran_id, kode, nama) VALUES (NEWID(), 'DOKTER', 'Bidan Praktik Mandiri');
ELSE
    UPDATE dbo.[Peran] SET nama = 'Bidan Praktik Mandiri' WHERE kode = 'DOKTER';

IF NOT EXISTS (SELECT 1 FROM dbo.[Peran] WHERE kode = 'STAFF')
    INSERT INTO dbo.[Peran] (peran_id, kode, nama) VALUES (NEWID(), 'STAFF', 'Staf');

IF NOT EXISTS (SELECT 1 FROM dbo.[Peran] WHERE kode = 'PASIEN')
    INSERT INTO dbo.[Peran] (peran_id, kode, nama) VALUES (NEWID(), 'PASIEN', 'Pasien');
GO

-- 3. Sinkronkan akun staf & pastikan password bcrypt valid (password: 'password123')
DECLARE @peran_super UNIQUEIDENTIFIER = (SELECT TOP 1 peran_id FROM dbo.[Peran] WHERE kode = 'SUPERADMIN');
DECLARE @peran_admin UNIQUEIDENTIFIER = (SELECT TOP 1 peran_id FROM dbo.[Peran] WHERE kode = 'ADMIN_LOKAL');
DECLARE @peran_dokter UNIQUEIDENTIFIER = (SELECT TOP 1 peran_id FROM dbo.[Peran] WHERE kode = 'DOKTER');
DECLARE @peran_pasien UNIQUEIDENTIFIER = (SELECT TOP 1 peran_id FROM dbo.[Peran] WHERE kode = 'PASIEN');

-- Hash untuk 'password123' (bcrypt)
DECLARE @hash_pw VARCHAR(100) = '$2b$10$mS3UyJqS2cChIr.tdu4tTu1kDYz9PGc6ur9REIJb4qqwNF2XBTluy';

-- Update password dummy yang lama dengan hash password123 yang valid
UPDATE dbo.[Akun_Pengguna]
   SET password_hash = @hash_pw,
       percobaan_gagal = 0,
       terkunci_sampai = NULL
 WHERE username IN ('superadmin', 'admin', 'bidan', 'sitiaminah', 'apoteker1')
    OR password_hash = 'HASH-DUMMY';

-- Map akun staf yang sudah ada ke kode peran RBAC aplikasi & sediakan username standar
IF EXISTS (SELECT 1 FROM dbo.[Akun_Pengguna] WHERE username = 'admin_sistem1')
    UPDATE dbo.[Akun_Pengguna] SET username = 'superadmin', peran_id = @peran_super WHERE username = 'admin_sistem1';

IF EXISTS (SELECT 1 FROM dbo.[Akun_Pengguna] WHERE username = 'bidan1')
    UPDATE dbo.[Akun_Pengguna] SET username = 'bidan', peran_id = @peran_dokter WHERE username = 'bidan1';

IF EXISTS (SELECT 1 FROM dbo.[Akun_Pengguna] WHERE username = 'admin_ops1')
    UPDATE dbo.[Akun_Pengguna] SET username = 'admin', peran_id = @peran_admin WHERE username = 'admin_ops1';

-- 4. Seed akun pengguna demo pasien (Siti Aminah: sitiaminah / password123)
DECLARE @pasien_siti UNIQUEIDENTIFIER = (SELECT TOP 1 pasien_id FROM dbo.[Pasien] WHERE nik IN ('1571010101010001', '3372010101900001') OR nama LIKE '%Siti Aminah%');

IF @peran_pasien IS NOT NULL AND @pasien_siti IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[Akun_Pengguna] WHERE username = 'sitiaminah' OR pasien_id = @pasien_siti)
    BEGIN
        INSERT INTO dbo.[Akun_Pengguna]
            (akun_id, staf_id, peran_id, username, password_hash, aktif, percobaan_gagal, pasien_id, email)
        VALUES
            (NEWID(), NULL, @peran_pasien, 'sitiaminah', @hash_pw, 1, 0, @pasien_siti, 'siti.aminah@example.com');
    END
END
GO

-- Pastikan ada data Tagihan_Rincian untuk rincian arus pendapatan per pos layanan
DECLARE @t1 UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM dbo.[Tagihan] WHERE total_tagihan = 150000);
DECLARE @t2 UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM dbo.[Tagihan] WHERE total_tagihan = 200000);
DECLARE @t3 UNIQUEIDENTIFIER = (SELECT TOP 1 tagihan_id FROM dbo.[Tagihan] WHERE total_tagihan = 175000);
DECLARE @layanan_anc UNIQUEIDENTIFIER = (SELECT TOP 1 layanan_id FROM dbo.[Layanan_Medis] WHERE nama LIKE '%ANC%' OR nama LIKE '%Kehamilan%');
DECLARE @layanan_kb UNIQUEIDENTIFIER = (SELECT TOP 1 layanan_id FROM dbo.[Layanan_Medis] WHERE nama LIKE '%KB%' OR nama LIKE '%Kontrasepsi%');
DECLARE @layanan_umum UNIQUEIDENTIFIER = (SELECT TOP 1 layanan_id FROM dbo.[Layanan_Medis] WHERE nama LIKE '%Umum%');
DECLARE @staf_kasir UNIQUEIDENTIFIER = (SELECT TOP 1 staf_id FROM dbo.[Staf]);
DECLARE @penjamin_bpjs UNIQUEIDENTIFIER = (SELECT TOP 1 penjamin_id FROM dbo.[Penjamin] WHERE jenis = 'BPJS');
DECLARE @penjamin_mandiri UNIQUEIDENTIFIER = (SELECT TOP 1 penjamin_id FROM dbo.[Penjamin] WHERE jenis = 'MANDIRI');

IF @layanan_anc IS NULL
  SET @layanan_anc = (SELECT TOP 1 layanan_id FROM dbo.[Layanan_Medis]);

IF @t1 IS NOT NULL AND @layanan_anc IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[Tagihan_Rincian] WHERE tagihan_id = @t1)
    BEGIN
        INSERT INTO dbo.[Tagihan_Rincian] (rincian_id, tagihan_id, layanan_id, qty, harga_satuan, subtotal)
        VALUES (NEWID(), @t1, @layanan_anc, 1, 150000, 150000);
    END
END

IF @t2 IS NOT NULL AND @layanan_kb IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[Tagihan_Rincian] WHERE tagihan_id = @t2)
    BEGIN
        INSERT INTO dbo.[Tagihan_Rincian] (rincian_id, tagihan_id, layanan_id, qty, harga_satuan, subtotal)
        VALUES (NEWID(), @t2, @layanan_kb, 1, 200000, 200000);
    END
END

IF @t3 IS NOT NULL AND @layanan_umum IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[Tagihan_Rincian] WHERE tagihan_id = @t3)
    BEGIN
        INSERT INTO dbo.[Tagihan_Rincian] (rincian_id, tagihan_id, layanan_id, qty, harga_satuan, subtotal)
        VALUES (NEWID(), @t3, @layanan_umum, 1, 175000, 175000);
    END
END

-- Pastikan ada sampel pembayaran untuk metode TRANSFER dan penjamin BPJS sehingga rekapitulasi lengkap
-- CK_Pembayaran_metode hanya mengizinkan TUNAI/TRANSFER/KARTU/QRIS, jadi sampel BPJS memakai KARTU.
IF @t1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Pembayaran] WHERE metode = 'TRANSFER')
BEGIN
    INSERT INTO dbo.[Pembayaran] (pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar)
    VALUES (NEWID(), @t1, @penjamin_mandiri, @staf_kasir, 75000, 'TRANSFER', 'CICILAN', SYSDATETIME());
END

IF @t2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Pembayaran] WHERE penjamin_id = @penjamin_bpjs)
BEGIN
    INSERT INTO dbo.[Pembayaran] (pembayaran_id, tagihan_id, penjamin_id, kasir_staf_id, jumlah, metode, jenis, waktu_bayar)
    VALUES (NEWID(), @t2, @penjamin_bpjs, @staf_kasir, 120000, 'KARTU', 'PELUNASAN', SYSDATETIME());
END
GO

GO
-- =====================================================================
-- VERIFIKASI AKHIR
-- =====================================================================
USE [MiniWorldRS];
GO
SET NOCOUNT ON;
GO
PRINT '>>> Verifikasi objek database...';
SELECT 'Tabel' AS objek, COUNT(*) AS jumlah FROM sys.tables
UNION ALL SELECT 'View', COUNT(*) FROM sys.views
UNION ALL SELECT 'Stored Procedure', COUNT(*) FROM sys.procedures
UNION ALL SELECT 'Trigger', COUNT(*) FROM sys.triggers WHERE is_ms_shipped = 0
UNION ALL SELECT 'Function', COUNT(*) FROM sys.objects WHERE type IN ('FN','IF','TF','FS','FT')
UNION ALL SELECT 'Sequence', COUNT(*) FROM sys.sequences;
GO
SELECT 'Akun_Pengguna' AS tabel, COUNT(*) AS jumlah_baris FROM dbo.Akun_Pengguna
UNION ALL SELECT 'Pasien', COUNT(*) FROM dbo.Pasien
UNION ALL SELECT 'Layanan_Medis', COUNT(*) FROM dbo.Layanan_Medis;
GO
PRINT '>>> SELESAI. Database MiniWorldRS siap dipakai.';
GO
