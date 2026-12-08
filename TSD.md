# TECHNICAL SPECIFICATION DOCUMENT (TSD)

## Sistem Digitalisasi Praktik Mandiri Bidan

**Versi 1.0**

*mangesthi luhur ambangun nagara*

**Disusun oleh:**
Tanpa Ampun - Kelompok 01 - Sains Data B

**Daftar anggota:**

* Muhammad Dzikri Reyfandy

* Muhamamd Ghazy Hikmatiar

* Muhammad Naufal Hafizh Fauzia Putra

* Rasya Pradipta Effendi

**Dosen Pengampu:**
Bambang Widoyono, S.T., M.T.I.

**Tanggal:**
02 November 2026

## Riwayat Revisi Dokumen

| Versi | Tanggal | Disusun Oleh | Status | Deskripsi Perubahan | 
| ----- | ----- | ----- | ----- | ----- | 
| 1.0 | 2/11/2026 | Tanpa Ampun - Kelompok 01 | Draft | Versi awal TSD, diturunkan dari FSD v1.0 | 

## Lembar Persetujuan

| Peran | Nama | Tanggung Jawab Dokumen | Tanggal | 
| ----- | ----- | ----- | ----- | 
| Project Leader & UI/UX | Muhammad Dzikri Reyfandy |  | 2/11/2026 | 
| Frontend Developer | Muhamamd Ghazy Hikmatiar |  | 2/11/2026 | 
| Frontend Developer | Muhammad Naufal Hafizh Fauzia Putra |  | 2/11/2026 | 
| Backend Developer | Rasya Pradipta Effendi |  | 2/11/2026 | 
| Pemilik Klinik | Ria Indrasti J. S.keb |  | 2/11/2026 | 
| Dosen | Bambang Widoyono S.T., M.I.T. |  | 2/11/2026 | 

## TSD Bagian 1 System Architecture Specification

### 1.1 Technology Stack

| Layer | Teknologi | Versi & Keterangan | 
| ----- | ----- | ----- | 
| Frontend | Vite + React JS | React 18.3.x, Vite 5.4.x, react-router-dom 6.x, axios 1.x, recharts 2.x (SPA, build ke berkas statis) | 
| Backend | Express JS | Node.js 22 LTS, Express 4.21.x; zod 3.x (validasi), jsonwebtoken 9.x, bcrypt 5.x, helmet 7.x, express-rate-limit 7.x | 
| Database | SQL Server | SQL Server 2025; driver mssql 11.x (query terparametrisasi, stored procedure) | 
| Web Server | IIS + reverse proxy | Windows Server 2022, IIS 10 + URL Rewrite/ARR; TLS 1.3 termination | 
| Proses Backend | PM2 | PM2 5.4.x sebagai Windows service | 
| Penjadwal | node-cron | node-cron 3.x (pengingat H-1 dan notifikasi inventaris mingguan), zona waktu Asia/Jakarta | 
| Berkas Laporan | pdfkit, exceljs | pdfkit 0.15.x (PDF RME/laporan), exceljs 4.4.x (Excel) | 
| Notifikasi | Layanan pesan pihak ketiga | REST API HTTPS (provider WhatsApp gateway dipilih tim; kredensial di `.env`) | 
| Autentikasi | JWT | HS256, masa berlaku 30 menit (sliding lewat `/auth/refresh`), Bearer token | 

### 1.2 Deployment Architecture

*(Deployment Diagram - Sistem Digitalisasi Praktik Mandiri Bidan: Cloud Server - Windows Server min. RAM 4 GB, storage 20 GB; Browser Pengguna berkomunikasi melalui HTTPS 443 TLS 1.3 ke IIS yang melayani static files build Vite React SPA dan reverse proxy HTTP 3000 ke Node.js + Express JS port 3000; Node.js berkomunikasi melalui TCP 1433 TDS ke Microsoft SQL Server 2025 port 1433 serta HTTPS 443 REST API ke Gateway Pesan Pihak Ketiga. Sumber: SRS 2.1.4-2.1.7 dan NFR-008)*

| Komponen | Teknologi | Port | Catatan | 
| ----- | ----- | ----- | ----- | 
| Reverse proxy / static host | IIS 10 (TLS 1.3, HSTS) | 443 | Melayani build React dan meneruskan `/api` ke Express | 
| Backend API | Express 4.21 / Node.js 22 | 3000 (internal) | REST API JSON, pola Controller $\rightarrow$ Service $\rightarrow$ Repository | 
| Database | SQL Server 2025 | 1433 (hanya jaringan privat) | Recovery model FULL; trigger audit aktif | 
| Penjadwal | node-cron (dalam proses backend) |  | H-1 08:00 WIB; Senin 07:00 WIB | 
| Gateway pesan | Pihak ketiga | 443 (outbound) | Dipanggil asinkron; kegagalan tidak memblokir transaksi | 
| Server | Windows Server 2022 |  | Minimal 4 GB RAM, penyimpanan $\ge 20\text{ GB}$ (SRS 2.1.6) | 

### 1.3 Architectural Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| AC-01 | Frontend tidak boleh mengakses database secara langsung; seluruh akses melalui REST API | SRS 2.1.5 | 
| AC-02 | Logika bisnis berada di Service layer, bukan di Controller atau Repository | Clean architecture | 
| AC-03 | Seluruh respons API memakai envelope JSON `{ status, data, message, errors }` | Konsistensi | 
| AC-04 | Seluruh endpoint selain `/public/*` dan `/auth/login`, `/auth/reset/*` wajib JWT Bearer | FR-045, NFR-008 | 
| AC-05 | Kata sandi memakai bcrypt cost $\ge 12$; plaintext tidak pernah disimpan | NFR-006 | 
| AC-06 | Seluruh komunikasi memakai HTTPS dengan TLS 1.3 | NFR-008 | 
| AC-07 | Operasi multi-tabel (reservasi, kunjungan, pembayaran, restock, harga) dijalankan dalam stored procedure atomik | FSD Bagian 2 | 
| AC-08 | Modul diorganisasi per fitur (`auth`, `pendaftaran`, `rme`, `keuangan`, `inventaris`, `harga`, `laporan`, `publik`, `notifikasi`, `audit`) | SRS 3.5 butir 4 | 
| AC-09 | Struktur kode: `/src/routes`, `/src/controllers`, `/src/services`, `/src/repositories`, `/src/middleware`, `/src/jobs` | Code structure | 

## TSD Bagian 2 Technology Stack & Environment Specification

### 2.1 Environment Comparison (Dev / Staging / Production)

| Spesifikasi | Development | Staging | Production | 
| ----- | ----- | ----- | ----- | 
| Hardware | Laptop anggota tim | Disamakan dengan Development | Server cloud 2 vCPU / 4 GB RAM / 50 GB SSD | 
| OS | Windows 10/11 | Disamakan | Windows Server 2022 | 
| Web Server | Vite dev server (5173) | Disamakan | IIS 10 + ARR | 
| Backend | Node.js 22 LTS (`npm run dev`) | Disamakan | Node.js 22 LTS + PM2 | 
| Database | SQL Server 2025 (lokal/Docker) | Disamakan | SQL Server 2025 | 
| Notifikasi | Mode simulasi (log ke konsol) | Disamakan | Gateway pesan sungguhan | 
| URL | `localhost:5173` / `localhost:3000` | Disamakan | `[domain praktik].id` | 
| SSL | Tidak ada | Disamakan | Sertifikat TLS 1.3 (Let's Encrypt) | 
| Tujuan | Coding & debug | UAT disamakan dengan Development | Sistem langsung / presentasi | 

### 2.2 Supporting Tools

| Kategori | Tool | Kegunaan dalam Proyek | 
| ----- | ----- | ----- | 
| API Testing | Postman | Uji endpoint dan koleksi test | 
| DB Management | SQL Server Management Studio / Azure Data Studio | Kelola SQL Server, jalankan skrip schema | 
| Diagramming | draw.io, dbdiagram.io | Deployment diagram, ERD (dari `schema.dbml`) | 
| API Docs | Swagger Editor (OpenAPI 3.0) | Dokumentasi endpoint TSD Bagian 3 | 
| Version Control | Git + GitHub | Kolaborasi dan riwayat kode | 
| CI | GitHub Actions | Menjalankan lint dan test saat push | 
| Process Manager | PM2 | Menjalankan backend sebagai service | 
| Backup | SQL Server Agent | Full backup harian dan log backup 30 menit | 

### 2.3 Environment Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| EC-01 | Server produksi minimal 4 GB RAM dan 20 GB penyimpanan; memori maksimum SQL Server dibatasi 70-80% dari total RAM | SRS 2.1.6 | 
| EC-02 | Backup: full backup $1\times$ sehari dan transaction log backup tiap 30 menit (recovery model FULL); memori tambahan 5-10% saat kompresi backup | SRS 2.1.7, NFR-005 | 
| EC-03 | Rahasia (`JWT_SECRET`, kredensial DB, token gateway pesan) hanya di berkas `.env` / variabel lingkungan dan tidak masuk repositori | Security | 
| EC-04 | Seluruh proses menggunakan zona waktu Asia/Jakarta (WIB); format tanggal DD/MM/YYYY dan mata uang Rupiah pada tampilan | SRS 3.5 butir 3 | 
| EC-05 | Browser klien: Chrome, Firefox, Edge, atau Safari dua versi terakhir; dashboard internal minimal resolusi $1366 \times 768$ | SRS 2.1.4, NFR-012 | 
| EC-06 | Perangkat klinik minimal RAM 4 GB; penggunaan memori aplikasi per sesi $\le 1\text{ GB}$ | SRS 2.1.6 | 

## TSD Bagian 3 API Architecture & Endpoint Hierarchy

### 3.1 RESTful Standards

* Base URL: `/api/v1/` (semua endpoint memakai prefix ini)

* Endpoint pembacaan data tidak memakai GET: seluruh pembacaan memakai POST dengan parameter pada body JSON (sufiks `/list` untuk koleksi dan `/detail` untuk satu data); PATCH untuk ubah sebagian, PUT untuk ganti harga, DELETE untuk soft delete

* Resource berbentuk plural noun: `/pasien`, `/reservasi`, `/inventaris`

* Envelope respons: `{ status, data, message, errors }`; daftar menyertakan meta `{ current_page, per_page, total, last_page }`

* Seluruh protected route memerlukan header `Authorization: Bearer <token>`

* Format tanggal pada payload: ISO-8601 (`YYYY-MM-DD` / `YYYY-MM-DDTHH:mm:ss`)

### 3.2 Endpoint Index

| No | Method | Auth | URL | Fungsi / Referensi FSD | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | POST | Public | `/api/v1/auth/login` | FSD-2.1 | 
| 2 | POST | JWT (Bidan/Admin) | `/api/v1/auth/logout` | FSD-2.2 | 
| 3 | POST | JWT (Bidan/Admin) | `/api/v1/auth/refresh` | FSD-2.2 | 
| 4 | POST | Public | `/api/v1/auth/reset/request` | FSD-2.3 | 
| 5 | POST | Public | `/api/v1/auth/reset/verify` | FSD-2.3 | 
| 6 | POST | Public | `/api/v1/public/konten/list` | FSD-2.4 | 
| 7 | POST | Public | `/api/v1/public/layanan/list` | FSD-2.4, FSD-2.5 | 
| 8 | POST | Public | `/api/v1/public/sesi/list` | FSD-2.5 | 
| 9 | POST | Public | `/api/v1/public/pasien/cek` | FSD-2.5 | 
| 10 | POST | Public | `/api/v1/public/reservasi` | FSD-2.5 | 
| 11 | POST | JWT Admin, Bidan | `/api/v1/pasien/identitas/list` | FSD-2.6 | 
| 12 | POST | JWT Admin | `/api/v1/pasien/walk-in` | FSD-2.6 | 
| 13 | POST | JWT Admin, Bidan | `/api/v1/reservasi/list` | FSD-2.7 | 
| 14 | PATCH | JWT Admin | `/api/v1/reservasi/{id}/jadwal` | FSD-2.7 | 
| 15 | PATCH | JWT Admin | `/api/v1/reservasi/{id}/batal` | FSD-2.7 | 
| 16 | POST | JWT Admin | `/api/v1/sesi/list` | FSD-2.7 | 
| 17 | POST | JWT Admin | `/api/v1/sesi` | FSD-2.7 | 
| 18 | PATCH | JWT Admin | `/api/v1/sesi/{id}` | FSD-2.7 | 
| 19 | PATCH | JWT Bidan | `/api/v1/reservasi/{id}/status` | FSD-2.9 | 
| 20 | POST | JWT Bidan | `/api/v1/pasien/list` | FSD-2.8 | 
| 21 | POST | JWT Bidan | `/api/v1/pasien/{id}/rme/detail` | FSD-2.8, FSD-2.10 | 
| 22 | POST | JWT Bidan | `/api/v1/pasien/{id}/alergi` | FSD-2.10 | 
| 23 | PATCH | JWT Bidan | `/api/v1/alergi/{id}` | FSD-2.10 | 
| 24 | POST | JWT Bidan | `/api/v1/pasien/{id}/red-flag/konfirmasi` | FSD-2.10 | 
| 25 | POST | JWT Bidan | `/api/v1/pasien/{id}/kunjungan` | FSD-2.9, FSD-2.10 | 
| 26 | PATCH | JWT Bidan | `/api/v1/kunjungan/{id}/catatan` | FSD-2.9 | 
| 27 | POST | JWT Bidan | `/api/v1/pasien/{id}/rme/export` | FSD-2.11 | 
| 28 | POST | JWT Admin | `/api/v1/kunjungan/{id}/tagihan/detail` | FSD-2.12 | 
| 29 | POST | JWT Admin | `/api/v1/tagihan/{id}/pembayaran` | FSD-2.12 | 
| 30 | POST | JWT Admin | `/api/v1/tagihan/list` | FSD-2.12 | 
| 31 | POST | JWT Admin, Bidan | `/api/v1/keuangan/rekap/list` | FSD-2.13 | 
| 32 | POST | JWT Admin, Bidan | `/api/v1/inventaris/list` | FSD-2.14 | 
| 33 | POST | JWT Admin | `/api/v1/inventaris` | FSD-2.14 | 
| 34 | PATCH | JWT Admin | `/api/v1/inventaris/{id}` | FSD-2.14 | 
| 35 | POST | JWT Admin | `/api/v1/inventaris/{id}/restock` | FSD-2.14 | 
| 36 | POST | JWT Admin, Bidan | `/api/v1/inventaris/{id}/riwayat/list` | FSD-2.14 | 
| 37 | POST | JWT Admin, Bidan | `/api/v1/harga/list` | FSD-2.15 | 
| 38 | PUT | JWT Admin | `/api/v1/harga/{ref_tipe}/{ref_id}` | FSD-2.15 | 
| 39 | POST | JWT Admin, Bidan | `/api/v1/harga/{ref_tipe}/{ref_id}/riwayat/list` | FSD-2.15 | 
| 40 | POST | JWT Bidan | `/api/v1/laporan/ringkasan/list` | FSD-2.16 | 
| 41 | POST | JWT Bidan | `/api/v1/laporan/tren-layanan/list` | FSD-2.16 | 
| 42 | POST | JWT Bidan | `/api/v1/laporan/jam-tersibuk/list` | FSD-2.16 | 
| 43 | POST | JWT Bidan | `/api/v1/laporan/perbandingan/list` | FSD-2.16 | 
| 44 | POST | JWT Bidan | `/api/v1/laporan/export` | FSD-2.16 | 
| 45 | POST | JWT Admin | `/api/v1/konten/list` | FSD-2.17 | 
| 46 | POST | JWT Admin | `/api/v1/konten` | FSD-2.17 | 
| 47 | PATCH | JWT Admin | `/api/v1/konten/{id}` | FSD-2.17 | 
| 48 | DELETE | JWT Admin | `/api/v1/konten/{id}` | FSD-2.17 | 
| 49 | POST | JWT Admin | `/api/v1/notifikasi/log/list` | FSD-2.18 | 
| 50 | POST | JWT Admin | `/api/v1/notifikasi/{id}/kirim-ulang` | FSD-2.18 | 
| 51 | POST | JWT Bidan | `/api/v1/audit-logs/list` | FSD-2.19 | 

### 3.3 Endpoint Specification Card

#### a. `POST /api/v1/auth/login`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/auth/login` | 
| Authentication | Public | 
| Request | `{ username: string(required, max 50), password: string(required, min 8) }` | 
| Response Sukses | `200 { status:"success", data: { token, expires_in:1800, user: { id, nama, role }}}` | 
| Response Error | 401 ERR-AUTH-02; 403 ERR-LOCK-01; 422 ERR-VAL-01; 503 ERR-SYS-01 | 
| DB Tables (CRUD) | `users` (R,U) \| `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_users` | 
| Referensi FSD | FSD-2.1 | 
| Referensi Error | ERR-AUTH-02, ERR-LOCK-01, ERR-VAL-01, ERR-SYS-01 | 

#### b. `POST /api/v1/auth/logout`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/auth/logout` | 
| Authentication | JWT (Bidan/Admin) | 
| Request | (header `Authorization: Bearer <token>`) | 
| Response Sukses | `200 { status:"success", message: "Logout berhasil" }` | 
| Response Error | 401 ERR-AUTH-01; 401 ERR-AUTH-04 | 
| DB Tables (CRUD) | `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.2 | 
| Referensi Error | ERR-AUTH-01, ERR-AUTH-04 | 

#### c. `POST /api/v1/auth/refresh`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/auth/refresh` | 
| Authentication | JWT (Bidan/Admin) | 
| Request | (header `Authorization: Bearer <token>`) | 
| Response Sukses | `200 { status:"success", data: { token, expires_in:1800} }` | 
| Response Error | 401 ERR-AUTH-04; 401 ERR-AUTH-01 | 
| DB Tables (CRUD) | `users` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.2 | 
| Referensi Error | ERR-AUTH-04, ERR-AUTH-01 | 

#### d. `POST /api/v1/auth/reset/request`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/auth/reset/request` | 
| Authentication | Public | 
| Request | `{ username: string(required), no_telepon: string(required) }` | 
| Response Sukses | `202 { status:"success", message: "Jika data sesuai, kode telah dikirim" }` | 
| Response Error | 422 ERR-VAL-02; 429 ERR-AUTH-05; 502 ERR-NTF-01 | 
| DB Tables (CRUD) | `users` (R) \| `otp_reset` (C) \| `log_notifikasi` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.3 | 
| Referensi Error | ERR-VAL-02, ERR-AUTH-05, ERR-NTF-01 | 

#### e. `POST /api/v1/auth/reset/verify`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/auth/reset/verify` | 
| Authentication | Public | 
| Request | `{ username, kode_otp: string(6 digit), password_baru: string(min 8, >= 1 huruf besar, >= 1 angka) }` | 
| Response Sukses | `200 { status:"success", message:"Kata sandi diperbarui" }` | 
| Response Error | 422 ERR-AUTH-05; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `users` (R,U) \| `otp_reset` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_users` | 
| Referensi FSD | FSD-2.3 | 
| Referensi Error | ERR-AUTH-05, ERR-VAL-01 | 

#### f. `POST /api/v1/public/konten/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/public/konten/list` | 
| Authentication | Public | 
| Request | Body: `tipe` (opsional) | 
| Response Sukses | `200 { status:"success", data:[{ tipe, judul, isi, media_url, urutan }] }` | 
| Response Error | 429 ERR-SYS-03; 503 ERR-SYS-01 | 
| DB Tables (CRUD) | `konten_publik` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.4 | 
| Referensi Error | ERR-SYS-03, ERR-SYS-01 | 

#### g. `POST /api/v1/public/layanan/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/public/layanan/list` | 
| Authentication | Public | 
| Request | — | 
| Response Sukses | `200 { status:"success", data: [{ layanan_id, nama, kategori, deskripsi }]}` | 
| Response Error | 429 ERR-SYS-03; 503 ERR-SYS-01 | 
| DB Tables (CRUD) | `layanan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.4, FSD-2.5 | 
| Referensi Error | ERR-SYS-03, ERR-SYS-01 | 

#### h. `POST /api/v1/public/sesi/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/public/sesi/list` | 
| Authentication | Public | 
| Request | Body: `tanggal`(date, required), `layanan_id`(guid) | 
| Response Sukses | `200 { status:"success", data: [{ sesi_id, jam_mulai, jam_selesai, sisa_kuota }] }` | 
| Response Error | 422 ERR-VAL-01; 429 ERR-SYS-03 | 
| DB Tables (CRUD) | `sesi_praktik` (R) \| `reservasi` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.5 | 
| Referensi Error | ERR-VAL-01, ERR-SYS-03 | 

#### i. `POST /api/v1/public/pasien/cek`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/public/pasien/cek` | 
| Authentication | Public | 
| Request | Body: `nik`(16 digit) ATAU `no_telepon` | 
| Response Sukses | `200 { status:"success", data: { status:"BARU|LAMA", nama_tersamar }}` | 
| Response Error | 422 ERR-VAL-02; 422 ERR-VAL-03; 429 ERR-SYS-03 | 
| DB Tables (CRUD) | `pasien` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.5 | 
| Referensi Error | ERR-VAL-02, ERR-VAL-03, ERR-SYS-03 | 

#### j. `POST /api/v1/public/reservasi`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/public/reservasi` | 
| Authentication | Public | 
| Request | `{ nik, no_telepon, nama, tgl_lahir, alamat, layanan_id, sesi_id }` | 
| Response Sukses | `201 { status:"success", data: { reservasi_id, nomor_antrean, estimasi_jam }}` | 
| Response Error | 409 ERR-RSV-01; 409 ERR-RSV-02; 409 ERR-RSV-04; 422 ERR-VAL-01/02/03; 503 ERR-SYS-01 | 
| DB Tables (CRUD) | `pasien` (C,R) \| `reservasi` (C,R) \| `sesi_praktik` (R) \| `layanan` (R) \| `log_notifikasi` (C) | 
| SP/Function / View / Trigger | SP: `sp_buat_reservasi`<br>Function: `fn_hitung_estimasi_jam`<br>View: —<br>Trigger: `trg_audit_pasien`, `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.5 | 
| Referensi Error | ERR-RSV-01, ERR-RSV-02, ERR-RSV-04, ERR-VAL-01, ERR-SYS-01 | 

#### k. `POST /api/v1/pasien/identitas/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/identitas/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `q`(string, min 3) hanya data identitas, tanpa data medis | 
| Response Sukses | `200 { status:"success", data: [{ pasien_id, nik, nama, no_telepon }] }` | 
| Response Error | 422 ERR-VAL-01; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `pasien` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.6 | 
| Referensi Error | ERR-VAL-01, ERR-AUTH-03 | 

#### l. `POST /api/v1/pasien/walk-in`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/walk-in` | 
| Authentication | JWT Admin | 
| Request | `{ nama, nik, tgl_lahir?, alamat?, no_telepon, layanan_id, override_kuota?: bool, alasan?: string }` | 
| Response Sukses | `201 { status:"success", data: { pasien_id, nomor_antrean, estimasi_jam }}` | 
| Response Error | 409 ERR-RSV-02; 409 ERR-RSV-01; 422 ERR-VAL-01/02/03 | 
| DB Tables (CRUD) | `pasien` (C,R) \| `reservasi` (C) \| `sesi_praktik` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: `sp_buat_reservasi`<br>Function: `fn_hitung_estimasi_jam`<br>View: —<br>Trigger: `trg_audit_pasien`, `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.6 | 
| Referensi Error | ERR-RSV-02, ERR-RSV-01, ERR-VAL-01 | 

#### m. `POST /api/v1/reservasi/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/reservasi/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `tanggal`(date), `status`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` (`v_antrean_harian`) | 
| Response Error | 403 ERR-AUTH-03; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `reservasi` (R) \| `pasien` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_antrean_harian`<br>Trigger: — | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-AUTH-03, ERR-VAL-01 | 

#### n. `PATCH /api/v1/reservasi/{id}/jadwal`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/reservasi/{id}/jadwal` | 
| Authentication | JWT Admin | 
| Request | `{ sesi_id_baru: guid }` | 
| Response Sukses | `200 { status:"success", data: { nomor_antrean, estimasi_jam } }` | 
| Response Error | 409 ERR-RSV-01; 409 ERR-RSV-03 | 
| DB Tables (CRUD) | `reservasi` (R,U) \| `sesi_praktik` (R) \| `log_notifikasi` (C) | 
| SP/Function / View / Trigger | SP: `sp_reschedule_reservasi`<br>Function: `fn_hitung_estimasi_jam`<br>View: —<br>Trigger: `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-RSV-01, ERR-RSV-03 | 

#### o. `PATCH /api/v1/reservasi/{id}/batal`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/reservasi/{id}/batal` | 
| Authentication | JWT Admin | 
| Request | `{ alasan: string(required, max 255) }` | 
| Response Sukses | `200 { status:"success", message: "Reservasi dibatalkan" }` | 
| Response Error | 409 ERR-RSV-03; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `reservasi` (R,U) \| `log_notifikasi` (C) | 
| SP/Function / View / Trigger | SP: `sp_reschedule_reservasi`<br>Function: `fn_hitung_estimasi_jam`<br>View: —<br>Trigger: `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-RSV-03, ERR-VAL-01 | 

#### p. `POST /api/v1/sesi/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/sesi/list` | 
| Authentication | JWT Admin | 
| Request | Body: `dari`, `sampai` | 
| Response Sukses | `200 data[]` sesi beserta kuota dan jumlah reservasi aktif | 
| Response Error | 403 ERR-AUTH-03; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `sesi_praktik` (R) \| `reservasi` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-AUTH-03, ERR-VAL-01 | 

#### q. `POST /api/v1/sesi`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/sesi` | 
| Authentication | JWT Admin | 
| Request | `{ tanggal, jam_mulai, jam_selesai, kuota_maks(>0), durasi_per_pasien(>0) }` | 
| Response Sukses | `201 { status:"success", data: { sesi_id } }` | 
| Response Error | 422 ERR-VAL-01; 409 ERR-RSV-05 | 
| DB Tables (CRUD) | `sesi_praktik` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_sesi_praktik` | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-VAL-01, ERR-RSV-05 | 

#### r. `PATCH /api/v1/sesi/{id}`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/sesi/{id}` | 
| Authentication | JWT Admin | 
| Request | `{ kuota_maks?, jam_mulai?, jam_selesai?, is_active? }` | 
| Response Sukses | `200 { status:"success", data: { sesi_id } }` | 
| Response Error | 422 ERR-RSV-05; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `sesi_praktik` (R,U) \| `reservasi` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_sesi_praktik` | 
| Referensi FSD | FSD-2.7 | 
| Referensi Error | ERR-RSV-05, ERR-VAL-01 | 

#### s. `PATCH /api/v1/reservasi/{id}/status`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/reservasi/{id}/status` | 
| Authentication | JWT Bidan | 
| Request | `{ status: "DIPANGGIL" }` | 
| Response Sukses | `200 { status:"success", data: { status } }` | 
| Response Error | 409 ERR-RSV-03; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `reservasi` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.9 | 
| Referensi Error | ERR-RSV-03, ERR-AUTH-03 | 

#### t. `POST /api/v1/pasien/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/list` | 
| Authentication | JWT Bidan | 
| Request | Body: `q`(min 3), `tgl_lahir`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` | 
| Response Error | 422 ERR-VAL-01; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `pasien` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.8 | 
| Referensi Error | ERR-VAL-01, ERR-AUTH-03 | 

#### u. `POST /api/v1/pasien/{id}/rme/detail`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/{id}/rme/detail` | 
| Authentication | JWT Bidan | 
| Request | — | 
| Response Sukses | `200 { status:"success", data: { profil, red_flag:[...], riwayat:[...]}}` | 
| Response Error | 404 ERR-RME-04; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `pasien` (R) \| `kunjungan` (R) \| `alergi_kondisi` (R) \| `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.8, FSD-2.10 | 
| Referensi Error | ERR-RME-04, ERR-AUTH-03 | 

#### v. `POST /api/v1/pasien/{id}/alergi`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/{id}/alergi` | 
| Authentication | JWT Bidan | 
| Request | `{ kategori: enum, nama: string(required, max 100), item_id?: guid, keterangan?: string }` | 
| Response Sukses | `201 { status:"success", data: { alergi_id } }` | 
| Response Error | 422 ERR-VAL-01; 404 ERR-RME-04 | 
| DB Tables (CRUD) | `alergi_kondisi` (C) \| `pasien` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_alergi_kondisi` | 
| Referensi FSD | FSD-2.10 | 
| Referensi Error | ERR-VAL-01, ERR-RME-04 | 

#### w. `PATCH /api/v1/alergi/{id}`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/alergi/{id}` | 
| Authentication | JWT Bidan | 
| Request | `{ nama?, keterangan?, is_active? }` | 
| Response Sukses | `200 { status:"success", data: { alergi_id } }` | 
| Response Error | 422 ERR-VAL-01; 404 ERR-RME-04 | 
| DB Tables (CRUD) | `alergi_kondisi` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_alergi_kondisi` | 
| Referensi FSD | FSD-2.10 | 
| Referensi Error | ERR-VAL-01, ERR-RME-04 | 

#### x. `POST /api/v1/pasien/{id}/red-flag/konfirmasi`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/{id}/red-flag/konfirmasi` | 
| Authentication | JWT Bidan | 
| Request | — | 
| Response Sukses | `200 { status:"success", message: "Konfirmasi tercatat" }` | 
| Response Error | 404 ERR-RME-04; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `alergi_kondisi` (R) \| `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.10 | 
| Referensi Error | ERR-RME-04, ERR-AUTH-03 | 

#### y. `POST /api/v1/pasien/{id}/kunjungan`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/{id}/kunjungan` | 
| Authentication | JWT Bidan | 
| Request | `{ reservasi_id?, layanan_id, keluhan, pemeriksaan_fisik?, diagnosis, tindakan?, resep:[{ item_id, jumlah, aturan_pakai }], koreksi_dari_id?, override_alergi?: { alasan } }` | 
| Response Sukses | `201 { status:"success", data: { kunjungan_id, tagihan_id, total_tagihan }}` | 
| Response Error | 409 ERR-RME-01; 409 ERR-RME-02; 422 ERR-INV-01; 422 ERR-VAL-01; 403 ERR-RME-03; 503 ERR-SYS-01 | 
| DB Tables (CRUD) | `kunjungan` (C) \| `resep_item` (C) \| `item_inventaris` (R,U) \| `riwayat_stok` (C) \| `tagihan` (C) \| `tagihan_rincian` (C) \| `reservasi` (U) \| `alergi_kondisi` (R) \| `riwayat_harga` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: `sp_simpan_kunjungan`<br>Function: `fn_cek_alergi`, `fn_harga_berlaku`<br>View: —<br>Trigger: `trg_audit_kunjungan`, `trg_audit_resep_item`, `trg_audit_item_inventaris`, `trg_audit_riwayat_stok`, `trg_audit_tagihan`, `trg_audit_tagihan_rincian`, `trg_audit_reservasi` | 
| Referensi FSD | FSD-2.9, FSD-2.10 | 
| Referensi Error | ERR-RME-01, ERR-RME-02, ERR-INV-01, ERR-VAL-01, ERR-RME-03, ERR-SYS-01 | 

#### z. `PATCH /api/v1/kunjungan/{id}/catatan`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/kunjungan/{id}/catatan` | 
| Authentication | JWT Bidan | 
| Request | `{ catatan_bebas: string(required) }` hanya kolom `catatan_bebas` yang dapat diubah | 
| Response Sukses | `200 { status:"success", data: { kunjungan_id } }` | 
| Response Error | 403 ERR-RME-03; 404 ERR-RME-04; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `kunjungan` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_kunjungan` | 
| Referensi FSD | FSD-2.9 | 
| Referensi Error | ERR-RME-03, ERR-RME-04, ERR-VAL-01 | 

#### aa. `POST /api/v1/pasien/{id}/rme/export`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/pasien/{id}/rme/export` | 
| Authentication | JWT Bidan | 
| Request | Body: `dari`(date), `sampai`(date) | 
| Response Sukses | `200 application/pdf (attachment)` | 
| Response Error | 404 ERR-RME-04; 500 ERR-SYS-02; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `pasien` (R) \| `kunjungan` (R) \| `alergi_kondisi` (R) \| `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.11 | 
| Referensi Error | ERR-RME-04, ERR-SYS-02, ERR-AUTH-03 | 

#### bb. `POST /api/v1/kunjungan/{id}/tagihan/detail`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/kunjungan/{id}/tagihan/detail` | 
| Authentication | JWT Admin | 
| Request | — | 
| Response Sukses | `200 { status:"success", data: { tagihan_id, rincian: [...], total, dibayar, sisa, status } }` | 
| Response Error | 404 ERR-FIN-02; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `tagihan` (R) \| `tagihan_rincian` (R) \| `pembayaran` (R) \| `kunjungan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.12 | 
| Referensi Error | ERR-FIN-02, ERR-AUTH-03 | 

#### cc. `POST /api/v1/tagihan/{id}/pembayaran`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/tagihan/{id}/pembayaran` | 
| Authentication | JWT Admin | 
| Request | `{ jumlah: decimal(required, >0), jalur: enum MANDIRI|BPJS|ASURANSI }` | 
| Response Sukses | `200 { status:"success", data: { status, sisa } }` | 
| Response Error | 422 ERR-FIN-01; 404 ERR-FIN-02; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `tagihan` (R,U) \| `pembayaran` (C) | 
| SP/Function / View / Trigger | SP: `sp_catat_pembayaran`<br>Function: —<br>View: —<br>Trigger: `trg_audit_tagihan`, `trg_audit_pembayaran` | 
| Referensi FSD | FSD-2.12 | 
| Referensi Error | ERR-FIN-01, ERR-FIN-02, ERR-VAL-01 | 

#### dd. `POST /api/v1/tagihan/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/tagihan/list` | 
| Authentication | JWT Admin | 
| Request | Body: `status=BELUM_LUNAS`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` (`v_tagihan_belum_lunas`) | 
| Response Error | 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `tagihan` (R) \| `kunjungan` (R) \| `pasien` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_tagihan_belum_lunas`<br>Trigger: — | 
| Referensi FSD | FSD-2.12 | 
| Referensi Error | ERR-AUTH-03 | 

#### ee. `POST /api/v1/keuangan/rekap/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/keuangan/rekap/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `jenis`(HARIAN\|BULANAN), `dari`(date), `sampai`(date) | 
| Response Sukses | `200 { status:"success", data: { total, per_jalur:[...], per_hari:[...] }}` | 
| Response Error | 422 ERR-VAL-01; 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `pembayaran` (R) \| `tagihan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_rekap_pendapatan`<br>Trigger: — | 
| Referensi FSD | FSD-2.13 | 
| Referensi Error | ERR-VAL-01, ERR-AUTH-03 | 

#### ff. `POST /api/v1/inventaris/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/inventaris/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `status`, `kategori`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` (status via `fn_status_stok`) | 
| Response Error | 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `item_inventaris` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: `fn_status_stok`<br>View: `v_inventaris_status`<br>Trigger: — | 
| Referensi FSD | FSD-2.14 | 
| Referensi Error | ERR-AUTH-03 | 

#### gg. `POST /api/v1/inventaris`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/inventaris` | 
| Authentication | JWT Admin | 
| Request | `{ nama, kategori, satuan, stok, stok_minimum, tgl_kedaluwarsa?, harga_jual? }` | 
| Response Sukses | `201 { status:"success", data: { item_id } }` | 
| Response Error | 409 ERR-INV-03; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `item_inventaris` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_item_inventaris` | 
| Referensi FSD | FSD-2.14 | 
| Referensi Error | ERR-INV-03, ERR-VAL-01 | 

#### hh. `PATCH /api/v1/inventaris/{id}`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/inventaris/{id}` | 
| Authentication | JWT Admin | 
| Request | `{ stok_minimum?, tgl_kedaluwarsa?, is_active?, nama? }` | 
| Response Sukses | `200 { status:"success", data: { item_id } }` | 
| Response Error | 404 ERR-INV-02; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `item_inventaris` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_item_inventaris` | 
| Referensi FSD | FSD-2.14 | 
| Referensi Error | ERR-INV-02, ERR-VAL-01 | 

#### ii. `POST /api/v1/inventaris/{id}/restock`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/inventaris/{id}/restock` | 
| Authentication | JWT Admin | 
| Request | `{ jumlah: decimal(>0), tanggal, harga_beli?: decimal, tgl_kedaluwarsa?: date }` | 
| Response Sukses | `200 { status:"success", data: { stok_baru } }` | 
| Response Error | 404 ERR-INV-02; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `item_inventaris` (R,U) \| `riwayat_stok` (C) | 
| SP/Function / View / Trigger | SP: `sp_restock_item`<br>Function: —<br>View: —<br>Trigger: `trg_audit_item_inventaris`, `trg_audit_riwayat_stok` | 
| Referensi FSD | FSD-2.14 | 
| Referensi Error | ERR-INV-02, ERR-VAL-01 | 

#### jj. `POST /api/v1/inventaris/{id}/riwayat/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/inventaris/{id}/riwayat/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` | 
| Response Error | 404 ERR-INV-02 | 
| DB Tables (CRUD) | `riwayat_stok` (R) \| `item_inventaris` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.14 | 
| Referensi Error | ERR-INV-02 | 

#### kk. `POST /api/v1/harga/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/harga/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `ref_tipe`, `q`, `page`, `per_page` | 
| Response Sukses | `200 data[]` harga berlaku per item/layanan + meta | 
| Response Error | 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `riwayat_harga` (R) \| `item_inventaris` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: `fn_harga_berlaku`<br>View: `v_harga_berlaku`<br>Trigger: — | 
| Referensi FSD | FSD-2.15 | 
| Referensi Error | ERR-AUTH-03 | 

#### ll. `PUT /api/v1/harga/{ref_tipe}/{ref_id}`

| Field | Detail | 
| ----- | ----- | 
| Method | PUT | 
| URL | `/api/v1/harga/{ref_tipe}/{ref_id}` | 
| Authentication | JWT Admin | 
| Request | `{ harga: decimal(>0), berlaku_dari: date, alasan: string(required, max 255) }` | 
| Response Sukses | `200 { status:"success", data: { harga_id } }` | 
| Response Error | 422 ERR-PRC-01; 422 ERR-VAL-01; 404 ERR-INV-02 | 
| DB Tables (CRUD) | `riwayat_harga` (C,R,U) \| `item_inventaris` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: `sp_ubah_harga`<br>Function: —<br>View: —<br>Trigger: `trg_audit_riwayat_harga` | 
| Referensi FSD | FSD-2.15 | 
| Referensi Error | ERR-PRC-01, ERR-VAL-01, ERR-INV-02 | 

#### mm. `POST /api/v1/harga/{ref_tipe}/{ref_id}/riwayat/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/harga/{ref_tipe}/{ref_id}/riwayat/list` | 
| Authentication | JWT Admin, Bidan | 
| Request | Body: `page`, `per_page` | 
| Response Sukses | `200 data[]` harga lama/baru, tanggal, alasan, pengubah + meta | 
| Response Error | 404 ERR-INV-02 | 
| DB Tables (CRUD) | `riwayat_harga` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.15 | 
| Referensi Error | ERR-INV-02 | 

#### nn. `POST /api/v1/laporan/ringkasan/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/laporan/ringkasan/list` | 
| Authentication | JWT Bidan | 
| Request | Body: `dari`, `sampai` | 
| Response Sukses | `200 { status:"success", data: { kunjungan, pendapatan } }` | 
| Response Error | 422 ERR-VAL-01; 404 ERR-RPT-01 | 
| DB Tables (CRUD) | `kunjungan` (R) \| `pembayaran` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_rekap_kunjungan_harian`<br>Trigger: — | 
| Referensi FSD | FSD-2.16 | 
| Referensi Error | ERR-VAL-01, ERR-RPT-01 | 

#### oo. `POST /api/v1/laporan/tren-layanan/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/laporan/tren-layanan/list` | 
| Authentication | JWT Bidan | 
| Request | Body: `dari`, `sampai` | 
| Response Sukses | `200 { status:"success", data: [{ layanan, diagnosis, jumlah }] }` | 
| Response Error | 422 ERR-VAL-01; 404 ERR-RPT-01 | 
| DB Tables (CRUD) | `kunjungan` (R) \| `layanan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_tren_layanan`<br>Trigger: — | 
| Referensi FSD | FSD-2.16 | 
| Referensi Error | ERR-VAL-01, ERR-RPT-01 | 

#### pp. `POST /api/v1/laporan/jam-tersibuk/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/laporan/jam-tersibuk/list` | 
| Authentication | JWT Bidan | 
| Request | (30 hari terakhir) | 
| Response Sukses | `200 { status:"success", data: [{ jam, jumlah }] }` | 
| Response Error | 404 ERR-RPT-01 | 
| DB Tables (CRUD) | `reservasi` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_jam_tersibuk`<br>Trigger: — | 
| Referensi FSD | FSD-2.16 | 
| Referensi Error | ERR-RPT-01 | 

#### qq. `POST /api/v1/laporan/perbandingan/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/laporan/perbandingan/list` | 
| Authentication | JWT Bidan | 
| Request | Body: `dari`, `sampai`, `pembanding_dari`, `pembanding_sampai` | 
| Response Sukses | `200 { status:"success", data: { selisih, efek_volume, efek_harga, per_item:[...]}}` | 
| Response Error | 422 ERR-VAL-01; 404 ERR-RPT-01 | 
| DB Tables (CRUD) | `tagihan_rincian` (R) \| `riwayat_harga` (R) \| `kunjungan` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_penjualan_item_periode`<br>Trigger: — | 
| Referensi FSD | FSD-2.16 | 
| Referensi Error | ERR-VAL-01, ERR-RPT-01 | 

#### rr. `POST /api/v1/laporan/export`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/laporan/export` | 
| Authentication | JWT Bidan | 
| Request | Body: `format`(PDF\|EXCEL), `dari`, `sampai` | 
| Response Sukses | `200 berkas PDF/XLSX (attachment)` | 
| Response Error | 422 ERR-VAL-01; 500 ERR-SYS-02 | 
| DB Tables (CRUD) | `kunjungan` (R) \| `pembayaran` (R) \| `audit_logs` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_rekap_kunjungan_harian`<br>Trigger: — | 
| Referensi FSD | FSD-2.16 | 
| Referensi Error | ERR-VAL-01, ERR-SYS-02 | 

#### ss. `POST /api/v1/konten/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/konten/list` | 
| Authentication | JWT Admin | 
| Request | Body: `tipe` | 
| Response Sukses | `200 data[]` konten (termasuk draf) | 
| Response Error | 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `konten_publik` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.17 | 
| Referensi Error | ERR-AUTH-03 | 

#### tt. `POST /api/v1/konten`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/konten` | 
| Authentication | JWT Admin | 
| Request | `multipart/form-data { tipe, judul, isi?, gambar?: file(jpg|png|webp, <= 2 MB), is_published }` | 
| Response Sukses | `201 { status:"success", data: { konten_id } }` | 
| Response Error | 422 ERR-VAL-01; 422 ERR-VAL-04 | 
| DB Tables (CRUD) | `konten_publik` (C) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_konten_publik` | 
| Referensi FSD | FSD-2.17 | 
| Referensi Error | ERR-VAL-01, ERR-VAL-04 | 

#### uu. `PATCH /api/v1/konten/{id}`

| Field | Detail | 
| ----- | ----- | 
| Method | PATCH | 
| URL | `/api/v1/konten/{id}` | 
| Authentication | JWT Admin | 
| Request | `{ judul?, isi?, urutan?, is_published? }` | 
| Response Sukses | `200 { status:"success", data: { konten_id } }` | 
| Response Error | 404 ERR-CNT-01; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `konten_publik` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_konten_publik` | 
| Referensi FSD | FSD-2.17 | 
| Referensi Error | ERR-CNT-01, ERR-VAL-01 | 

#### vv. `DELETE /api/v1/konten/{id}`

| Field | Detail | 
| ----- | ----- | 
| Method | DELETE | 
| URL | `/api/v1/konten/{id}` | 
| Authentication | JWT Admin | 
| Request | — | 
| Response Sukses | `200 { status:"success", message:"Konten dinonaktifkan" }` (soft delete) | 
| Response Error | 404 ERR-CNT-01 | 
| DB Tables (CRUD) | `konten_publik` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: `trg_audit_konten_publik` | 
| Referensi FSD | FSD-2.17 | 
| Referensi Error | ERR-CNT-01 | 

#### ww. `POST /api/v1/notifikasi/log/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/notifikasi/log/list` | 
| Authentication | JWT Admin | 
| Request | Body: `status`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` | 
| Response Error | 403 ERR-AUTH-03 | 
| DB Tables (CRUD) | `log_notifikasi` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.18 | 
| Referensi Error | ERR-AUTH-03 | 

#### xx. `POST /api/v1/notifikasi/{id}/kirim-ulang`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/notifikasi/{id}/kirim-ulang` | 
| Authentication | JWT Admin | 
| Request | — | 
| Response Sukses | `202 { status:"success", message: "Pengiriman ulang diantrekan" }` | 
| Response Error | 404 ERR-CNT-01; 502 ERR-NTF-01 | 
| DB Tables (CRUD) | `log_notifikasi` (R,U) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: —<br>Trigger: — | 
| Referensi FSD | FSD-2.18 | 
| Referensi Error | ERR-CNT-01, ERR-NTF-01 | 

#### yy. `POST /api/v1/audit-logs/list`

| Field | Detail | 
| ----- | ----- | 
| Method | POST | 
| URL | `/api/v1/audit-logs/list` | 
| Authentication | JWT Bidan | 
| Request | Body: `user_id`, `aksi`, `entitas`, `dari`, `sampai`, `page`, `per_page` | 
| Response Sukses | `200 data[] + meta` (`v_audit_log_detail`) | 
| Response Error | 403 ERR-AUTH-03; 422 ERR-VAL-01 | 
| DB Tables (CRUD) | `audit_logs` (R) \| `users` (R) | 
| SP/Function / View / Trigger | SP: —<br>Function: —<br>View: `v_audit_log_detail`<br>Trigger: — | 
| Referensi FSD | FSD-2.19 | 
| Referensi Error | ERR-AUTH-03, ERR-VAL-01 | 

### 3.4 Appendix API $\rightarrow$ DB Impact Mapping

| No | API Endpoint | Tables (CRUD) | Stored Proc | Views | Functions | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| 1 | `POST /auth/login` | `users`(R,U); `audit_logs`(C) |  |  |  | 
| 2 | `POST /auth/logout` | `audit_logs`(C) |  |  |  | 
| 3 | `POST /auth/refresh` | `users`(R) |  |  |  | 
| 4 | `POST /auth/reset/request` | `users`(R); `otp_reset`(C); `log_notifikasi`(C) |  |  |  | 
| 5 | `POST /auth/reset/verify` | `users`(R,U); `otp_reset`(R,U) |  |  |  | 
| 6 | `POST /public/konten/list` | `konten_publik`(R) |  |  |  | 
| 7 | `POST /public/layanan/list` | `layanan`(R) |  |  |  | 
| 8 | `POST /public/sesi/list` | `sesi_praktik`(R); `reservasi`(R) |  | `v_sesi_sisa_kuota` |  | 
| 9 | `POST /public/pasien/cek` | `pasien`(R) |  |  |  | 
| 10 | `POST /public/reservasi` | `pasien`(C,R); `reservasi`(C,R); `sesi_praktik`(R); `layanan`(R); `log_notifikasi`(C) | `sp_buat_reservasi` |  | `fn_hitung_estimasi_jam` | 
| 11 | `POST /pasien/identitas/list` | `pasien`(R) |  |  |  | 
| 12 | `POST /pasien/walk-in` | `pasien`(C,R); `reservasi`(C); `sesi_praktik`(R); `layanan`(R) | `sp_buat_reservasi` |  | `fn_hitung_estimasi_jam` | 
| 13 | `POST /reservasi/list` | `reservasi`(R); `pasien`(R); `layanan`(R) |  | `v_antrean_harian` |  | 
| 14 | `PATCH /reservasi/{id}/jadwal` | `reservasi`(R,U); `sesi_praktik`(R); `log_notifikasi`(C) | `sp_reschedule_reservasi` |  | `fn_hitung_estimasi_jam` | 
| 15 | `PATCH /reservasi/{id}/batal` | `reservasi`(R,U); `log_notifikasi`(C) | `sp_reschedule_reservasi` |  | `fn_hitung_estimasi_jam` | 
| 16 | `POST /sesi/list` | `sesi_praktik`(R); `reservasi`(R) |  | `v_sesi_sisa_kuota` |  | 
| 17 | `POST /sesi` | `sesi_praktik`(C) |  |  |  | 
| 18 | `PATCH /sesi/{id}` | `sesi_praktik`(R,U); `reservasi`(R) |  |  |  | 
| 19 | `PATCH /reservasi/{id}/status` | `reservasi`(R,U) |  |  |  | 
| 20 | `POST /pasien/list` | `pasien`(R) |  |  |  | 
| 21 | `POST /pasien/{id}/rme/detail` | `pasien`(R); `kunjungan`(R); `alergi_kondisi`(R); `audit_logs`(C) |  | `v_profil_rme` |  | 
| 22 | `POST /pasien/{id}/alergi` | `alergi_kondisi`(C); `pasien`(R) |  |  |  | 
| 23 | `PATCH /alergi/{id}` | `alergi_kondisi`(R,U) |  |  |  | 
| 24 | `POST /pasien/{id}/red-flag/konfirmasi` | `alergi_kondisi`(R); `audit_logs`(C) |  |  |  | 
| 25 | `POST /pasien/{id}/kunjungan` | `kunjungan`(C); `resep_item`(C); `item_inventaris`(R,U); `riwayat_stok`(C); `tagihan`(C); `tagihan_rincian`(C); `reservasi`(U); `alergi_kondisi`(R); `riwayat_harga`(R); `layanan`(R) | `sp_simpan_kunjungan` |  | `fn_cek_alergi`, `fn_harga_berlaku` | 
| 26 | `PATCH /kunjungan/{id}/catatan` | `kunjungan`(R,U) |  |  |  | 
| 27 | `POST /pasien/{id}/rme/export` | `pasien`(R); `kunjungan`(R); `alergi_kondisi`(R); `audit_logs`(C) |  |  |  | 
| 28 | `POST /kunjungan/{id}/tagihan/detail` | `tagihan`(R); `tagihan_rincian`(R); `pembayaran`(R); `kunjungan`(R) |  | `v_tagihan_detail` |  | 
| 29 | `POST /tagihan/{id}/pembayaran` | `tagihan`(R,U); `pembayaran`(C) | `sp_catat_pembayaran` |  |  | 
| 30 | `POST /tagihan/list` | `tagihan`(R); `kunjungan`(R); `pasien`(R) |  | `v_tagihan_belum_lunas` |  | 
| 31 | `POST /keuangan/rekap/list` | `pembayaran`(R); `tagihan`(R) |  | `v_rekap_pendapatan` |  | 
| 32 | `POST /inventaris/list` | `item_inventaris`(R) |  | `v_inventaris_status` | `fn_status_stok` | 
| 33 | `POST /inventaris` | `item_inventaris`(C) |  |  |  | 
| 34 | `PATCH /inventaris/{id}` | `item_inventaris`(R,U) |  |  |  | 
| 35 | `POST /inventaris/{id}/restock` | `item_inventaris`(R,U); `riwayat_stok`(C) | `sp_restock_item` |  |  | 
| 36 | `POST /inventaris/{id}/riwayat/list` | `riwayat_stok`(R); `item_inventaris`(R) |  | `v_riwayat_stok_item` |  | 
| 37 | `POST /harga/list` | `riwayat_harga`(R); `item_inventaris`(R); `layanan`(R) |  | `v_harga_berlaku` | `fn_harga_berlaku` | 
| 38 | `PUT /harga/{ref_tipe}/{ref_id}` | `riwayat_harga`(C,R,U); `item_inventaris`(R); `layanan`(R) | `sp_ubah_harga` |  |  | 
| 39 | `POST /harga/{ref_tipe}/{ref_id}/riwayat/list` | `riwayat_harga`(R) |  |  |  | 
| 40 | `POST /laporan/ringkasan/list` | `kunjungan`(R); `pembayaran`(R) |  | `v_rekap_kunjungan_harian` |  | 
| 41 | `POST /laporan/tren-layanan/list` | `kunjungan`(R); `layanan`(R) |  | `v_tren_layanan` |  | 
| 42 | `POST /laporan/jam-tersibuk/list` | `reservasi`(R) |  | `v_jam_tersibuk` |  | 
| 43 | `POST /laporan/perbandingan/list` | `tagihan_rincian`(R); `riwayat_harga`(R); `kunjungan`(R) |  | `v_penjualan_item_periode` |  | 
| 44 | `POST /laporan/export` | `kunjungan`(R); `pembayaran`(R); `audit_logs`(C) |  | `v_rekap_kunjungan_harian` |  | 
| 45 | `POST /konten/list` | `konten_publik`(R) |  |  |  | 
| 46 | `POST /konten` | `konten_publik`(C) |  |  |  | 
| 47 | `PATCH /konten/{id}` | `konten_publik`(R,U) |  |  |  | 
| 48 | `DELETE /konten/{id}` | `konten_publik`(R,U) |  |  |  | 
| 49 | `POST /notifikasi/log/list` | `log_notifikasi`(R) |  |  |  | 
| 50 | `POST /notifikasi/{id}/kirim-ulang` | `log_notifikasi`(R,U) |  |  |  | 
| 51 | `POST /audit-logs/list` | `audit_logs`(R); `users`(R) |  | `v_audit_log_detail` |  | 

### 3.5 API Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| APC-01 | Seluruh input divalidasi dengan skema zod sebelum masuk Service; kegagalan dikembalikan sebagai HTTP 422 dengan `error_code` FSD Bagian 6 | FSD Bagian 4.2 | 
| APC-02 | Endpoint publik dibatasi 10 request/menit per IP (`express-rate-limit`) dan tidak pernah mengembalikan data medis | FSD-2.4, FSD-2.5 | 
| APC-03 | Peran diperiksa di middleware `CheckRole` pada setiap route; menyembunyikan menu di frontend bukan mekanisme keamanan | FR-048 | 
| APC-04 | Daftar WAJIB dipaginasi: default 15, maksimum 100 per halaman (`per_page`) | Performance | 
| APC-05 | Setiap request protected menyetel `SESSION_CONTEXT(user_id, ip)` pada koneksi database sebelum query agar trigger audit mengetahui pelaku perubahan | FSD-2.19, DR-008 | 
| APC-06 | Endpoint tidak menampilkan detail teknis (stack trace, pesan SQL); semua error dipetakan ke katalog `ERR-*` dengan pesan ramah pengguna | FSD Bagian 6 | 
| APC-07 | Endpoint ubah/hapus `audit_logs` tidak disediakan (append-only) | DR-008 | 

## TSD Bagian 4 Database Design Specification

### 4.1 ERD (Entity Relationship Diagram)

*(ERD dari dbdiagram.io menampilkan 18 entitas: `konten_publik`, `users`, `pasien`, `sesi_praktik`, `layanan`, `item_inventaris`, `otp_reset`, `audit_logs`, `reservasi`, `alergi_kondisi`, `riwayat_harga`, `kunjungan`, `log_notifikasi`, `riwayat_stok`, `tagihan`, `resep_item`, `tagihan_rincian`, dan `pembayaran`)*

### 4.2 Class Diagram

*(Class Diagram menampilkan relasi PK/FK antar 18 entitas utama)*

### 4.3 Table Definition

#### 4.3.1 Tabel `users`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Kredensial dan peran pengguna internal (Bidan, Admin) | 
| Dirujuk oleh FSD | FSD-2.1 Login & Verifikasi Kredensial (R,U)<br>FSD-2.3 Reset Kata Sandi via Nomor Telepon (R,U)<br>FSD-2.18 Notifikasi & Pengingat Otomatis (R) | 
| Endpoint terkait | `POST /auth/login`; `POST /auth/refresh`; `POST /auth/reset/request`; `POST /auth/reset/verify`; `POST /audit-logs/list` | 
| Audit perubahan data | `trg_audit_users` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `user_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `username` | `NVARCHAR(50)` | NOT NULL |  | UNIQUE | 
| `nama_lengkap` | `NVARCHAR(100)` | NOT NULL |  |  | 
| `password_hash` | `VARCHAR(100)` | NOT NULL |  | hash bcrypt cost 12, tidak pernah plaintext | 
| `role` | `VARCHAR(10)` | NOT NULL |  | `CHECK IN ('BIDAN', 'ADMIN')` | 
| `no_telepon` | `VARCHAR(16)` | NOT NULL |  | format `0xxx`/`+62xxx`, min 10 digit; untuk OTP | 
| `is_active` | `BIT` | NOT NULL | `1` | nonaktifkan, jangan hapus | 
| `failed_attempts` | `TINYINT` | NOT NULL | `0` | CHECK 0-5 | 
| `locked_until` | `DATETIME2` | NULL | `NULL` | terisi saat akun terkunci | 
| `last_login_at` | `DATETIME2` | NULL | `NULL` | diperbarui saat login sukses | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.2 Tabel `otp_reset`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Kode OTP reset kata sandi (hash, berumur pendek) | 
| Dirujuk oleh FSD | FSD-2.3 Reset Kata Sandi via Nomor Telepon (C,R,U) | 
| Endpoint terkait | `POST /auth/reset/request`; `POST /auth/reset/verify` | 
| Audit perubahan data | Tidak diaudit (log teknis) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `otp_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `user_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id) ON DELETE CASCADE` | 
| `kode_hash` | `VARCHAR(100)` | NOT NULL |  | hash OTP 6 digit | 
| `expired_at` | `DATETIME2` | NOT NULL |  | `created_at` + 10 menit | 
| `is_used` | `BIT` | NOT NULL | `0` | sekali pakai | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.3 Tabel `pasien`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Identitas pasien (satu profil per NIK) | 
| Dirujuk oleh FSD | FSD-2.5 Reservasi Kunjungan Online (C,R)<br>FSD-2.6 Pendaftaran Pasien Walk-in oleh Admin (C,R)<br>FSD-2.8 Cari Riwayat & Buka Profil Pasien (R)<br>FSD-2.11 Cetak / Unduh Ringkasan Rekam Medis (PDF) (R) | 
| Endpoint terkait | `POST /public/pasien/cek`; `POST /public/reservasi`; `POST /pasien/identitas/list`; `POST /pasien/walk-in`; `POST /reservasi/list`; `POST /pasien/list`; `POST /pasien/{id}/rme/detail`; `POST /pasien/{id}/alergi`; `POST /pasien/{id}/rme/export`; `POST /tagihan/list` | 
| Audit perubahan data | `trg_audit_pasien` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `pasien_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `nik` | `CHAR(16)` | NOT NULL |  | UNIQUE; CHECK 16 digit numerik | 
| `nama` | `NVARCHAR(100)` | NOT NULL |  |  | 
| `tgl_lahir` | `DATE` | NULL | `NULL` | CHECK $<$ hari ini | 
| `alamat` | `NVARCHAR(255)` | NULL | `NULL` |  | 
| `no_telepon` | `VARCHAR(16)` | NOT NULL |  | CHECK format `0xxx` / `+62xxx`, min 10 digit | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.4 Tabel `sesi_praktik`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Sesi praktik per tanggal beserta kuota | 
| Dirujuk oleh FSD | FSD-2.5 Reservasi Kunjungan Online (R)<br>FSD-2.6 Pendaftaran Pasien Walk-in oleh Admin (R)<br>FSD-2.7 Kelola Reservasi, Antrean & Kuota Sesi (C,R,U) | 
| Endpoint terkait | `POST /public/sesi/list`; `POST /public/reservasi`; `POST /pasien/walk-in`; `PATCH /reservasi/{id}/jadwal`; `POST /sesi/list`; `POST /sesi`; `PATCH /sesi/{id}` | 
| Audit perubahan data | `trg_audit_sesi_praktik` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `sesi_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `tanggal` | `DATE` | NOT NULL |  |  | 
| `jam_mulai` | `TIME(0)` | NOT NULL |  |  | 
| `jam_selesai` | `TIME(0)` | NOT NULL |  | `CHECK > jam_mulai` | 
| `kuota_maks` | `SMALLINT` | NOT NULL |  | `CHECK > 0` | 
| `durasi_per_pasien` | `TINYINT` | NOT NULL | `15` | `CHECK > 0`; menit | 
| `is_active` | `BIT` | NOT NULL | `1` |  | 

#### 4.3.5 Tabel `layanan`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Daftar layanan praktik (kebidanan dan umum) | 
| Dirujuk oleh FSD | FSD-2.4 Lihat Halaman Publik (Profil & Branding) (R)<br>FSD-2.5 Reservasi Kunjungan Online (R)<br>FSD-2.6 Pendaftaran Pasien Walk-in oleh Admin (R)<br>FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (R)<br>FSD-2.15 Kelola Harga & Riwayat Harga Obat, Produk, Layanan (R) | 
| Endpoint terkait | `POST /public/layanan/list`; `POST /public/reservasi`; `POST /pasien/walk-in`; `POST /reservasi/list`; `POST /pasien/{id}/kunjungan`; `POST /harga/list`; `PUT /harga/{ref_tipe}/{ref_id}`; `POST /laporan/tren-layanan/list` | 
| Audit perubahan data | `trg_audit_layanan` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `layanan_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `nama` | `NVARCHAR(100)` | NOT NULL |  | UNIQUE | 
| `kategori` | `VARCHAR(15)` | NOT NULL |  | `CHECK IN ('KEBIDANAN', 'UMUM')` | 
| `deskripsi` | `NVARCHAR(255)` | NULL | `NULL` |  | 
| `is_active` | `BIT` | NOT NULL | `1` |  | 

#### 4.3.6 Tabel `reservasi`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Reservasi dan antrean kunjungan | 
| Dirujuk oleh FSD | FSD-2.5 Reservasi Kunjungan Online (C,R)<br>FSD-2.6 Pendaftaran Pasien Walk-in oleh Admin (C)<br>FSD-2.7 Kelola Reservasi, Antrean & Kuota Sesi (R,U)<br>FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (U)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (R)<br>FSD-2.18 Notifikasi & Pengingat Otomatis (R) | 
| Endpoint terkait | `POST /public/sesi/list`; `POST /public/reservasi`; `POST /pasien/walk-in`; `POST /reservasi/list`; `PATCH /reservasi/{id}/jadwal`; `PATCH /reservasi/{id}/batal`; `POST /sesi/list`; `PATCH /sesi/{id}`; `PATCH /reservasi/{id}/status`; `POST /pasien/{id}/kunjungan`; `POST /laporan/jam-tersibuk/list` | 
| Audit perubahan data | `trg_audit_reservasi` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `reservasi_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `pasien_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> pasien(pasien_id)` | 
| `sesi_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> sesi_praktik(sesi_id)` | 
| `layanan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> layanan(layanan_id)` | 
| `nomor_antrean` | `SMALLINT` | NOT NULL |  | `CHECK > 0` | 
| `estimasi_jam` | `TIME(0)` | NOT NULL |  | dihitung sistem | 
| `status` | `VARCHAR(12)` | NOT NULL | `MENUNGGU` | `CHECK IN ('MENUNGGU', 'DIPANGGIL', 'SELESAI', 'DIBATALKAN')` | 
| `metode_daftar` | `VARCHAR(14)` | NOT NULL |  | `CHECK IN ('ONLINE', 'MANUAL_ADMIN')` | 
| `dibuat_oleh` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> users(user_id)` | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.7 Tabel `kunjungan`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Entri rekam medis per kunjungan (append-only) | 
| Dirujuk oleh FSD | FSD-2.8 Cari Riwayat & Buka Profil Pasien (R)<br>FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C,R)<br>FSD-2.11 Cetak / Unduh Ringkasan Rekam Medis (PDF) (R)<br>FSD-2.12 Catat Pembayaran Kunjungan & Tagihan (R)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (R) | 
| Endpoint terkait | `POST /pasien/{id}/rme/detail`; `POST /pasien/{id}/kunjungan`; `PATCH /kunjungan/{id}/catatan`; `POST /pasien/{id}/rme/export`; `POST /kunjungan/{id}/tagihan/detail`; `POST /tagihan/list`; `POST /laporan/ringkasan/list`; `POST /laporan/tren-layanan/list`; `POST /laporan/perbandingan/list`; `POST /laporan/export` | 
| Audit perubahan data | `trg_audit_kunjungan` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `kunjungan_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `pasien_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> pasien(pasien_id)` | 
| `reservasi_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> reservasi(reservasi_id)` | 
| `bidan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id)` | 
| `layanan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> layanan(layanan_id)` | 
| `tanggal_kunjungan` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 
| `keluhan` | `NVARCHAR(MAX)` | NOT NULL |  |  | 
| `pemeriksaan_fisik` | `NVARCHAR(MAX)` | NULL | `NULL` |  | 
| `diagnosis` | `NVARCHAR(255)` | NOT NULL |  | tidak dapat diubah Admin | 
| `tindakan` | `NVARCHAR(255)` | NULL | `NULL` |  | 
| `catatan_bebas` | `NVARCHAR(MAX)` | NULL | `NULL` |  | 
| `koreksi_dari_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> kunjungan(kunjungan_id)` | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.8 Tabel `resep_item`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Obat/produk pada resep suatu kunjungan | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C)<br>FSD-2.10 Penanganan Peringatan Keselamatan Pasien (Red-Flag) (R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan` | 
| Audit perubahan data | `trg_audit_resep_item` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `resep_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `kunjungan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> kunjungan(kunjungan_id)` | 
| `item_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> item_inventaris(item_id)` | 
| `jumlah` | `DECIMAL(10,2)` | NOT NULL |  | `CHECK > 0` | 
| `aturan_pakai` | `NVARCHAR(100)` | NULL | `NULL` |  | 

#### 4.3.9 Tabel `alergi_kondisi`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Alergi obat, kehamilan risiko tinggi, dan penyakit bawaan (sumber red-flag) | 
| Dirujuk oleh FSD | FSD-2.8 Cari Riwayat & Buka Profil Pasien (R)<br>FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (R)<br>FSD-2.10 Penanganan Peringatan Keselamatan Pasien (Red-Flag) (C,R,U)<br>FSD-2.11 Cetak / Unduh Ringkasan Rekam Medis (PDF) (R) | 
| Endpoint terkait | `POST /pasien/{id}/rme/detail`; `POST /pasien/{id}/alergi`; `PATCH /alergi/{id}`; `POST /pasien/{id}/red-flag/konfirmasi`; `POST /pasien/{id}/kunjungan`; `POST /pasien/{id}/rme/export` | 
| Audit perubahan data | `trg_audit_alergi_kondisi` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `alergi_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `pasien_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> pasien(pasien_id)` | 
| `kategori` | `VARCHAR(16)` | NOT NULL |  | `CHECK IN ('ALERGI_OBAT', 'KEHAMILAN_RISTI', 'PENYAKIT_BAWAAN')` | 
| `nama` | `NVARCHAR(100)` | NOT NULL |  |  | 
| `item_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> item_inventaris(item_id)` | 
| `keterangan` | `NVARCHAR(255)` | NULL | `NULL` |  | 
| `is_active` | `BIT` | NOT NULL | `1` | tidak pernah dihapus (DR-004) | 
| `dicatat_oleh` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id)` | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.10 Tabel `item_inventaris`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Master obat dan produk kesehatan beserta stok | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (R,U)<br>FSD-2.10 Penanganan Peringatan Keselamatan Pasien (Red-Flag) (R)<br>FSD-2.14 Kelola Stok Obat & Produk Kesehatan (C,R,U)<br>FSD-2.15 Kelola Harga & Riwayat Harga Obat, Produk, Layanan (R)<br>FSD-2.18 Notifikasi & Pengingat Otomatis (R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan`; `POST /inventaris/list`; `POST /inventaris`; `PATCH /inventaris/{id}`; `POST /inventaris/{id}/restock`; `POST /inventaris/{id}/riwayat/list`; `POST /harga/list`; `PUT /harga/{ref_tipe}/{ref_id}` | 
| Audit perubahan data | `trg_audit_item_inventaris` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `item_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `nama` | `NVARCHAR(100)` | NOT NULL |  |  | 
| `kategori` | `VARCHAR(16)` | NOT NULL |  | `CHECK IN ('OBAT', 'PRODUK_KESEHATAN')` | 
| `satuan` | `VARCHAR(20)` | NOT NULL |  |  | 
| `stok` | `DECIMAL(10,2)` | NOT NULL | `0` | `CHECK >= 0` | 
| `stok_minimum` | `DECIMAL(10,2)` | NOT NULL | `5` | `CHECK >= 0` | 
| `tgl_kedaluwarsa` | `DATE` | NULL | `NULL` |  | 
| `is_active` | `BIT` | NOT NULL | `1` |  | 

#### 4.3.11 Tabel `riwayat_stok`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Riwayat restock dan pemakaian stok | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C)<br>FSD-2.14 Kelola Stok Obat & Produk Kesehatan (C,R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan`; `POST /inventaris/{id}/restock`; `POST /inventaris/{id}/riwayat/list` | 
| Audit perubahan data | `trg_audit_riwayat_stok` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `riwayat_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `item_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> item_inventaris(item_id)` | 
| `jenis` | `VARCHAR(8)` | NOT NULL |  | `CHECK IN ('RESTOCK', 'PAKAI', 'KOREKSI')` | 
| `jumlah` | `DECIMAL(10,2)` | NOT NULL |  | `CHECK > 0` | 
| `harga_beli` | `DECIMAL(12,2)` | NULL | `NULL` | `CHECK >= 0` | 
| `kunjungan_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> kunjungan(kunjungan_id)` | 
| `user_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id)` | 
| `tanggal` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.12 Tabel `riwayat_harga`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Harga jual obat/produk/layanan beserta masa berlaku (log perubahan harga) | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (R)<br>FSD-2.15 Kelola Harga & Riwayat Harga Obat, Produk, Layanan (C,R,U)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan`; `POST /harga/list`; `PUT /harga/{ref_tipe}/{ref_id}`; `POST /harga/{ref_tipe}/{ref_id}/riwayat/list`; `POST /laporan/perbandingan/list` | 
| Audit perubahan data | `trg_audit_riwayat_harga` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `harga_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `ref_tipe` | `VARCHAR(8)` | NOT NULL |  | `CHECK IN ('ITEM', 'LAYANAN')` | 
| `item_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> item_inventaris(item_id)` | 
| `layanan_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> layanan(layanan_id)` | 
| `harga` | `DECIMAL(12,2)` | NOT NULL |  | `CHECK > 0` | 
| `berlaku_dari` | `DATE` | NOT NULL |  |  | 
| `berlaku_sampai` | `DATE` | NULL | `NULL` | `NULL` = masih berlaku | 
| `alasan` | `NVARCHAR(255)` | NOT NULL |  |  | 
| `diubah_oleh` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id)` | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.13 Tabel `tagihan`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Tagihan per kunjungan | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C)<br>FSD-2.12 Catat Pembayaran Kunjungan & Tagihan (R,U)<br>FSD-2.13 Rekap Pendapatan Harian & Bulanan (R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan`; `POST /kunjungan/{id}/tagihan/detail`; `POST /tagihan/{id}/pembayaran`; `POST /tagihan/list`; `POST /keuangan/rekap/list` | 
| Audit perubahan data | `trg_audit_tagihan` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `tagihan_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `kunjungan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> kunjungan(kunjungan_id)` | 
| `total_tagihan` | `DECIMAL(14,2)` | NOT NULL | `0` | `CHECK >= 0` | 
| `total_dibayar` | `DECIMAL(14,2)` | NOT NULL | `0` | `CHECK >= 0` | 
| `status` | `VARCHAR(11)` | NOT NULL | `BELUM_LUNAS` | `CHECK IN ('BELUM_LUNAS', 'LUNAS')` | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

*Constraint tabel: `UNIQUE (kunjungan_id)`; `CHECK (total_dibayar <= total_tagihan)`*

#### 4.3.14 Tabel `tagihan_rincian`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Rincian jasa dan obat/produk pada tagihan (snapshot harga) | 
| Dirujuk oleh FSD | FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C)<br>FSD-2.12 Catat Pembayaran Kunjungan & Tagihan (R)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (R) | 
| Endpoint terkait | `POST /pasien/{id}/kunjungan`; `POST /kunjungan/{id}/tagihan/detail`; `POST /laporan/perbandingan/list` | 
| Audit perubahan data | `trg_audit_tagihan_rincian` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `rincian_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `tagihan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> tagihan(tagihan_id) ON DELETE CASCADE` | 
| `item_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> item_inventaris(item_id)` | 
| `layanan_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> layanan(layanan_id)` | 
| `qty` | `DECIMAL(10,2)` | NOT NULL |  | `CHECK > 0` | 
| `harga_satuan` | `DECIMAL(12,2)` | NOT NULL |  | snapshot harga berlaku | 
| `subtotal` | `AS (qty*harga_satuan) PERSISTED` | NOT NULL |  | computed column | 

#### 4.3.15 Tabel `pembayaran`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Transaksi pembayaran (penuh/sebagian) | 
| Dirujuk oleh FSD | FSD-2.12 Catat Pembayaran Kunjungan & Tagihan (C,R)<br>FSD-2.13 Rekap Pendapatan Harian & Bulanan (R)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (R) | 
| Endpoint terkait | `POST /kunjungan/{id}/tagihan/detail`; `POST /tagihan/{id}/pembayaran`; `POST /keuangan/rekap/list`; `POST /laporan/ringkasan/list`; `POST /laporan/export` | 
| Audit perubahan data | `trg_audit_pembayaran` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `pembayaran_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `tagihan_id` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> tagihan(tagihan_id)` | 
| `jumlah` | `DECIMAL(14,2)` | NOT NULL |  | `CHECK > 0` | 
| `jalur` | `VARCHAR(8)` | NOT NULL |  | `CHECK IN ('MANDIRI', 'BPJS', 'ASURANSI')` | 
| `waktu_bayar` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 
| `dicatat_oleh` | `UNIQUEIDENTIFIER` | NOT NULL |  | `FK -> users(user_id)` | 

#### 4.3.16 Tabel `konten_publik`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Konten halaman publik (profil, layanan, kontak, galeri, testimoni) | 
| Dirujuk oleh FSD | FSD-2.4 Lihat Halaman Publik (Profil & Branding) (R)<br>FSD-2.17 Kelola Galeri & Testimoni Halaman Publik (C,R,U) | 
| Endpoint terkait | `POST /public/konten/list`; `POST /konten/list`; `POST /konten`; `PATCH /konten/{id}`; `DELETE /konten/{id}` | 
| Audit perubahan data | `trg_audit_konten_publik` (`INSERT`/`UPDATE`/`DELETE` $\rightarrow$ `audit_logs`) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `konten_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `tipe` | `VARCHAR(10)` | NOT NULL |  | `CHECK IN ('PROFIL', 'LAYANAN', 'KONTAK', 'GALERI', 'TESTIMONI')` | 
| `judul` | `NVARCHAR(150)` | NOT NULL |  |  | 
| `isi` | `NVARCHAR(MAX)` | NULL | `NULL` |  | 
| `media_url` | `VARCHAR(255)` | NULL | `NULL` |  | 
| `urutan` | `SMALLINT` | NOT NULL | `0` |  | 
| `is_published` | `BIT` | NOT NULL | `1` | soft delete $= 0$ | 
| `updated_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.17 Tabel `log_notifikasi`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Log pengiriman notifikasi dan pengingat | 
| Dirujuk oleh FSD | FSD-2.3 Reset Kata Sandi via Nomor Telepon (C)<br>FSD-2.5 Reservasi Kunjungan Online (C)<br>FSD-2.7 Kelola Reservasi, Antrean & Kuota Sesi (C)<br>FSD-2.18 Notifikasi & Pengingat Otomatis (C,R,U) | 
| Endpoint terkait | `POST /auth/reset/request`; `POST /public/reservasi`; `PATCH /reservasi/{id}/jadwal`; `PATCH /reservasi/{id}/batal`; `POST /notifikasi/log/list`; `POST /notifikasi/{id}/kirim-ulang` | 
| Audit perubahan data | Tidak diaudit (log teknis) | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `notif_id` | `UNIQUEIDENTIFIER` | NOT NULL | `NEWSEQUENTIALID()` | PRIMARY KEY | 
| `jenis` | `VARCHAR(14)` | NOT NULL |  | `CHECK IN ('KONFIRMASI', 'PENGINGAT_H1', 'PERUBAHAN', 'INVENTARIS', 'OTP')` | 
| `reservasi_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> reservasi(reservasi_id)` | 
| `tujuan` | `VARCHAR(16)` | NOT NULL |  | nomor telepon | 
| `pesan` | `NVARCHAR(500)` | NOT NULL |  |  | 
| `status` | `VARCHAR(8)` | NOT NULL | `ANTRE` | `CHECK IN ('ANTRE', 'TERKIRIM', 'GAGAL')` | 
| `retry_count` | `TINYINT` | NOT NULL | `0` | CHECK 0-3 | 
| `waktu_kirim` | `DATETIME2` | NULL | `NULL` |  | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

#### 4.3.18 Tabel `audit_logs`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Jejak audit akses dan perubahan data (append-only) | 
| Dirujuk oleh FSD | FSD-2.1 Login & Verifikasi Kredensial (C)<br>FSD-2.2 Logout & Auto-Logout Sesi (C)<br>FSD-2.3 Reset Kata Sandi via Nomor Telepon (C)<br>FSD-2.5 Reservasi Kunjungan Online (C)<br>FSD-2.6 Pendaftaran Pasien Walk-in oleh Admin (C)<br>FSD-2.7 Kelola Reservasi, Antrean & Kuota Sesi (C)<br>FSD-2.8 Cari Riwayat & Buka Profil Pasien (C)<br>FSD-2.9 Pemeriksaan & Pencatatan Rekam Medis (C)<br>FSD-2.10 Penanganan Peringatan Keselamatan Pasien (Red-Flag) (C)<br>FSD-2.11 Cetak / Unduh Ringkasan Rekam Medis (PDF) (C)<br>FSD-2.12 Catat Pembayaran Kunjungan & Tagihan (C)<br>FSD-2.14 Kelola Stok Obat & Produk Kesehatan (C)<br>FSD-2.15 Kelola Harga & Riwayat Harga Obat, Produk, Layanan (C)<br>FSD-2.16 Tinjau Laporan Operasional & Analisis Efek Harga (C)<br>FSD-2.17 Kelola Galeri & Testimoni Halaman Publik (C)<br>FSD-2.18 Notifikasi & Pengingat Otomatis (C)<br>FSD-2.19 Lihat Audit Log Perubahan & Akses Data (R) | 
| Endpoint terkait | `POST /auth/login`; `POST /auth/logout`; `POST /pasien/{id}/rme/detail`; `POST /pasien/{id}/red-flag/konfirmasi`; `POST /pasien/{id}/rme/export`; `POST /laporan/export`; `POST /audit-logs/list` | 
| Audit perubahan data | Tabel audit itu sendiri; dilindungi `trg_audit_logs_immutable` | 

| Kolom | Tipe Data | Null? | Default | Constraint / Keterangan | 
| ----- | ----- | ----- | ----- | ----- | 
| `log_id` | `BIGINT IDENTITY(1,1)` | NOT NULL |  | PRIMARY KEY (urutan kronologis) | 
| `user_id` | `UNIQUEIDENTIFIER` | NULL |  | `FK -> users(user_id) ON DELETE SET NULL` | 
| `user_ref` | `NVARCHAR(50)` | NULL | `NULL` | snapshot username saat aksi | 
| `aksi` | `VARCHAR(40)` | NOT NULL |  | `LOGIN_SUCCESS`, `LOGIN_FAILED`, `VIEW_RME`, `INSERT`, `UPDATE`, `DELETE`, `DATA_EXPORTED`, ... | 
| `entitas` | `VARCHAR(40)` | NULL | `NULL` | nama tabel terdampak | 
| `entitas_id` | `VARCHAR(40)` | NULL | `NULL` | PK baris terdampak | 
| `nilai_lama` | `NVARCHAR(MAX)` | NULL | `NULL` | JSON; CHECK ISJSON | 
| `nilai_baru` | `NVARCHAR(MAX)` | NULL | `NULL` | JSON; CHECK ISJSON | 
| `ip_address` | `VARCHAR(45)` | NULL | `NULL` | IPv4/IPv6 | 
| `created_at` | `DATETIME2` | NOT NULL | `SYSDATETIME()` |  | 

### 4.4 Indexing Strategy

| Tabel | Kolom | Tipe Index | Alasan | 
| ----- | ----- | ----- | ----- | 
| `users` | `username` | UNIQUE | Login (FSD-2.1) | 
| `pasien` | `nik` | UNIQUE | Validasi NIK unik (FR-003) | 
| `pasien` | `nama` | INDEX | Pencarian riwayat (FR-015) | 
| `pasien` | `tgl_lahir` | INDEX | Pencarian riwayat | 
| `pasien` | `no_telepon` | INDEX | Cek pasien lama (FR-004) | 
| `sesi_praktik` | `(tanggal, jam_mulai)` | UNIQUE | Satu sesi per jam mulai | 
| `reservasi` | `(sesi_id, nomor_antrean) WHERE status <> 'DIBATALKAN'` | UNIQUE FILTERED INDEX | Nomor antrean unik (FR-005) | 
| `reservasi` | `(sesi_id, status)` | INDEX | Hitung kuota dan daftar antrean | 
| `reservasi` | `pasien_id` | INDEX | Riwayat reservasi pasien | 
| `kunjungan` | `(pasien_id, tanggal_kunjungan DESC)` | INDEX | Riwayat kronologis (FR-016) | 
| `resep_item` | `kunjungan_id` | INDEX | Muat resep kunjungan | 
| `alergi_kondisi` | `(pasien_id, is_active)` | INDEX | Red-flag saat profil dibuka | 
| `item_inventaris` | `(nama, kategori)` | UNIQUE | Cegah item ganda | 
| `item_inventaris` | `tgl_kedaluwarsa` | INDEX | Peringatan kedaluwarsa (FR-034) | 
| `riwayat_stok` | `(item_id, tanggal DESC)` | INDEX | Riwayat penggunaan (FR-036) | 
| `riwayat_harga` | `(item_id, berlaku_dari DESC) WHERE item_id IS NOT NULL` | FILTERED INDEX | Harga berlaku item | 
| `riwayat_harga` | `(layanan_id, berlaku_dari DESC) WHERE layanan_id IS NOT NULL` | FILTERED INDEX | Harga berlaku layanan | 
| `tagihan` | `status WHERE status = 'BELUM_LUNAS'` | FILTERED INDEX | Daftar belum lunas (FR-030) | 
| `pembayaran` | `waktu_bayar` | INDEX | Rekap pendapatan (FR-027, FR-028) | 
| `log_notifikasi` | `(status, created_at)` | INDEX | Pemantauan dan kirim ulang | 
| `audit_logs` | `created_at` | INDEX | Filter rentang waktu | 
| `audit_logs` | `(user_id, created_at)` | INDEX | Filter per pengguna | 
| `audit_logs` | `(entitas, entitas_id)` | INDEX | Jejak per baris data | 

### 4.5 Pemetaan Tabel $\rightarrow$ Fungsi FSD $\rightarrow$ Endpoint

| Tabel | Fungsi FSD (operasi) | Endpoint | 
| ----- | ----- | ----- | 
| `users` | 2.1 (R,U); 2.3 (R,U); 2.18 (R) | `/auth/login`<br>`/auth/refresh`<br>`/auth/reset/request`<br>`/auth/reset/verify`<br>`/audit-logs/list` | 
| `otp_reset` | 2.3 (C,R,U) | `/auth/reset/request`<br>`/auth/reset/verify` | 
| `pasien` | 2.5 (C,R); 2.6 (C,R); 2.8 (R); 2.11 (R) | `/public/pasien/cek`<br>`/public/reservasi`<br>`/pasien/identitas/list`<br>`/pasien/walk-in`<br>`/reservasi/list`<br>`/pasien/list`<br>`/pasien/{id}/rme/detail`<br>`/pasien/{id}/alergi`<br>`/pasien/{id}/rme/export`<br>`/tagihan/list` | 
| `sesi_praktik` | 2.5 (R); 2.6 (R); 2.7 (C,R,U) | `/public/sesi/list`<br>`/public/reservasi`<br>`/pasien/walk-in`<br>`/reservasi/{id}/jadwal`<br>`/sesi/list`<br>`/sesi`<br>`/sesi/{id}` | 
| `layanan` | 2.4 (R); 2.5 (R); 2.6 (R); 2.9 (R); 2.15 (R) | `/public/layanan/list`<br>`/public/reservasi`<br>`/pasien/walk-in`<br>`/reservasi/list`<br>`/pasien/{id}/kunjungan`<br>`/harga/list`<br>`/harga/{ref_tipe}/{ref_id}`<br>`/laporan/tren-layanan/list` | 
| `reservasi` | 2.5 (C,R); 2.6 (C); 2.7 (R,U); 2.9 (U); 2.16 (R); 2.18 (R) | `/public/sesi/list`<br>`/public/reservasi`<br>`/pasien/walk-in`<br>`/reservasi/list`<br>`/reservasi/{id}/jadwal`<br>`/reservasi/{id}/batal`<br>`/sesi/list`<br>`/sesi/{id}`<br>`/reservasi/{id}/status`<br>`/pasien/{id}/kunjungan`<br>`/laporan/jam-tersibuk/list` | 
| `kunjungan` | 2.8 (R); 2.9 (C,R); 2.11 (R); 2.12 (R); 2.16 (R) | `/pasien/{id}/rme/detail`<br>`/pasien/{id}/kunjungan`<br>`/kunjungan/{id}/catatan`<br>`/pasien/{id}/rme/export`<br>`/kunjungan/{id}/tagihan/detail`<br>`/tagihan/list`<br>`/laporan/ringkasan/list`<br>`/laporan/tren-layanan/list`<br>`/laporan/perbandingan/list`<br>`/laporan/export` | 
| `resep_item` | 2.9 (C); 2.10 (R) | `/pasien/{id}/kunjungan` | 
| `alergi_kondisi` | 2.8 (R); 2.9 (R); 2.10 (C,R,U); 2.11 (R) | `/pasien/{id}/rme/detail`<br>`/pasien/{id}/alergi`<br>`/alergi/{id}`<br>`/pasien/{id}/red-flag/konfirmasi`<br>`/pasien/{id}/kunjungan`<br>`/pasien/{id}/rme/export` | 
| `item_inventaris` | 2.9 (R,U); 2.10 (R); 2.14 (C,R,U); 2.15 (R); 2.18 (R) | `/pasien/{id}/kunjungan`<br>`/inventaris/list`<br>`/inventaris`<br>`/inventaris/{id}`<br>`/inventaris/{id}/restock`<br>`/inventaris/{id}/riwayat/list`<br>`/harga/list`<br>`/harga/{ref_tipe}/{ref_id}` | 
| `riwayat_stok` | 2.9 (C); 2.14 (C,R) | `/pasien/{id}/kunjungan`<br>`/inventaris/{id}/restock`<br>`/inventaris/{id}/riwayat/list` | 
| `riwayat_harga` | 2.9 (R); 2.15 (C,R,U); 2.16 (R) | `/pasien/{id}/kunjungan`<br>`/harga/list`<br>`/harga/{ref_tipe}/{ref_id}`<br>`/harga/{ref_tipe}/{ref_id}/riwayat/list`<br>`/laporan/perbandingan/list` | 
| `tagihan` | 2.9 (C); 2.12 (R,U); 2.13 (R) | `/pasien/{id}/kunjungan`<br>`/kunjungan/{id}/tagihan/detail`<br>`/tagihan/{id}/pembayaran`<br>`/tagihan/list`<br>`/keuangan/rekap/list` | 
| `tagihan_rincian` | 2.9 (C); 2.12 (R); 2.16 (R) | `/pasien/{id}/kunjungan`<br>`/kunjungan/{id}/tagihan/detail`<br>`/laporan/perbandingan/list` | 
| `pembayaran` | 2.12 (C,R); 2.13 (R); 2.16 (R) | `/kunjungan/{id}/tagihan/detail`<br>`/tagihan/{id}/pembayaran`<br>`/keuangan/rekap/list`<br>`/laporan/ringkasan/list`<br>`/laporan/export` | 
| `konten_publik` | 2.4 (R); 2.17 (C,R,U) | `/public/konten/list`<br>`/konten/list`<br>`/konten`<br>`/konten/{id}`<br>`/konten/{id}` | 
| `log_notifikasi` | 2.3 (C); 2.5 (C); 2.7 (C); 2.18 (C,R,U) | `/auth/reset/request`<br>`/public/reservasi`<br>`/reservasi/{id}/jadwal`<br>`/reservasi/{id}/batal`<br>`/notifikasi/log/list`<br>`/notifikasi/{id}/kirim-ulang` | 
| `audit_logs` | 2.1 (C); 2.2 (C); 2.3 (C); 2.5 (C); 2.6 (C); 2.7 (C); 2.8 (C); 2.9 (C); 2.10 (C); 2.11 (C); 2.12 (C); 2.14 (C); 2.15 (C); 2.16 (C); 2.17 (C); 2.18 (C); 2.19 (R) | `/auth/login`<br>`/auth/logout`<br>`/pasien/{id}/rme/detail`<br>`/pasien/{id}/red-flag/konfirmasi`<br>`/pasien/{id}/rme/export`<br>`/laporan/export`<br>`/audit-logs/list` | 

### 4.6 Database Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| DBC-01 | Seluruh primary key bertipe `UNIQUEIDENTIFIER` (default `NEWSEQUENTIALID()`) agar tidak dapat ditebak pada URL; pengecualian `audit_logs` memakai `BIGINT IDENTITY` untuk urutan kronologis | Security | 
| DBC-02 | Foreign key memakai `ON DELETE NO ACTION` (restrict) kecuali `otp_reset` dan `tagihan_rincian` (`CASCADE`) serta `audit_logs.user_id` (`SET NULL`) | Integritas | 
| DBC-03 | Stok item tidak boleh negatif: `CHECK (stok >= 0)`; `total_dibayar <= total_tagihan`; `kuota_maks > 0` | FR-037, DR-003 | 
| DBC-04 | Tabel `pasien`, `kunjungan`, dan `alergi_kondisi` tidak pernah dihapus fisik; penonaktifan memakai `is_active` | DR-004, FR-012 | 
| DBC-05 | Nomor antrean unik per sesi lewat filtered unique index; NIK unik pada pasien | FR-003, FR-005 | 
| DBC-06 | Harga bersifat append-only: baris lama hanya ditutup (`berlaku_sampai`), tidak pernah ditimpa | FSD-2.15 | 
| DBC-07 | `audit_logs` bersifat append-only: `UPDATE`/`DELETE` ditolak trigger dan akun aplikasi tidak memiliki hak tersebut | DR-008 | 
| DBC-08 | Kapasitas: struktur dan indeks harus mendukung $\ge 10.000$ profil pasien tanpa penurunan performa pencarian signifikan | NFR-013 | 

## TSD Bagian 5 Stored Procedures, DML & DB Objects

### 5.1 Stored Procedures (SP)

#### `sp_buat_reservasi`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Membuat pasien (bila baru) dan reservasi dalam satu transaksi atomik dengan penguncian kuota sesi sehingga dua permintaan serentak tidak melampaui kuota. | 
| Parameter IN | `@nik CHAR(16)`, `@nama NVARCHAR(100)`, `@tgl_lahir DATE`, `@alamat NVARCHAR(255)`, `@no_telepon VARCHAR(16)`, `@pasien_id UNIQUEIDENTIFIER NULL`, `@sesi_id`, `@layanan_id`, `@metode VARCHAR(14)`, `@user_id NULL`, `@override BIT = 0` | 
| Parameter OUT | `@reservasi_id`, `@nomor_antrean SMALLINT`, `@estimasi_jam TIME(0)`, `@result VARCHAR(20)` (`SUCCESS` \| `KUOTA_PENUH` \| `NIK_SUDAH_ADA` \| `RESERVASI_GANDA`) | 
| Logic / Pseudocode | 1. `SET XACT_ABORT ON; BEGIN TRY; BEGIN TRANSACTION`<br>2. Kunci sesi: `SELECT kuota_maks, durasi_per_pasien FROM sesi_praktik WITH (UPDLOCK, HOLDLOCK) WHERE sesi_id = @sesi_id`<br>3. Hitung reservasi aktif (`status <> 'DIBATALKAN'`); bila $\ge$ `kuota_maks` dan `@override = 0` $\rightarrow$ `@result = 'KUOTA_PENUH'`, `ROLLBACK`, `RETURN`<br>4. Bila `@pasien_id` NULL: cek NIK; sudah ada $\rightarrow$ `'NIK_SUDAH_ADA'`, `ROLLBACK`; bila belum $\rightarrow$ `INSERT pasien`<br>5. Cek reservasi aktif pasien pada sesi yang sama; ada $\rightarrow$ `'RESERVASI_GANDA'`, `ROLLBACK`<br>6. `nomor_antrean = ISNULL(MAX(nomor_antrean),0) + 1` pada sesi; `estimasi_jam = dbo.fn_hitung_estimasi_jam(@sesi_id, nomor)`<br>7. `INSERT reservasi` (`status = 'MENUNGGU'`, `metode_daftar = @metode`); `COMMIT`; `@result = 'SUCCESS'`<br>8. `CATCH: ROLLBACK; THROW` | 
| Dipanggil oleh | `POST /api/v1/public/reservasi`<br>`POST /api/v1/pasien/walk-in` | 
| Fungsi FSD | FSD-2.5, FSD-2.6 | 

#### `sp_reschedule_reservasi`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Membatalkan atau memindahkan reservasi dan menyusun ulang nomor antrean serta estimasi jam sesi terdampak. | 
| Parameter IN | `@reservasi_id`, `@sesi_baru UNIQUEIDENTIFIER NULL` (`NULL` = batal), `@alasan NVARCHAR(255)`, `@user_id` | 
| Parameter OUT | `@result VARCHAR(20)` (`SUCCESS` \| `KUOTA_PENUH` \| `STATUS_TERKUNCI`), `@nomor_baru SMALLINT`, `@estimasi_baru TIME(0)` | 
| Logic / Pseudocode | 1. `BEGIN TRANSACTION`; kunci reservasi dan sesi terkait (`UPDLOCK`)<br>2. Bila status `DIPANGGIL`/`SELESAI` $\rightarrow$ `'STATUS_TERKUNCI'`, `ROLLBACK`<br>3. Batal: set status `'DIBATALKAN'`. Pindah: cek kuota sesi baru (`'KUOTA_PENUH'` bila penuh), set `sesi_id` baru dengan nomor = `MAX + 1`<br>4. Susun ulang sesi asal (`status <> 'DIBATALKAN'`) dua tahap agar tidak bentrok indeks unik: tahap 1 nomor + 1000, tahap 2 nomor = `ROW_NUMBER() OVER (ORDER BY nomor sebelumnya)`<br>5. Perbarui `estimasi_jam` seluruh reservasi terdampak dengan `fn_hitung_estimasi_jam`<br>6. `INSERT log_notifikasi` jenis `'PERUBAHAN'`; `COMMIT` | 
| Dipanggil oleh | `PATCH /api/v1/reservasi/{id}/jadwal`<br>`PATCH /api/v1/reservasi/{id}/batal` | 
| Fungsi FSD | FSD-2.7 | 

#### `sp_simpan_kunjungan`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Menyimpan kunjungan, resep, pengurangan stok, dan tagihan secara atomik; menolak resep yang bertentangan dengan alergi. | 
| Parameter IN | `@pasien_id`, `@bidan_id`, `@reservasi_id NULL`, `@layanan_id`, `@keluhan`, `@pemeriksaan_fisik`, `@diagnosis`, `@tindakan`, `@koreksi_dari_id NULL`, `@resep tvp_resep READONLY` (`item_id`, `jumlah`, `aturan_pakai`), `@override_alergi BIT = 0` | 
| Parameter OUT | `@kunjungan_id`, `@tagihan_id`, `@result VARCHAR(15)` (`SUCCESS` \| `ALERGI` \| `STOK_KURANG`) | 
| Logic / Pseudocode | 1. `BEGIN TRANSACTION`<br>2. Untuk tiap item resep: bila `dbo.fn_cek_alergi(@pasien_id, item_id) = 1` dan `@override_alergi = 0` $\rightarrow$ `'ALERGI'`, `ROLLBACK`<br>3. `INSERT kunjungan`; `INSERT resep_item` dari `@resep`<br>4. Untuk tiap item: `UPDATE item_inventaris SET stok = stok - jumlah WHERE item_id = x AND stok >= jumlah`; `@@ROWCOUNT = 0` $\rightarrow$ `'STOK_KURANG'`, `ROLLBACK`<br>5. `INSERT riwayat_stok` (jenis `'PAKAI'`, `kunjungan_id`)<br>6. `INSERT tagihan`; `INSERT tagihan_rincian` untuk layanan dan item dengan `harga_satuan = dbo.fn_harga_berlaku(tipe, id, tanggal_kunjungan)`; `UPDATE total_tagihan`<br>7. `UPDATE reservasi SET status = 'SELESAI'` (bila ada); `COMMIT` | 
| Dipanggil oleh | `POST /api/v1/pasien/{id}/kunjungan` | 
| Fungsi FSD | FSD-2.9, FSD-2.10 | 

#### `sp_catat_pembayaran`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Mencatat pembayaran penuh/sebagian dan memperbarui status tagihan secara atomik. | 
| Parameter IN | `@tagihan_id`, `@jumlah DECIMAL(14,2)`, `@jalur VARCHAR(8)`, `@user_id` | 
| Parameter OUT | `@status VARCHAR(11)`, `@sisa DECIMAL(14,2)`, `@result VARCHAR(20)` (`SUCCESS` \| `MELEBIHI_SISA` \| `TAGIHAN_TIDAK_ADA`) | 
| Logic / Pseudocode | 1. `BEGIN TRANSACTION`; `SELECT tagihan WITH (UPDLOCK)`; tidak ada $\rightarrow$ `'TAGIHAN_TIDAK_ADA'`<br>2. `sisa = total_tagihan - total_dibayar`; `@jumlah > sisa` $\rightarrow$ `'MELEBIHI_SISA'`, `ROLLBACK`<br>3. `INSERT pembayaran`<br>4. `UPDATE tagihan SET total_dibayar += @jumlah, status = CASE WHEN total_dibayar + @jumlah = total_tagihan THEN 'LUNAS' ELSE 'BELUM_LUNAS' END`<br>5. `COMMIT`; kembalikan status dan sisa | 
| Dipanggil oleh | `POST /api/v1/tagihan/{id}/pembayaran` | 
| Fungsi FSD | FSD-2.12 | 

#### `sp_restock_item`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Menambah stok item dan mencatat riwayatnya. | 
| Parameter IN | `@item_id`, `@jumlah DECIMAL(10,2)`, `@harga_beli DECIMAL(12,2) NULL`, `@tgl_kedaluwarsa DATE NULL`, `@user_id` | 
| Parameter OUT | `@stok_baru DECIMAL(10,2)`, `@result VARCHAR(15)` (`SUCCESS` \| `ITEM_TIDAK_ADA` \| `JUMLAH_INVALID`) | 
| Logic / Pseudocode | 1. Validasi `@jumlah > 0` (`'JUMLAH_INVALID'`)<br>2. `BEGIN TRANSACTION`; `UPDATE item_inventaris SET stok = stok + @jumlah, tgl_kedaluwarsa = ISNULL(@tgl_kedaluwarsa, tgl_kedaluwarsa)`; tidak ada baris $\rightarrow$ `'ITEM_TIDAK_ADA'`<br>3. `INSERT riwayat_stok` (jenis `'RESTOCK'`, `harga_beli`, `user_id`); `COMMIT` | 
| Dipanggil oleh | `POST /api/v1/inventaris/{id}/restock` | 
| Fungsi FSD | FSD-2.14 | 

#### `sp_ubah_harga`

| Field | Detail | 
| ----- | ----- | 
| Deskripsi | Mengubah harga dengan menutup harga lama dan membuat baris harga baru (riwayat tidak pernah ditimpa). | 
| Parameter IN | `@ref_tipe VARCHAR(8)`, `@ref_id`, `@harga DECIMAL(12,2)`, `@berlaku_dari DATE`, `@alasan NVARCHAR(255)`, `@user_id` | 
| Parameter OUT | `@harga_id`, `@result VARCHAR(20)` (`SUCCESS` \| `HARGA_INVALID` \| `TANGGAL_INVALID` \| `REF_TIDAK_ADA`) | 
| Logic / Pseudocode | 1. Validasi `@harga > 0` (`'HARGA_INVALID'`) dan referensi item/layanan ada (`'REF_TIDAK_ADA'`)<br>2. `BEGIN TRANSACTION`; ambil harga aktif (`berlaku_sampai IS NULL`) `WITH (UPDLOCK)`<br>3. `@berlaku_dari` harus $\ge$ hari ini dan $>$ `berlaku_dari` harga aktif, bila tidak $\rightarrow$ `'TANGGAL_INVALID'`<br>4. `UPDATE harga aktif SET berlaku_sampai = DATEADD(DAY, -1, @berlaku_dari)`<br>5. `INSERT harga baru` (`berlaku_sampai NULL`, `alasan`, `diubah_oleh`); `COMMIT` | 
| Dipanggil oleh | `PUT /api/v1/harga/{ref_tipe}/{ref_id}` | 
| Fungsi FSD | FSD-2.15 | 

### 5.2 Database Functions

#### `fn_hitung_estimasi_jam`

| Field | Detail | 
| ----- | ----- | 
| Parameter IN | `@sesi_id UNIQUEIDENTIFIER`, `@nomor SMALLINT` | 
| Returns | `TIME(0)` | 
| Formula / Logic | `DATEADD(MINUTE, (@nomor - 1) * durasi_per_pasien, jam_mulai)` dari `sesi_praktik` (FR-006) | 
| Digunakan di | `POST /api/v1/public/reservasi`<br>`POST /api/v1/pasien/walk-in`<br>`PATCH /api/v1/reservasi/{id}/jadwal`<br>`PATCH /api/v1/reservasi/{id}/batal` | 

#### `fn_status_stok`

| Field | Detail | 
| ----- | ----- | 
| Parameter IN | `@stok DECIMAL`, `@stok_min DECIMAL`, `@tgl_exp DATE` | 
| Returns | `VARCHAR(24)` | 
| Formula / Logic | `'KEDALUWARSA'` bila `@tgl_exp < hari ini`; `'MENDEKATI_KEDALUWARSA'` bila `@tgl_exp <= DATEADD(MONTH, 3, hari ini)`; `'MENIPIS'` bila `@stok < @stok_min`; selain itu `'AMAN'` (FR-033, FR-034) | 
| Digunakan di | `POST /api/v1/inventaris/list` | 

#### `fn_harga_berlaku`

| Field | Detail | 
| ----- | ----- | 
| Parameter IN | `@ref_tipe VARCHAR(8)`, `@ref_id UNIQUEIDENTIFIER`, `@tanggal DATE` | 
| Returns | `DECIMAL(12,2)` | 
| Formula / Logic | `TOP 1 harga` pada `riwayat_harga` dengan `berlaku_dari <= @tanggal` dan (`berlaku_sampai IS NULL` atau `>= @tanggal`), urut `berlaku_dari DESC` | 
| Digunakan di | `POST /api/v1/pasien/{id}/kunjungan`<br>`POST /api/v1/harga/list` | 

#### `fn_cek_alergi`

| Field | Detail | 
| ----- | ----- | 
| Parameter IN | `@pasien_id UNIQUEIDENTIFIER`, `@item_id UNIQUEIDENTIFIER` | 
| Returns | `BIT` | 
| Formula / Logic | `1` bila ada `alergi_kondisi` aktif kategori `ALERGI_OBAT` milik pasien dengan `item_id` sama atau nama alergi sama dengan nama item (tidak peka huruf besar/kecil); selain itu `0` (FR-022) | 
| Digunakan di | `POST /api/v1/pasien/{id}/kunjungan` | 

### 5.3 Views

#### `v_antrean_harian`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Daftar antrean per sesi | 
| Tabel Sumber | `reservasi JOIN pasien JOIN layanan JOIN sesi_praktik` | 
| Kolom Output | `tanggal`, `nomor_antrean`, `nama`, `layanan`, `estimasi_jam`, `status`, `metode_daftar` | 
| Digunakan oleh | `POST /api/v1/reservasi/list` | 

#### `v_tagihan_belum_lunas`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Pengingat penagihan | 
| Tabel Sumber | `tagihan JOIN kunjungan JOIN pasien WHERE status = 'BELUM_LUNAS'` | 
| Kolom Output | `tagihan_id`, `nama`, `tanggal_kunjungan`, `total_tagihan`, `total_dibayar`, `sisa` | 
| Digunakan oleh | `POST /api/v1/tagihan/list` | 

#### `v_rekap_pendapatan`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Rekap pendapatan harian/bulanan | 
| Tabel Sumber | `pembayaran JOIN tagihan` | 
| Kolom Output | `tanggal`, `bulan`, `jalur`, `SUM(jumlah) AS total`, `COUNT(*) AS transaksi` | 
| Digunakan oleh | `POST /api/v1/keuangan/rekap/list` | 

#### `v_inventaris_status`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Daftar item beserta status stok | 
| Tabel Sumber | `item_inventaris + dbo.fn_status_stok()` | 
| Kolom Output | `item_id`, `nama`, `kategori`, `stok`, `stok_minimum`, `tgl_kedaluwarsa`, `status` | 
| Digunakan oleh | `POST /api/v1/inventaris/list` | 

#### `v_harga_berlaku`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Harga yang sedang berlaku | 
| Tabel Sumber | `riwayat_harga LEFT JOIN item_inventaris LEFT JOIN layanan WHERE berlaku_sampai IS NULL` | 
| Kolom Output | `ref_tipe`, `nama`, `harga`, `berlaku_dari` | 
| Digunakan oleh | `POST /api/v1/harga/list` | 

#### `v_rekap_kunjungan_harian`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Ringkasan kunjungan dan pendapatan | 
| Tabel Sumber | `kunjungan LEFT JOIN tagihan` | 
| Kolom Output | `tanggal`, `jumlah_kunjungan`, `total_tagihan` | 
| Digunakan oleh | `POST /api/v1/laporan/ringkasan/list`<br>`POST /api/v1/laporan/export` | 

#### `v_tren_layanan`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Tren layanan/diagnosis terbanyak | 
| Tabel Sumber | `kunjungan JOIN layanan` | 
| Kolom Output | `periode`, `layanan`, `diagnosis`, `jumlah` | 
| Digunakan oleh | `POST /api/v1/laporan/tren-layanan/list` | 

#### `v_jam_tersibuk`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Jam kunjungan tersibuk 30 hari terakhir | 
| Tabel Sumber | `reservasi JOIN sesi_praktik WHERE tanggal >= hari ini - 30` | 
| Kolom Output | `jam`, `jumlah` | 
| Digunakan oleh | `POST /api/v1/laporan/jam-tersibuk/list` | 

#### `v_penjualan_item_periode`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Dasar analisis efek volume vs harga | 
| Tabel Sumber | `tagihan_rincian JOIN tagihan JOIN kunjungan` | 
| Kolom Output | `periode`, `item/layanan`, `SUM(qty) AS qty`, rata-rata `harga_satuan`, `SUM(subtotal)` | 
| Digunakan oleh | `POST /api/v1/laporan/perbandingan/list` | 

#### `v_audit_log_detail`

| Field | Detail | 
| ----- | ----- | 
| Tujuan | Tampilan audit log terbaca | 
| Tabel Sumber | `audit_logs LEFT JOIN users` | 
| Kolom Output | `log_id`, `created_at`, `username`, `aksi`, `entitas`, `entitas_id`, `nilai_lama`, `nilai_baru`, `ip_address` | 
| Digunakan oleh | `POST /api/v1/audit-logs/list` | 

#### `v_sesi_sisa_kuota`

| Item | Isi | 
| ----- | ----- | 
| Tujuan | Menampilkan sesi praktik beserta jumlah reservasi aktif dan sisa kuota | 
| Tabel Sumber | `sesi_praktik LEFT JOIN reservasi (status <> 'DIBATALKAN')`, `GROUP BY sesi` | 
| Kolom Output | `sesi_id`, `tanggal`, `jam_mulai`, `jam_selesai`, `kuota_maks`, `durasi_per_pasien`, `jumlah_reservasi_aktif`, `sisa_kuota` (`= kuota_maks - jumlah_reservasi_aktif`), `is_active` | 
| Digunakan oleh | `POST /api/v1/public/sesi/list`; `POST /api/v1/sesi/list` | 

#### `v_profil_rme`

| Item | Isi | 
| ----- | ----- | 
| Tujuan | Menyatukan identitas pasien dan penanda red-flag untuk halaman profil Bidan | 
| Tabel Sumber | `pasien LEFT JOIN alergi_kondisi (is_active = 1)`, `GROUP BY pasien` | 
| Kolom Output | `pasien_id`, `nik`, `nama`, `tgl_lahir`, `no_telepon`, `ada_red_flag`, `jumlah_alergi_kondisi_aktif`, `kategori_red_flag` | 
| Digunakan oleh | `POST /api/v1/pasien/{id}/rme/detail` (riwayat kunjungan dibaca terpisah dari tabel `kunjungan`, terbaru lebih dulu) | 

#### `v_tagihan_detail`

| Item | Isi | 
| ----- | ----- | 
| Tujuan | Menampilkan rincian satu tagihan beserta total, jumlah dibayar, dan sisa | 
| Tabel Sumber | `tagihan JOIN tagihan_rincian LEFT JOIN item_inventaris LEFT JOIN layanan` | 
| Kolom Output | `tagihan_id`, `kunjungan_id`, `tipe_item` (`ITEM`/`LAYANAN`), `nama_item`, `qty`, `harga_satuan`, `subtotal`, `total_tagihan`, `total_dibayar`, `sisa` (`= total_tagihan - total_dibayar`), `status` | 
| Digunakan oleh | `POST /api/v1/kunjungan/{id}/tagihan/detail` | 

#### `v_riwayat_stok_item`

| Item | Isi | 
| ----- | ----- | 
| Tujuan | Menampilkan riwayat restock dan pemakaian satu item beserta petugas dan kunjungan terkait | 
| Tabel Sumber | `riwayat_stok JOIN item_inventaris LEFT JOIN users LEFT JOIN kunjungan` | 
| Kolom Output | `riwayat_id`, `item_id`, `nama_item`, `jenis`, `jumlah`, `harga_beli`, `tanggal`, `username`, `kunjungan_id` | 
| Digunakan oleh | `POST /api/v1/inventaris/{id}/riwayat/list` | 

### 5.4 Triggers (Audit Log Perubahan Data)

Seluruh perubahan data pada tabel bisnis dicatat otomatis ke `audit_logs` oleh trigger sehingga tidak dapat dilewati meskipun kode aplikasi memiliki bug. Pelaku dan IP diambil dari `SESSION_CONTEXT` yang disetel middleware pada setiap request.

| Trigger | Tabel | Event | Aksi Tercatat | Fungsi FSD | 
| ----- | ----- | ----- | ----- | ----- | 
| `trg_audit_users` | `users` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.1, 2.3 | 
| `trg_audit_pasien` | `pasien` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.5, 2.6 | 
| `trg_audit_sesi_praktik` | `sesi_praktik` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.7 | 
| `trg_audit_layanan` | `layanan` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru |  | 
| `trg_audit_reservasi` | `reservasi` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.5, 2.6, 2.7, 2.9 | 
| `trg_audit_kunjungan` | `kunjungan` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9 | 
| `trg_audit_resep_item` | `resep_item` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9 | 
| `trg_audit_alergi_kondisi` | `alergi_kondisi` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.10 | 
| `trg_audit_item_inventaris` | `item_inventaris` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9, 2.14 | 
| `trg_audit_riwayat_stok` | `riwayat_stok` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9, 2.14 | 
| `trg_audit_riwayat_harga` | `riwayat_harga` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.15 | 
| `trg_audit_tagihan` | `tagihan` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9, 2.12 | 
| `trg_audit_tagihan_rincian` | `tagihan_rincian` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.9 | 
| `trg_audit_pembayaran` | `pembayaran` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.12 | 
| `trg_audit_konten_publik` | `konten_publik` | `AFTER INSERT, UPDATE, DELETE` | `INSERT` / `UPDATE` / `DELETE` + nilai lama + nilai baru | 2.17 | 
| `trg_audit_logs_immutable` | `audit_logs` | `INSTEAD OF UPDATE, DELETE` | Menolak perubahan (`RAISERROR 51000`) | 2.19 | 

Contoh implementasi trigger audit (pola yang sama untuk semua tabel di atas):

```sql
CREATE OR ALTER TRIGGER dbo.trg_audit_pasien ON dbo.pasien
AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @uid UNIQUEIDENTIFIER =
        TRY_CAST(SESSION_CONTEXT(N'user_id') AS UNIQUEIDENTIFIER),
    @ip VARCHAR(45)
        = CAST(SESSION_CONTEXT(N'ip') AS VARCHAR(45)),
    @aksi VARCHAR(10) = CASE WHEN EXISTS(SELECT 1 FROM inserted) AND
        EXISTS(SELECT 1 FROM deleted) THEN 'UPDATE'
        WHEN EXISTS(SELECT 1 FROM inserted) THEN 'INSERT'
        ELSE 'DELETE' END;
    INSERT INTO dbo.audit_logs (user_id, user_ref, aksi, entitas, entitas_id, nilai_lama,
        nilai_baru, ip_address)
    SELECT @uid, (SELECT username FROM dbo.users WHERE user_id = @uid), @aksi,
        'pasien',
        CAST(COALESCE(i.pasien_id, d.pasien_id) AS VARCHAR(40)),
        (SELECT d.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
        (SELECT i.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER), @ip
    FROM inserted i FULL OUTER JOIN deleted d ON i.pasien_id = d.pasien_id;
END;

CREATE OR ALTER TRIGGER dbo.trg_audit_logs_immutable ON dbo.audit_logs
INSTEAD OF UPDATE, DELETE AS
BEGIN
    RAISERROR('audit_logs bersifat append-only', 16, 1);
END;
```

### 5.5 Database Object Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| DOC-01 | Setiap stored procedure memakai `SET XACT_ABORT ON`, blok `TRY/CATCH`, dan `ROLLBACK` penuh bila terjadi kesalahan | Reliability | 
| DOC-02 | Penentuan kuota sesi dan pengurangan stok memakai penguncian (`UPDLOCK`, `HOLDLOCK`) agar tidak terjadi race condition | FSD-2.5, FSD-2.9 | 
| DOC-03 | Trigger audit tidak boleh dinonaktifkan pada lingkungan produksi; perubahan trigger hanya melalui Change Request | DR-008 | 
| DOC-04 | View bersifat read-only; fungsi tidak memiliki efek samping (tidak mengubah data) | Maintainability | 
| DOC-05 | Akun aplikasi hanya memiliki hak `EXECUTE` pada SP, `SELECT` pada view/tabel, dan `INSERT`/`UPDATE` terbatas; tanpa hak DDL | Least privilege | 
| DOC-06 | Hasil SP selalu berupa kode `@result` yang dipetakan ke katalog `ERR-*` oleh Service layer | FSD Bagian 6 | 

## TSD Bagian 6 Security Specification

### 6.1 Security Layers (Defense in Depth)

* **HTTPS/TLS 1.3**: IIS HSTS + TLS termination (Wajib)

* **JWT Authentication**: HS256, exp 30 menit, Bearer token (Wajib)

* **RBAC Middleware**: `CheckRole`: Bidan, Admin, Pasien/Guest (Wajib)

* **Input Validation**: skema zod untuk semua input (Wajib)

* **Parameterized Query**: tanpa konkatenasi string SQL

* **bcrypt Password Hash**: cost 12, tidak pernah plaintext (Wajib)

* **Rate limiting**: endpoint publik dan login

* **Audit Logging**: login, akses RME, ekspor, dan seluruh perubahan data (Wajib)

### 6.2 Security Specifications Detail

| Aspek | Spesifikasi | 
| ----- | ----- | 
| JWT Configuration | Algoritma HS256; payload `{ user_id, role, iat, exp: iat + 1800 }`; secret acak $\ge 256\text{ bit}$ di `.env` (`JWT_SECRET`); library `jsonwebtoken` 9.x; middleware `JwtAuthenticate`; refresh lewat `POST /api/v1/auth/refresh` selama ada aktivitas (auto-logout 30 menit idle) | 
| Password Security | bcrypt cost 12: `bcrypt.hash(pwd, 12)`; verifikasi `bcrypt.compare(input, hash)`; kata sandi, token, dan OTP tidak pernah ditulis ke log | 
| Lockout (FSD-2.1) | `MAX_FAILED_LOGIN = 5`; `LOCKOUT_DURATION = 900` detik (15 menit) di `.env` selaras dengan FR-046 | 
| RBAC Enforcement | Middleware `CheckRole(["BIDAN"])` / `CheckRole(["ADMIN"])` pada route; fitur RME dan resep hanya BIDAN (FR-048); Admin ditolak dengan `ERR-AUTH-03` dan dicatat `ACCESS_DENIED` | 
| HTTPS & Transport | TLS 1.3 wajib; header `Strict-Transport-Security: max-age=31536000`; redirect HTTP $\rightarrow$ HTTPS di IIS | 
| SQL Injection Prevention | Semua query lewat `mssql` dengan parameter (`request.input`) atau stored procedure; konkatenasi string SQL dilarang | 
| XSS Prevention | React meng-escape HTML; `dangerouslySetInnerHTML` dilarang; `helmet` 7.x menyetel CSP dan header keamanan | 
| OTP Reset | OTP 6 digit disimpan sebagai hash, berlaku 10 menit, sekali pakai, maksimum 3 permintaan per jam per akun | 
| Data Pribadi (UU PDP) | Data kesehatan tergolong data pribadi spesifik: akses hanya Bidan, setiap pembukaan dan ekspor dicatat; halaman publik tidak pernah menampilkan data pasien | 
| Audit Logging (Wajib) | Event middleware: `LOGIN_SUCCESS`, `LOGIN_FAILED` (+IP), `LOGOUT`, `SESSION_TIMEOUT`, `ACCESS_DENIED`, `VIEW_RME`, `RED_FLAG_ACK`, `DATA_EXPORTED`, `PASSWORD_RESET`. Event trigger: `INSERT`, `UPDATE`, `DELETE` seluruh tabel pada TSD 5.4 dengan nilai lama dan baru. Baris audit tidak pernah dihapus atau diubah | 

### 6.3 Audit Log Schema

| Kolom | Tipe Data | Null? | Keterangan | 
| ----- | ----- | ----- | ----- | 
| `log_id` | `BIGINT IDENTITY(1,1)` | NOT NULL | PRIMARY KEY (urutan kronologis) | 
| `user_id` | `UNIQUEIDENTIFIER` | NULL | `FK -> users(user_id) ON DELETE SET NULL` | 
| `user_ref` | `NVARCHAR(50)` | NULL | snapshot username saat aksi | 
| `aksi` | `VARCHAR(40)` | NOT NULL | `LOGIN_SUCCESS`, `LOGIN_FAILED`, `VIEW_RME`, `INSERT`, `UPDATE`, `DELETE`, `DATA_EXPORTED`, ... | 
| `entitas` | `VARCHAR(40)` | NULL | nama tabel terdampak | 
| `entitas_id` | `VARCHAR(40)` | NULL | PK baris terdampak | 
| `nilai_lama` | `NVARCHAR(MAX)` | NULL | JSON; CHECK ISJSON | 
| `nilai_baru` | `NVARCHAR(MAX)` | NULL | JSON; CHECK ISJSON | 
| `ip_address` | `VARCHAR(45)` | NULL | IPv4/IPv6 | 
| `created_at` | `DATETIME2` | NOT NULL |  | 

### 6.4 Cakupan Audit Perubahan Data

| Kategori Aksi | Sumber | Contoh Entitas / Aksi | Fungsi FSD | 
| ----- | ----- | ----- | ----- | 
| Autentikasi | Middleware | `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `SESSION_TIMEOUT` | 2.1, 2.2, 2.3 | 
| Akses data medis | Middleware | `VIEW_RME`, `RED_FLAG_ACK`, `DATA_EXPORTED` | 2.8, 2.10, 2.11, 2.16 | 
| Perubahan data bisnis | Trigger | `pasien`, `reservasi`, `kunjungan`, `resep_item`, `alergi_kondisi` | 2.5-2.10 | 
| Perubahan keuangan | Trigger | `tagihan`, `tagihan_rincian`, `pembayaran` | 2.9, 2.12 | 
| Perubahan stok & harga | Trigger | `item_inventaris`, `riwayat_stok`, `riwayat_harga` | 2.14, 2.15 | 
| Perubahan konten & akun | Trigger | `konten_publik`, `users`, `sesi_praktik`, `layanan` | 2.1, 2.3, 2.7, 2.17 | 

### 6.5 Security Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| SEC-01 | Seluruh komunikasi klien-server memakai TLS minimal 1.3 | NFR-008 | 
| SEC-02 | `JWT_SECRET` minimal 256 bit, disimpan di `.env`, tidak boleh ada di kode atau repositori | Security | 
| SEC-03 | Kata sandi hanya disimpan sebagai hash bcrypt cost $\ge 12$ | NFR-006 | 
| SEC-04 | Pemeriksaan peran wajib di sisi API pada setiap endpoint protected | FR-048 | 
| SEC-05 | Setiap login, akses RME, ekspor data, dan perubahan data wajib tercatat di `audit_logs` | DR-008, NFR-007 | 
| SEC-06 | Akun aplikasi database tidak memiliki hak `UPDATE`/`DELETE` pada `audit_logs` | DR-008 | 
| SEC-07 | Pesan error login dan reset kata sandi bersifat generik agar tidak membocorkan keberadaan akun | FSD Bagian 6 | 

## TSD Bagian 7 Performance & Scalability

### 7.1 Response Time Targets

| Tipe Operasi | Contoh Endpoint | Target Waktu | Prioritas | 
| ----- | ----- | ----- | ----- | 
| Auth (login/logout) | `POST /api/v1/auth/login` | $\le 1000\text{ ms}$ | Tinggi | 
| CRUD standar | `POST /api/v1/pasien/walk-in`, `PATCH /api/v1/inventaris/{id}` | $\le 500\text{ ms}$ | Tinggi | 
| Pencarian pasien | `POST /api/v1/pasien/list` | $\le 2000\text{ ms}$ pada P95 (NFR-001: $< 20\text{ detik}$) | Tinggi | 
| Transaksi atomik (SP) | `POST /api/v1/public/reservasi`, `POST /api/v1/pasien/{id}/kunjungan` | $\le 800\text{ ms}$ | Tinggi | 
| Halaman publik | `POST /api/v1/public/konten/list` + aset statis | $\le 5\text{ detik}$ termuat penuh (4G/LTE) | Menengah | 
| Laporan / agregasi | `POST /api/v1/laporan/*` | $\le 2000\text{ ms}$ | Rendah | 
| Ekspor PDF/Excel | `POST /api/v1/laporan/export`, `POST /api/v1/pasien/{id}/rme/export` | $\le 5000\text{ ms}$ | Rendah | 

### 7.2 Pagination Strategy

* Semua endpoint daftar WAJIB memakai pagination

* Default 15 item per halaman, maksimum 100

* Parameter pada body: `{ page: 1, per_page: 15 }`

* Respons menyertakan meta `{ current_page, per_page, total, last_page }`

### 7.3 Performance Constraints

| ID | Constraint | Referensi | 
| ----- | ----- | ----- | 
| PERF-01 | Sistem melayani minimal 2 pengguna internal serentak tanpa penurunan respons signifikan; pengujian beban memakai 10 pengguna virtual | NFR-002 | 
| PERF-02 | Setiap kolom pencarian dan filter utama memiliki indeks sesuai TSD 4.4 | NFR-001, NFR-013 | 
| PERF-03 | Query laporan membaca dari view teragregasi dan tidak melakukan pemindaian penuh tabel `audit_logs` tanpa filter waktu | FSD-2.16, 2.19 | 
| PERF-04 | Ketersediaan minimal 99% pada jam operasional praktik | NFR-004 | 
| PERF-05 | Notifikasi dikirim asinkron sehingga tidak menambah waktu respons transaksi utama | FSD-2.18 | 

## Lampiran A FSD $\rightarrow$ TSD Traceability Matrix

| FSD | Fungsi | Endpoint (TSD 3) | Tabel (TSD 4) | SP/Function / View (TSD 5) | Status | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| FSD-2.1 | Login & Verifikasi Kredensial | `POST /auth/login` | `users`, `audit_logs` | trigger audit | Complete | 
| FSD-2.2 | Logout & Auto-Logout Sesi | `POST /auth/logout`<br>`POST /auth/refresh` | `audit_logs` | trigger audit | Complete | 
| FSD-2.3 | Reset Kata Sandi via Nomor Telepon | `POST /auth/reset/request`<br>`POST /auth/reset/verify` | `users`, `otp_reset`, `log_notifikasi`, `audit_logs` | trigger audit | Complete | 
| FSD-2.4 | Lihat Halaman Publik (Profil & Branding) | `POST /public/konten/list`<br>`POST /public/layanan/list` | `konten_publik`, `layanan` | trigger audit | Complete | 
| FSD-2.5 | Reservasi Kunjungan Online | `POST /public/layanan/list`<br>`POST /public/sesi/list`<br>`POST /public/pasien/cek`<br>`POST /public/reservasi` | `pasien`, `reservasi`, `sesi_praktik`, `layanan`, `log_notifikasi`, `audit_logs` | `sp_buat_reservasi`, `fn_hitung_estimasi_jam` | Complete | 
| FSD-2.6 | Pendaftaran Pasien Walk-in oleh Admin | `POST /pasien/identitas/list`<br>`POST /pasien/walk-in` | `pasien`, `reservasi`, `sesi_praktik`, `layanan`, `audit_logs` | `sp_buat_reservasi`, `fn_hitung_estimasi_jam` | Complete | 
| FSD-2.7 | Kelola Reservasi, Antrean & Kuota Sesi | `POST /reservasi/list`<br>`PATCH /reservasi/{id}/jadwal`<br>`PATCH /reservasi/{id}/batal`<br>`POST /sesi/list`<br>`POST /sesi`<br>`PATCH /sesi/{id}` | `reservasi`, `sesi_praktik`, `log_notifikasi`, `audit_logs` | `v_antrean_harian`, `sp_reschedule_reservasi`, `fn_hitung_estimasi_jam` | Complete | 
| FSD-2.8 | Cari Riwayat & Buka Profil Pasien | `POST /pasien/list`<br>`POST /pasien/{id}/rme/detail` | `pasien`, `kunjungan`, `alergi_kondisi`, `audit_logs` | trigger audit | Complete | 
| FSD-2.9 | Pemeriksaan & Pencatatan Rekam Medis | `PATCH /reservasi/{id}/status`<br>`POST /pasien/{id}/kunjungan`<br>`PATCH /kunjungan/{id}/catatan` | `kunjungan`, `resep_item`, `item_inventaris`, `riwayat_stok`, `tagihan`, `tagihan_rincian`, `reservasi`, `alergi_kondisi`, `riwayat_harga`, `layanan`, `audit_logs` | `sp_simpan_kunjungan`, `fn_cek_alergi`, `fn_harga_berlaku` | Complete | 
| FSD-2.10 | Penanganan Peringatan Keselamatan Pasien (Red-Flag) | `POST /pasien/{id}/rme/detail`<br>`POST /pasien/{id}/alergi`<br>`PATCH /alergi/{id}`<br>`POST /pasien/{id}/red-flag/konfirmasi`<br>`POST /pasien/{id}/kunjungan` | `alergi_kondisi`, `resep_item`, `item_inventaris`, `audit_logs` | `sp_simpan_kunjungan`, `fn_cek_alergi`, `fn_harga_berlaku` | Complete | 
| FSD-2.11 | Cetak / Unduh Ringkasan Rekam Medis (PDF) | `POST /pasien/{id}/rme/export` | `pasien`, `kunjungan`, `alergi_kondisi`, `audit_logs` | trigger audit | Complete | 
| FSD-2.12 | Catat Pembayaran Kunjungan & Tagihan | `POST /kunjungan/{id}/tagihan/detail`<br>`POST /tagihan/{id}/pembayaran`<br>`POST /tagihan/list` | `tagihan`, `tagihan_rincian`, `pembayaran`, `kunjungan`, `audit_logs` | `sp_catat_pembayaran`, `v_tagihan_belum_lunas` | Complete | 
| FSD-2.13 | Rekap Pendapatan Harian & Bulanan | `POST /keuangan/rekap/list` | `pembayaran`, `tagihan` | `v_rekap_pendapatan` | Complete | 
| FSD-2.14 | Kelola Stok Obat & Produk Kesehatan | `POST /inventaris/list`<br>`POST /inventaris`<br>`PATCH /inventaris/{id}`<br>`POST /inventaris/{id}/restock`<br>`POST /inventaris/{id}/riwayat/list` | `item_inventaris`, `riwayat_stok`, `audit_logs` | `v_inventaris_status`, `fn_status_stok`, `sp_restock_item` | Complete | 
| FSD-2.15 | Kelola Harga & Riwayat Harga Obat, Produk, Layanan | `POST /harga/list`<br>`PUT /harga/{ref_tipe}/{ref_id}`<br>`POST /harga/{ref_tipe}/{ref_id}/riwayat/list` | `riwayat_harga`, `item_inventaris`, `layanan`, `audit_logs` | `v_harga_berlaku`, `fn_harga_berlaku`, `sp_ubah_harga` | Complete | 
| FSD-2.16 | Tinjau Laporan Operasional & Analisis Efek Harga | `POST /laporan/ringkasan/list`<br>`POST /laporan/tren-layanan/list`<br>`POST /laporan/jam-tersibuk/list`<br>`POST /laporan/perbandingan/list`<br>`POST /laporan/export` | `kunjungan`, `reservasi`, `pembayaran`, `tagihan_rincian`, `riwayat_harga`, `audit_logs` | `v_rekap_kunjungan_harian`, `v_tren_layanan`, `v_jam_tersibuk`, `v_penjualan_item_periode` | Complete | 
| FSD-2.17 | Kelola Galeri & Testimoni Halaman Publik | `POST /konten/list`<br>`POST /konten`<br>`PATCH /konten/{id}`<br>`DELETE /konten/{id}` | `konten_publik`, `audit_logs` | trigger audit | Complete | 
| FSD-2.18 | Notifikasi & Pengingat Otomatis | `POST /notifikasi/log/list`<br>`POST /notifikasi/{id}/kirim-ulang` | `log_notifikasi`, `reservasi`, `item_inventaris`, `users`, `audit_logs` | trigger audit | Complete | 
| FSD-2.19 | Lihat Audit Log Perubahan & Akses Data | `POST /audit-logs/list` | `audit_logs` | `v_audit_log_detail` | Complete | 

## Lampiran B Variabel Lingkungan (`.env`)

| Variabel | Nilai Contoh | Keterangan | 
| ----- | ----- | ----- | 
| `NODE_ENV` | `production` | Mode aplikasi | 
| `PORT` | `3000` | Port Express | 
| `TZ` | `Asia/Jakarta` | Zona waktu WIB | 
| `DB_HOST` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `[diisi tim]` | Koneksi SQL Server | 
| `JWT_SECRET` | `[acak >= 256 bit]` | Kunci penandatangan JWT | 
| `JWT_EXPIRES_IN` | `1800` | Detik; sesuai FR-047 | 
| `MAX_FAILED_LOGIN` | `5` | FR-046 | 
| `LOCKOUT_DURATION` | `900` | Detik (15 menit); FR-046 | 
| `OTP_TTL` | `600` | Detik (10 menit) | 
| `RATE_LIMIT_PUBLIC` | `10` | Request per menit per IP | 
| `WA_API_URL` / `WA_API_TOKEN` | `[diisi tim]` | Gateway pesan pihak ketiga | 
| `CRON_REMINDER_H1` | `0 8 * * *` | Pengingat H-1 pukul 08:00 | 
| `CRON_INVENTORY_WEEKLY` | `0 7 * * 1` | Notifikasi inventaris Senin 07:00 | 

## Glossarium

| Istilah | Definisi | 
| ----- | ----- | 
| TSD | Technical Specification Document bagaimana sistem dibangun secara teknis | 
| SP | Stored Procedure: logika basis data tersimpan | 
| JWT | JSON Web Token: token autentikasi stateless | 
| RBAC | Role-Based Access Control | 
| bcrypt | Algoritma hashing kata sandi adaptif; cost $12 = 2^{12}$ iterasi | 
| `SESSION_CONTEXT` | Fitur SQL Server untuk membawa `user_id` dan IP ke trigger audit | 
| Append-only | Data hanya boleh ditambah, tidak boleh diubah atau dihapus | 
| Soft delete | Penonaktifan data (`is_active`/`is_published` $= 0$) tanpa penghapusan fisik | 
| Filtered index | Indeks SQL Server yang hanya mencakup baris sesuai kondisi | 
| ERD | Entity Relationship Diagram | 
