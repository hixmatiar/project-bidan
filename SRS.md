# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## Dokumen Spesifikasi Kebutuhan Perangkat Lunak
### Sistem Digitalisasi Praktik Mandiri Bidan

**Versi 1.0**

*mangesthi luhur ambangun nagara*

**Disusun oleh:**
Tanpa Ampun - Kelompok 01

**Daftar anggota:**
* Muhammad Dzikri Reyfandy
* Muhamamd Ghazy Hikmatiar
* Muhammad Naufal Hafizh Fauzia Putra
* Rasya Pradipta Efendi

**Tanggal:**
24 September 2026

---

## Riwayat Revisi Dokumen

| Versi | Tanggal | Disusun Oleh | Deskripsi Perubahan |
| :--- | :--- | :--- | :--- |
| 1.0 | 24/9/2026 | Tanpa Ampun - Kelompok 01 | Draf lengkap dokumen, diturunkan dan diperluas dari BRD versi 1.0, mencakup deskripsi use case, kebutuhan fungsional rinci, kebutuhan non-fungsional, serta matriks traceability |

## Lembar Persetujuan

| Peran | Nama | Tanda Tangan | Tanggal |
| :--- | :--- | :--- | :--- |
| Project Leader & UI/UX | Muhammad Dzikri Reyfandy | | 24/9/2026 |
| Frontend Developer | Muhamamd Ghazy Hikmatiar | | 24/9/2026 |
| Frontend Developer | Muhammad Naufal Hafizh Fauzia Putra | | 24/9/2026 |
| Backend Developer | Rasya Pradipta Effendi | | 24/9/2026 |
| Pemilik Klinik | Ria Indrasti J. S.keb | | 24/9/2026 |
| Dosen | Bambang Widoyono S.T., M.I.T. | | 24/9/2026 |

---

## Daftar Isi

* Riwayat Revisi Dokumen ....................................................................................................... 2
* Lembar Persetujuan ............................................................................................................. 2
* Daftar Isi .............................................................................................................................. 3
* 1. Pendahuluan ..................................................................................................................... 5
  * 1.1 Tujuan (Purpose) .......................................................................................................... 5
  * 1.2 Ruang Lingkup (Scope) ................................................................................................. 5
  * 1.3 Definisi, Akronim, dan Singkatan ................................................................................ 6
  * 1.4 Referensi ...................................................................................................................... 7
  * 1.5 Gambaran Umum Dokumen (Overview) ...................................................................... 7
* 2. Deskripsi Umum (Overall Description) ............................................................................. 7
  * 2.1 Perspektif Produk (Product Perspective) ....................................................................... 7
    * 2.1.1 Antarmuka Sistem (System Interfaces) .................................................................. 8
    * 2.1.2 Antarmuka Pengguna (User Interfaces) ................................................................ 8
    * 2.1.3 Antarmuka Perangkat Keras (Hardware Interfaces) .............................................. 8
    * 2.1.4 Antarmuka Perangkat Lunak (Software Interfaces) ............................................... 8
    * 2.1.5 Antarmuka Komunikasi (Communications Interfaces) ............................................. 9
    * 2.1.6 Batasan Memori (Memory Constraints) ................................................................. 9
    * 2.1.7 Operasi (Operations) ............................................................................................. 9
  * 2.2 Fungsional Produk (Product Functions) ........................................................................ 9
  * 2.3 Karakteristik Pengguna (User Characteristics) .......................................................... 10
  * 2.4 Batasan (Constraints) ................................................................................................. 10
  * 2.5 Asumsi dan Ketergantungan (Assumptions and Dependencies) ................................. 11
  * 2.6 Pembagian Kebutuhan (Apportioning of Requirements) ............................................. 11
* 3. Kebutuhan Spesifik (Specific Requirements) ................................................................... 11
  * 3.1 Antarmuka Eksternal (External Interface Requirements) ............................................ 11
  * 3.2 Kebutuhan Fungsional (Functional Requirements) ..................................................... 12
    * 3.2.1 Deskripsi Use Case (Use Case Description) ........................................................ 12
    * 3.2.2 Modul Pendaftaran & Antrean (Aktor: Pasien, Admin) ........................................ 16
    * 3.2.3 Modul Rekam Medis Elektronik / RME (Aktor: Bidan) ...................................... 17
    * 3.2.4 Modul Keselamatan Pasien / Red-Flag (Aktor: Bidan, Sistem) ........................... 18
    * 3.2.5 Modul Keuangan & Penagihan (Aktor: Admin) .................................................... 19
    * 3.2.6 Modul Manajemen Inventaris Obat & Produk Kesehatan (Aktor: Admin dan Bidan) ................................................................................................................... 20
    * 3.2.7 Modul Dashboard & Laporan Operasional (Aktor: Bidan/Pemilik Praktik) .......... 20
    * 3.2.8 Modul Halaman Publik & Branding (Aktor: Pengunjung/Calon Pasien) ............... 21
    * 3.2.9 Modul Autentikasi & Otorisasi (Aktor: Bidan, Admin) ....................................... 21
    * 3.2.10 Modul Notifikasi & Pengingat (Aktor: Sistem, Pasien, Admin) ......................... 22
  * 3.3 Kebutuhan Non Fungsional (Non Functional Requirements) ...................................... 22
    * 3.3.1 Kinerja (Performance) ......................................................................................... 22
    * 3.3.2 Ketersediaan dan keandalan (Availbility & Relibility) ......................................... 23
    * 3.3.3 Keamanan (Security) ............................................................................................ 23
    * 3.3.4 Usabilitas (Usability) ............................................................................................ 23
    * 3.3.5 Kompatibilitas dan Skalabilitas (Compatibility & Scalability) ............................. 24
  * 3.4 Kebutuhan Data (Data Requirements) ......................................................................... 24
  * 3.5 Batasan Perancangan (Design Constraints) .................................................................. 25
  * 3.6 Atribut Sistem Perangkat Lunak (Software System Attributes) ................................. 25
    * 3.6.1 Keandalan (Reliability) ......................................................................................... 25
    * 3.6.2 Ketersediaan (Availability) ................................................................................... 25
    * 3.6.3 Keamanan (Security) ............................................................................................ 25
    * 3.6.4 Kemudahan Pemeliharaan (Maintainability) ........................................................ 26
    * 3.6.5 Portabilitas (Portability) ....................................................................................... 26
  * 3.7 Kreteria Penerimaan (Acceptace Creteria) ................................................................. 26
  * 3.8 Matriks Traceability Kebutuhan (Requirement Traceability Matrix) .......................... 27
* 4. Informasi Pendukung dan Lampiran (Supporting Information) ....................................... 28
  * Lampiran A: Glosarium Tambahan ................................................................................... 28

---

## 1. Pendahuluan

### 1.1 Tujuan (Purpose)
Tujuan dokumen ini adalah untuk mendefinisikan kebutuhan perangkat lunak Sistem Digitalisasi Praktik Mandiri Bidan Ria Indrasti J., S.Keb secara rinci, presisi, dan dapat diverifikasi, sebagai penerjemahan dari kebutuhan bisnis yang telah disepakati pada Business Requirements Document (BRD) versi 1.0. SRS ini menjembatani kesenjangan interpretasi antara bahasa bisnis yang digunakan pemilik praktik dengan perilaku perangkat lunak yang presisi dan dapat diuji, sehingga tim pengembang, penguji, dan pemilik produk memiliki satu acuan tunggal yang sama mengenai apa yang harus dibangun.

Dokumen ini ditujukan bagi empat kelompok pembaca utama:
1. Tim pengembang (Kelompok Tanpa Ampun) sebagai dasar perancangan basis data, arsitektur sistem, dan implementasi
2. Dosen pengampu mata kuliah Rekayasa Sistem Informasi sebagai dasar penilaian kelayakan akademik pada tahap Software Requirements Specification
3. Pemilik praktik (Bdn. Ria Indrasti J., S.Keb) sebagai pihak yang memastikan sistem yang dibangun benar-benar merepresentasikan kebutuhan operasional praktiknya

### 1.2 Ruang Lingkup (Scope)
Perangkat lunak yang dispesifikasikan dalam dokumen ini bernama Sistem Digitalisasi Praktik Mandiri Bidan, sebuah aplikasi berbasis web yang digunakan oleh Praktik Mandiri Bidan Ria Indrasti J., S.Keb untuk mengelola seluruh proses operasional harian, mulai dari pasien mendaftar hingga laporan keuangan tersusun.

Secara garis besar, sistem akan mencakup sembilan kemampuan utama berikut:
1. Pendaftaran pasien dan reservasi kunjungan dengan estimasi jam kedatangan, agar pasien tidak perlu menunggu lama tanpa kepastian di ruang tunggu.
2. Rekam Medis Elektronik (RME) yang mencatat profil pasien, riwayat kunjungan, anamnesa, diagnosis, tindakan, dan resep secara terpusat dan mudah ditelusuri.
3. Penanda keselamatan pasien otomatis yang menampilkan informasi riwayat alergi obat maupun kondisi kehamilan berisiko tinggi saat profil pasien dibuka.
4. Modul keuangan dan penagihan yang menghitung tagihan kunjungan secara otomatis serta merekap pendapatan harian dan bulanan.
5. Manajemen inventaris obat-obatan dan produk kesehatan yang memantau jumlah stok dan tanggal kedaluwarsa secara real-time.
6. Dashboard dan laporan operasional yang menyajikan tren kunjungan, jam tersibuk, dan performa praktik dalam bentuk visual yang mudah dipahami.
7. Halaman publik yang menampilkan profil dan branding praktik sebagai etalase digital bagi calon pasien baru.
8. Modul autentikasi dan otorisasi yang membatasi akses data sensitif (rekam medis) hanya kepada pengguna internal yang berwenang.
9. Modul notifikasi dan pengingat otomatis yang mengurangi ketergantungan pada komunikasi manual melalui WhatsApp pribadi staf.

Sistem ini tidak mencakup integrasi dengan BPJS Kesehatan untuk proses klaim dan verifikasi (karena memerlukan akses khusus dari pihak BPJS yang berada di luar kendali proyek akademik ini), manajemen rantai pasok ke distributor obat, integrasi langsung dengan perangkat medis seperti alat pemeriksaan otomatis (mis. Doppler digital atau alat laboratorium yang memerlukan driver dan protokol komunikasi khusus), serta manajemen aset non-medis milik praktik (mis. inventaris meja, kursi, atau peralatan kantor) yang tidak berkaitan langsung dengan pelayanan klinis pasien.

### 1.3 Definisi, Akronim, dan Singkatan

| Istilah/Akronim | Definisi |
| :--- | :--- |
| BRD | Business Requirements Document: dokumen kebutuhan bisnis yang menjadi rujukan utama penyusunan SRS ini |
| SRS | Software Requirements Specification, dokumen ini sendiri |
| RME/EMR | Rekam Medis Elektronik / Electronic Medical Record, catatan digital riwayat kesehatan pasien |
| Anamnesa | Proses wawancara medis untuk menggali keluhan dan riwayat kesehatan pasien sebelum pemeriksaan fisik dilakukan |
| NIK | Nomor Induk Kependudukan, digunakan sebagai pengenal unik pasien |
| FR | Functional Requirement / Kebutuhan Fungsional: kemampuan yang harus disediakan sistem |
| NFR | Non-Functional Requirement / Kebutuhan Non-Fungsional: kualitas dan batasan yang harus dipenuhi sistem |
| DR | Data Requirement / Kebutuhan Data: informasi yang wajib disimpan, divalidasi, atau dilindungi sistem |
| UC | Use Case: gambaran interaksi antara aktor dan sistem untuk mencapai suatu tujuan tertentu |
| Restock | Proses penambahan jumlah stok suatu item obat/produk kesehatan yang tercatat dalam sistem inventaris |
| Uptime | Persentase waktu sistem dapat diakses dan berfungsi normal dalam suatu periode operasional |
| Auto-logout | Mekanisme keamanan yang mengakhiri sesi login pengguna secara otomatis setelah periode tidak aktif tertentu |
| Audit Trail | Log/jejak digital yang mencatat siapa mengakses atau mengubah data apa dan kapan, untuk keperluan keamanan dan akuntabilitas |
| UU PDP | Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| RTM | Requirement Traceability Matrix tabel yang memetakan keterkaitan antara kebutuhan bisnis, kebutuhan perangkat lunak, dan bukti verifikasinya |

### 1.4 Referensi
1. Business Requirements Document (BRD) Sistem Digitalisasi Praktik Mandiri Bidan, Versi 1.0, 11 September 2026, Kelompok Tanpa Ampun – Kelompok 01.
2. IEEE Std 830-1998 (R2009), IEEE Recommended Practice for Software Requirements Specifications, IEEE Computer Society, ISBN 0-7381-0332-2.
3. ISO/IEC/IEEE 29148:2011, Systems and Software Engineering Life Cycle Processes - Requirements Engineering.
4. Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, sebagai acuan kebutuhan keamanan dan privasi data kesehatan pasien.
5. Materi perkuliahan Rekayasa Sistem Informasi (RSI), Bambang Widoyono, S.T., M.I.T., Fakultas Teknologi Informasi dan Sains Data, Universitas Sebelas Maret, khususnya modul Software Requirements Specification.

### 1.5 Gambaran Umum Dokumen (Overview)
Dokumen ini disusun dalam empat bagian utama. Bagian 2 (Deskripsi Umum) memperkenalkan konteks sistem secara menyeluruh sebelum pembaca masuk ke kebutuhan rinci, mencakup perspektif produk, antarmuka pada sistem, fungsi utama, karakteristik pengguna, batasan, asumsi, dan kebutuhan yang sengaja ditunda ke versi mendatang. Bagian 3 (Kebutuhan Spesifik) merupakan bagian inti dari dokumen ini: dimulai dengan deskripsi use case untuk menggambarkan alur interaksi utama, dilanjutkan dengan kebutuhan antarmuka eksternal, kebutuhan fungsional yang dikelompokkan per modul, kebutuhan non-fungsional yang terukur, kebutuhan data, batasan perancangan, atribut kualitas perangkat lunak, contoh kriteria penerimaan, hingga matriks traceability yang menghubungkan kembali setiap kebutuhan perangkat lunak ke kebutuhan bisnis asalnya pada BRD. Bagian 4 memuat informasi pendukung berupa lampiran diagram dan glosarium tambahan.

---

## 2. Deskripsi Umum (Overall Description)

### 2.1 Perspektif Produk (Product Perspective)
Sistem ini merupakan sistem yang berdiri sendiri, dikembangkan khusus untuk mendukung operasional harian Praktik Mandiri Bidan Ria Indrasti J., S.Keb yang saat ini belum memiliki sistem informasi digital apa pun. Sistem tidak menggantikan atau terhubung dengan sistem informasi rumah sakit (SIMRS), sistem BPJS, maupun sistem apotek eksternal pada versi ini. Satu-satunya antarmuka keluar (outbound) yang dibutuhkan adalah ke layanan pengiriman pesan pihak ketiga untuk kebutuhan notifikasi dan pengingat kepada pasien.

#### 2.1.1 Antarmuka Sistem (System Interfaces)
Sistem harus berinteraksi dengan layanan pengirim pesan pihak ketiga untuk mengirimkan notifikasi pengingat jadwal kontrol kepada pasien.

| Interface | Source | Information | Purpose |
| :--- | :--- | :--- | :--- |
| Notification | Layanan pengirim pesan pihak ketiga | Nomor telepon pasien, isi pesan pengingat kontrol | Mengirim pengingat jadwal kontrol secara otomatis |

#### 2.1.2 Antarmuka Pengguna (User Interfaces)
Secara umum, sistem menyediakan dua kelompok antarmuka, yakni:
1. Halaman publik yang menampilkan profil praktik, daftar layanan, dan formulir reservasi bagi calon pasien, disusun dengan tata letak sederhana dan bahasa yang mudah dipahami. Halaman publik juga digunakan sebagai branding dari klinik tersebut.
2. Dashboard internal berbasis web bagi bidan dan admin, disusun dalam bentuk menu navigasi per modul (Pendaftaran, Rekam Medis, Inventaris, Keuangan, Laporan) agar pengguna dapat berpindah antarfungsi tanpa kebingungan. Antarmuka formulir (pendaftaran, pemeriksaan digital) harus menampilkan tanda yang jelas untuk field wajib dan pesan kesalahan yang spesifik ketika validasi gagal, bukan pesan generik.

#### 2.1.3 Antarmuka Perangkat Keras (Hardware Interfaces)
Sistem dijalankan pada komputer/laptop dengan koneksi internet pada meja pendaftaran dan ruang periksa dan tidak ada kebutuhan integrasi dengan perangkat medis khusus. Kami menggunakan server eksternal untuk penyimpanan data pada sistem informasi klinik.

#### 2.1.4 Antarmuka Perangkat Lunak (Software Interfaces)
Sistem dapat diakses melalui web browser modern (Google Chrome, Mozilla Firefox, Microsoft Edge, atau Safari versi dua tahun terakhir) tanpa memerlukan instalasi aplikasi tambahan di perangkat pengguna. Sistem akan terhubung dengan database menggunakan SQL Server 2025. Sistem menggunakan framework Vite dengan React JS sebagai frontend dan Express JS sebagai backendnya. Sistem operasi yang digunakan pada sistem informasi pada project ini yakni Windows.

#### 2.1.5 Antarmuka Komunikasi (Communications Interfaces)
Sistem informasi menerapkan arsitektur berbasis cloud, dimana seluruh pertukaran data dilakukan melalui jaringan internet secara terenkripsi. Seluruh komunikasi data menggunakan protokol HTTPS dengan standar enkripsi TLS versi 1.3. sistem informasi tidak terhubung langsung dengan database, melainkan dijembatani oleh RESTful Web API menggunakan format JSON.

#### 2.1.6 Batasan Memori (Memory Constraints)
1. **Batasan Memori Sisi Cloud Server**
   Komponen utama server utama membutuhkan alokasi memori minimal sebesar 4 GB untuk melayani secara responsif. Konfigurasi maximum SQL Server harus dibatasi sebesar 70-80% dari total memori server untuk menyisakan ruang memori bagi sistem operasi. Server harus mampu memiliki penyimpanan minimal 20 GB untuk menampung OS, sistem informasi dan database.
2. **Batasan Memori Sisi Stakeholder**
   Dari segi klinik, komputer pengguna (bidan dan admin) yang mengakses sistem informasi untuk tidak mengonsumsi memori lebih besar dari 1 GB per sesi aktif. Perangkat komputer di klinik juga minimal memiliki kapasitas memori sebesar 4 GB dengan sistem operasi Windows/
3. **Batasan Memori Proses Backup**
   Pada proses backup harian yang menggunakan fitur compression pada sql server akan membutuhkan lonjakan memori jangka pendek sebesar 5-10% diatas penggunaan normal, sehingga sistem harus memastikan alokasi memori tersedia selama proses backup.

#### 2.1.7 Operasi (Operations)
Sistem harus melakukan pencadangan (backup) data secara berkala untuk mengurangi risiko kehilangan data rekam medis dan transaksi keuangan. Proses pencadangan akan menggunakan strategi full recovery model, dimana dilakukan full backup (1 kali sehari) dan transaction log (30 menit sekali).

### 2.2 Fungsional Produk (Product Functions)
1. Pendaftaran dan reservasi, memungkinkan pasien baru maupun lama mendaftar dan memesan jadwal kunjungan tanpa harus datang langsung terlebih dahulu.
2. Pencatatan rekam medis, memungkinkan bidan mencatat dan menelusuri riwayat kesehatan pasien secara digital, menggantikan kartu kertas.
3. Penampilan keselamatan pasien, secara otomatis mengingatkan bidan akan riwayat alergi atau kondisi berisiko pasien sebelum tindakan dilakukan.
4. Penghitungan tagihan, menghitung biaya kunjungan secara otomatis berdasarkan jasa dan obat/produk yang digunakan.
5. Pemantauan stok, melacak jumlah dan masa berlaku obat serta produk kesehatan agar tidak habis atau kedaluwarsa tanpa disadari.
6. Pelaporan operasional, menyajikan gambaran performa praktik (jumlah kunjungan, pendapatan, tren layanan) dalam bentuk visual.
7. Etalase digital, menampilkan profil dan layanan praktik kepada calon pasien baru melalui halaman publik.
8. Keamanan akses, memastikan hanya pengguna berwenang yang dapat melihat atau mengubah data sensitif seperti rekam medis.
9. Pengingat otomatis, mengurangi kelalaian jadwal dengan mengirimkan notifikasi kepada pasien maupun staf.

### 2.3 Karakteristik Pengguna (User Characteristics)

| Kelas Pengguna | Karakteristik | Implikasi terhadap Kebutuhan |
| :--- | :--- | :--- |
| Bidan / Pemilik Praktik | Memahami proses klinis kebidanan secara mendalam; kemampuan teknologi dasar hingga menengah; menggunakan sistem intensif setiap hari kerja | Antarmuka RME dan laporan harus efisien untuk penggunaan berulang, tanpa memerlukan pelatihan teknis mendalam |
| Admin/Staf Pendaftaran | Kemampuan teknologi dasar, terbiasa menggunakan aplikasi pesan instan dan aplikasi berbasis web sederhana; menjadi pengguna utama modul pendaftaran, antrean, penagihan, dan inventaris | Alur input data (pendaftaran, pembayaran, stok) harus sederhana dan meminimalkan jumlah langkah/klik |
| Pasien / Calon Pasien | Latar belakang usia dan kemampuan teknologi sangat beragam, termasuk ibu hamil muda hingga pasien lanjut usia; mayoritas mengakses melalui smartphone pribadi | Halaman publik dan formulir reservasi harus responsif, menggunakan Bahasa Indonesia sederhana, dan mendukung perbesaran ukuran huruf |

### 2.4 Batasan (Constraints)
1. Anggaran proyek sangat terbatas karena merupakan proyek akademik tanpa pendanaan komersial, sehingga teknologi yang dipilih mendahulukan tersedia secara gratis/open-source.
2. Waktu pengembangan dibatasi oleh jadwal mata kuliah Rekayasa Sistem Informasi (16 minggu), sehingga fitur pada versi awal difokuskan pada kebutuhan berprioritas tinggi terlebih dahulu.
3. Sistem harus dapat diakses melalui web browser standar tanpa memerlukan instalasi aplikasi tambahan di sisi pasien, mengingat keberagaman perangkat yang dimiliki pasien.
4. Sebagai sistem yang mengelola data kesehatan, sistem harus memperhatikan prinsip perlindungan data pribadi sesuai UU PDP.
5. Praktik dijalankan oleh sumber daya manusia yang terbatas (bidan dan admin pendukung), sehingga sistem tidak boleh menambah beban administratif yang justru memperlambat pelayanan pasien.

### 2.5 Asumsi dan Ketergantungan (Assumptions and Dependencies)
1. Klinik memiliki perangkat komputer dan koneksi internet yang memadai untuk menjalankan sistem.
2. Stakeholder memahami dan mampu beradaptasi dengan sistem informasi yang dibuat.
3. Tersedianya layanan pihak ketiga yang dapat diakses untuk mengirimkan notifikasi pengingat otomatis.
4. Data yang diisi pasien pada formulir pendaftaran (NIK, nomor telepon) diasumsikan benar dan menjadi tanggung jawab pasien; sistem tidak melakukan verifikasi silang dengan basis data kependudukan resmi pada versi ini
5. Dapat menyediakan server untuk menampung data.

### 2.6 Pembagian Kebutuhan (Apportioning of Requirements)
Kebutuhan berikut diidentifikasi sebagai potensi pengembangan lanjutan dan sengaja ditunda ke versi mendatang, konsisten dengan bagian luar lingkup BRD, mengingat keterbatasan waktu dan biaya pengembangan proyek akademik:
1. Integrasi dengan BPJS kesehatan untuk proses klaim dan verifikasi kepesertaan.
2. Integrasi langsung dengan perangkat medis digital (misalnya alat pemeriksaan otomatis) yang memerlukan driver khusus.
3. Manajemen rantai pasok ke distributor obat serta manajemen aset non-medis.

---

## 3. Kebutuhan Spesifik (Specific Requirements)

### 3.1 Antarmuka Eksternal (External Interface Requirements)

| Antarmuka | Input | Output |
| :--- | :--- | :--- |
| Halaman Login | Username, kata sandi | Sesi pengguna aktif, atau pesan kesalahan autentikasi |
| Formulir Reservasi Publik | Nama, NIK, nomor telepon, layanan yang dipilih, tanggal kunjungan | Nomor antrean, estimasi jam kedatangan, pesan konfirmasi |
| Formulir Pemeriksaan Digital | Keluhan, hasil pemeriksaan fisik, diagnosis, tindakan, resep | Entri rekam medis tersimpan, notifikasi pemberitahuan riwayat sebelumnya (jika berlaku) |
| Dashboard Inventaris | Nama item, kategori, jumlah stok, tanggal kedaluwarsa | Status stok (aman/menipis/mendekati kedaluwarsa), peringatan notifikasi |
| Modul Penagihan | Jenis layanan, obat/produk terpakai, jumlah pembayaran diterima | Total tagihan dan status pembayaran |
| Dashboard Laporan | Rentang tanggal/periode yang dipilih pengguna | Grafik tren kunjungan, grafik jam sibuk, ringkasan pendapatan; opsi unduh PDF/Excel |
| Notifikasi | Nomor telepon tujuan, template pesan, data variabel (nama, nomor antrean, dsb.) | Status pengiriman (terkirim/gagal) yang tercatat pada log notifikasi |

### 3.2 Kebutuhan Fungsional (Functional Requirements)
Kebutuhan fungsional pada bagian ini didahului dengan deskripsi use case untuk menggambarkan konteks interaksi utama antara aktor dan sistem, sebelum dirinci menjadi kebutuhan per modul.

#### 3.2.1 Deskripsi Use Case (Use Case Description)
Tujuh use case berikut merepresentasikan alur interaksi inti yang paling sering terjadi dalam operasional praktik, dan menjadi dasar penurunan kebutuhan fungsional pada Bagian 3.2.2 hingga 3.2.10.

**1. UC-01 Reservasi Kunjungan oleh Pasien**
* **Aktor:** Pasien (calon pasien atau pasien lama)
* **Deskripsi Singkat:**
  Pasien memesan jadwal kunjungan secara online melalui halaman publik tanpa perlu datang langsung atau menghubungi admin melalui telepon.
* **Prakondisi:**
  Halaman publik sistem dapat diakses; sesi praktik untuk tanggal yang dituju masih tersedia.
* **Alur Utama:**
  1. Pasien membuka halaman publik dan memilih menu reservasi.
  2. Pasien memasukkan NIK atau nomor telepon untuk diperiksa sistem sebagai pasien baru atau pasien lama.
  3. Sistem menampilkan formulir reservasi (data pasien terisi otomatis jika pasien lama).
  4. Pasien memilih jenis layanan dan sesi/tanggal kunjungan yang diinginkan.
  5. Sistem memeriksa kuota sesi yang dipilih dan menerbitkan nomor antrean beserta estimasi jam kedatangan.
  6. Sistem mengirimkan pesan konfirmasi reservasi kepada nomor telepon pasien.
* **Alur Alternatif:**
  1. Jika kuota sesi telah penuh, sistem menampilkan pesan "kuota penuh" dan menawarkan pilihan sesi berikutnya (lihat FR-009).
  2. Jika NIK sudah pernah terdaftar dengan data berbeda, sistem meminta konfirmasi pasien sebelum melanjutkan (lihat FR-003).
* **Pascakondisi:**
  Reservasi tersimpan dengan status "menunggu kedatangan", nomor antrean diterbitkan, dan pesan konfirmasi terkirim ke pasien.

**2. UC-02 Pendaftaran Pasien Baru secara Langsung oleh Admin**
* **Aktor:** Admin
* **Deskripsi Singkat:** Admin mendaftarkan pasien yang datang langsung ke praktik tanpa reservasi sebelumnya.
* **Prakondisi:** Admin telah login ke sistem dengan peran yang sesuai.
* **Alur Utama:**
  1. Admin membuka modul Pendaftaran & Antrean dan memilih "Pasien Baru".
  2. Admin mengisi data pasien (nama, NIK, tanggal lahir, alamat, nomor telepon) pada formulir pendaftaran.
  3. Sistem memvalidasi kelengkapan dan format data yang dimasukkan.
  4. Sistem menyimpan data pasien baru dan menerbitkan nomor antrean untuk kunjungan hari itu.
  5. Sistem mencatat metode pendaftaran sebagai "input manual oleh admin".
* **Alur Alternatif:**
  Jika data wajib tidak lengkap atau format tidak valid, sistem menampilkan pesan kesalahan spesifik dan menahan proses penyimpanan hingga data diperbaiki.
* **Pascakondisi:** Data pasien baru tersimpan dalam basis data dan pasien mendapat nomor antrean untuk dilayani pada hari yang sama.

**3. UC-03 Pemeriksaan dan Pencatatan Rekam Medis**
* **Aktor:** Bidan
* **Deskripsi Singkat:**
  Bidan memeriksa pasien sesuai nomor antrean yang dipanggil dan mencatat hasil pemeriksaan ke dalam rekam medis elektronik.
* **Prakondisi:**
  Pasien telah tercatat dalam antrean dan gilirannya telah tiba, bidan telah login ke sistem.
* **Alur Utama:**
  1. Bidan membuka profil pasien yang sedang diperiksa dari daftar antrean berjalan.
  2. Sistem menampilkan riwayat kunjungan sebelumnya beserta pemberitahuan informasi riwayat keluhan apabila pasien memiliki riwayat alergi atau kondisi khusus.
  3. Bidan mengisi formulir pemeriksaan digital: keluhan utama, hasil pemeriksaan fisik, diagnosis, tindakan, dan resep.
  4. Bidan menyimpan formulir pemeriksaan.
  5. Sistem menyimpan data sebagai entri riwayat kunjungan baru dan mengurangi stok obat/produk yang tercatat digunakan.
* **Alur Alternatif:**
  Jika resep yang diinput memuat nama obat yang tercatat sebagai alergi pasien, sistem menampilkan peringatan dan mencegah penyimpanan hingga bidan mengonfirmasi atau mengubah resep (lihat FR-022).
* **Pascakondisi:** Entri rekam medis baru tersimpan dan tertaut pada profil pasien; stok inventaris yang digunakan berkurang secara otomatis.

**4. UC-04 Penanganan Peringatan Keselamatan Pasien**
* **Aktor:** Bidan, Sistem
* **Deskripsi Singkat:**
  Sistem secara proaktif memperingatkan bidan mengenai kondisi khusus pasien sebelum tindakan atau resep diberikan, untuk mencegah kesalahan penanganan.
* **Prakondisi:**
  Profil pasien memiliki data alergi obat atau kondisi khusus yang telah tercatat sebelumnya.
* **Alur Utama:**
  1. Bidan membuka profil pasien yang memiliki catatan.
  2. Sistem menampilkan notifikasi secara mencolok pada bagian atas profil pasien.
  3. Sistem meminta bidan mencentang konfirmasi "sudah membaca peringatan" sebelum dapat melanjutkan ke formulir pemeriksaan.
  4. Bidan melanjutkan pemeriksaan dengan mempertimbangkan kondisi khusus yang diperingatkan.
* **Pascakondisi:**
  Bidan telah terkonfirmasi membaca peringatan sebelum melanjutkan tindakan, mengurangi risiko kesalahan penanganan akibat informasi yang terlewat.

**5. UC-05 Pencatatan Pembayaran Kunjungan**
* **Aktor:** Admin
* **Deskripsi Singkat:**
  Admin mencatat pembayaran pasien setelah pemeriksaan selesai, termasuk kemungkinan pembayaran sebagian (uang muka) untuk tindakan besar seperti persalinan.
* **Prakondisi:**
  Kunjungan pasien telah selesai diperiksa dan tercatat pada rekam medis.
* **Alur Utama:**
  1. Admin membuka modul Keuangan & Penagihan dan memilih kunjungan pasien yang akan ditagih.
  2. Sistem menampilkan rincian tagihan (jasa layanan dan obat/produk terpakai) yang telah dihitung otomatis.
  3. Admin mencatat jumlah pembayaran yang diterima dari pasien dan juga jalur pembayaran apakah mandiri, BPJS, atau asuransi lainnya.
  4. Sistem memperbarui status pembayaran menjadi "lunas" jika jumlah dibayar sama dengan tagihan, atau mencatat sisa tagihan jika pembayaran bersifat sebagian.
* **Alur Alternatif:**
  Jika pasien membayar sebagian (DP) untuk tindakan bernilai besar, sistem mencatat sisa tagihan dan menampilkannya pada daftar "belum lunas" hingga dilunasi (lihat FR-029, FR-030).
* **Pascakondisi:**
  Status pembayaran kunjungan tercatat secara akurat dan tercermin pada rekapitulasi pendapatan harian.

**6. UC-06 Pengelolaan Stok Obat dan Produk Kesehatan**
* **Aktor:** Admin, Bidan
* **Deskripsi Singkat:**
  Admin atau bidan memantau dan memperbarui data stok obat/produk kesehatan agar ketersediaan selalu terpantau.
* **Prakondisi:**
  Item obat/produk telah terdaftar dalam sistem inventaris.
* **Alur Utama:**
  1. Admin/bidan membuka dashboard inventaris.
  2. Sistem menampilkan daftar item beserta status stok (aman/menipis/mendekati kedaluwarsa).
  3. Admin memilih item yang perlu ditambah stoknya dan mencatat jumlah serta tanggal restock.
  4. Sistem memperbarui jumlah stok dan mencatat riwayat penambahan.
* **Alur Alternatif:**
  Jika suatu item digunakan pada kunjungan pasien melebihi stok yang tersedia, sistem menampilkan pesan kesalahan dan mencegah stok bernilai negatif (lihat FR-037).
* **Pascakondisi:**
  Data stok inventaris selalu mencerminkan kondisi terkini, lengkap dengan peringatan otomatis untuk stok menipis atau mendekati kedaluwarsa.

**7. UC-07 Peninjauan Laporan Operasional Praktik**
* **Aktor:** Bidan / Pemilik Praktik
* **Deskripsi Singkat:**
  Pemilik praktik meninjau performa praktik secara berkala untuk mendukung pengambilan keputusan operasional maupun bisnis.
* **Prakondisi:**
  Terdapat data kunjungan dan transaksi yang cukup pada periode yang ingin ditinjau.
* **Alur Utama:**
  1. Pemilik praktik membuka dashboard laporan.
  2. Pemilik praktik memilih rentang periode yang ingin ditinjau (harian/bulanan).
  3. Sistem menampilkan jumlah kunjungan, tren jenis layanan, jam tersibuk, dan ringkasan pendapatan pada periode tersebut.
  4. Pemilik praktik dapat mengunduh laporan dalam format PDF/Excel apabila diperlukan untuk keperluan administratif lain.
* **Pascakondisi:**
  Pemilik praktik memperoleh gambaran performa praktik berbasis data untuk mendukung keputusan operasional.

#### 3.2.2 Modul Pendaftaran & Antrean (Aktor: Pasien, Admin)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-001 | Sistem harus menyediakan formulir pendaftaran pasien baru yang mencakup nama, NIK, tanggal lahir, alamat, dan nomor telepon. | Tinggi |
| FR-002 | Sistem harus menyimpan data pasien baru ke basis data hanya ketika seluruh field wajib (nama, NIK, nomor telepon) terisi dengan valid. | Tinggi |
| FR-003 | Sistem harus menolak pendaftaran ketika NIK yang dimasukkan sudah terdaftar sebelumnya, dan menampilkan data pasien yang sudah ada sebagai konfirmasi kepada pengguna. | Tinggi |
| FR-004 | Sistem harus memungkinkan pasien lama melakukan reservasi kunjungan baru berdasarkan pencarian NIK atau nomor telepon, tanpa mengisi ulang data identitas. | Tinggi |
| FR-005 | Sistem harus menerbitkan nomor antrean unik secara otomatis setiap kali reservasi berhasil disimpan. | Tinggi |
| FR-006 | Sistem harus menghitung dan menampilkan estimasi jam kedatangan kepada pasien berdasarkan jumlah reservasi yang sudah terjadwal lebih dahulu pada sesi yang sama. | Tinggi |
| FR-007 | Sistem harus memungkinkan admin membatalkan atau menjadwalkan ulang reservasi pasien, dan secara otomatis memperbarui nomor antrean pasien lain yang terdampak pada sesi yang sama. | Sedang |
| FR-008 | Sistem harus memvalidasi format nomor telepon pasien (diawali angka 0 atau +62, minimal 10 digit) sebelum data pendaftaran atau reservasi disimpan. | Sedang |
| FR-009 | Sistem harus membatasi jumlah reservasi per sesi sesuai kuota maksimum yang ditetapkan admin untuk sesi tersebut, dan menampilkan pesan "kuota penuh" beserta pilihan sesi berikutnya ketika kuota tercapai. | Sedang |
| FR-010 | Sistem harus mencatat metode pendaftaran (reservasi online melalui halaman publik, atau input manual oleh admin) pada setiap data kunjungan untuk keperluan pelaporan. | Rendah |

#### 3.2.3 Modul Rekam Medis Elektronik / RME (Aktor: Bidan)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-011 | Sistem harus menyimpan profil pasien yang mencakup data identitas, riwayat penyakit, dan riwayat alergi obat. | Tinggi |
| FR-012 | Sistem harus mencatat setiap kunjungan pasien sebagai entri riwayat baru yang tertaut ke profil pasien terkait, tanpa menimpa entri riwayat kunjungan sebelumnya. | Tinggi |
| FR-013 | Sistem harus menyediakan formulir pemeriksaan digital yang mencakup keluhan utama, hasil pemeriksaan fisik, diagnosis, tindakan, dan resep. | Tinggi |
| FR-014 | Sistem harus menyimpan data formulir pemeriksaan digital langsung ke riwayat kunjungan pasien terkait ketika bidan menekan tombol simpan. | Tinggi |
| FR-015 | Sistem harus memungkinkan bidan mencari riwayat pasien berdasarkan nama, NIK, atau tanggal lahir, dan menampilkan hasil pencarian yang sesuai. | Tinggi |
| FR-016 | Sistem harus menampilkan riwayat kunjungan pasien secara kronologis (entri terbaru ditampilkan lebih dulu) ketika profil pasien dibuka. | Sedang |
| FR-017 | Sistem harus memungkinkan bidan melampirkan catatan tambahan bebas teks pada entri kunjungan untuk informasi yang tidak tercakup pada field baku formulir. | Rendah |
| FR-018 | Sistem harus mencegah pengguna berperan Admin mengubah data diagnosis dan resep pada entri rekam medis yang sudah tersimpan. | Tinggi |
| FR-019 | Sistem harus menyediakan fungsi cetak/unduh ringkasan rekam medis pasien dalam format PDF atas permintaan bidan. | Rendah |

#### 3.2.4 Modul Keselamatan Pasien / Red-Flag (Aktor: Bidan, Sistem)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-020 | Sistem harus memungkinkan pencatatan riwayat alergi obat dan kondisi khusus (termasuk kehamilan risiko tinggi) pada profil pasien. | Tinggi |
| FR-021 | Sistem harus menampilkan notifikasi red-flag secara mencolok pada profil pasien setiap kali profil pasien dengan data alergi atau kondisi khusus dibuka. | Tinggi |
| FR-022 | Sistem harus mencegah penyimpanan resep yang memuat nama obat yang tercatat sebagai alergi pasien, dan menampilkan peringatan kepada bidan sebelum resep disimpan. | Tinggi |
| FR-023 | Sistem harus mewajibkan bidan mencentang konfirmasi "sudah membaca peringatan" sebelum dapat melanjutkan pengisian formulir pemeriksaan pada profil pasien yang memiliki red-flag. | Sedang |
| FR-024 | Sistem harus mencatat kondisi kehamilan berisiko sebagai kategori tersendiri yang terpisah dari riwayat alergi obat, agar dapat difilter atau ditinjau secara independen. | Sedang |

#### 3.2.5 Modul Keuangan & Penagihan (Aktor: Admin)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-025 | Sistem harus menghitung total tagihan kunjungan secara otomatis berdasarkan jasa layanan dan obat/produk yang tercatat digunakan pada kunjungan tersebut. | Tinggi |
| FR-026 | Sistem harus mencatat status pembayaran (lunas/belum lunas) untuk setiap kunjungan. | Tinggi |
| FR-027 | Sistem harus menampilkan rekapitulasi pendapatan harian ketika admin membuka menu laporan keuangan. | Sedang |
| FR-028 | Sistem harus menghasilkan rekapitulasi pendapatan bulanan berdasarkan seluruh transaksi berstatus lunas dalam periode yang dipilih. | Sedang |
| FR-029 | Sistem harus memungkinkan admin mencatat pembayaran sebagian (uang muka) untuk kunjungan bernilai besar seperti persalinan, dan menghitung sisa tagihan secara otomatis. | Sedang |
| FR-030 | Sistem harus menampilkan daftar kunjungan berstatus "belum lunas" pada dashboard admin sebagai pengingat penagihan. | Rendah |

#### 3.2.6 Modul Manajemen Inventaris Obat & Produk Kesehatan (Aktor: Admin dan Bidan)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-031 | Sistem harus menyimpan data setiap item obat/produk kesehatan yang mencakup nama, kategori, jumlah stok, dan tanggal kedaluwarsa. | Tinggi |
| FR-032 | Sistem harus mengurangi jumlah stok item secara otomatis ketika item tersebut dicatat digunakan pada suatu kunjungan. | Tinggi |
| FR-033 | Sistem harus menampilkan peringatan pada dashboard ketika jumlah stok suatu item berada di bawah ambang batas minimum yang ditetapkan untuk item tersebut. | Tinggi |
| FR-034 | Sistem harus menampilkan peringatan pada dashboard ketika tanggal kedaluwarsa suatu item berada dalam rentang 3 (tiga) bulan dari tanggal berjalan. | Tinggi |
| FR-035 | Sistem harus memungkinkan admin menambah jumlah stok item (restock) dan mencatat tanggal serta jumlah penambahan. | Sedang |
| FR-036 | Sistem harus mencatat riwayat penggunaan setiap item (tanggal penggunaan dan kunjungan terkait) untuk keperluan audit stok. | Rendah |
| FR-037 | Sistem harus mencegah pengurangan stok hingga bernilai negatif, dan menampilkan pesan kesalahan ketika permintaan penggunaan melebihi stok yang tersedia. | Tinggi |

#### 3.2.7 Modul Dashboard & Laporan Operasional (Aktor: Bidan/Pemilik Praktik)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-038 | Sistem harus menampilkan jumlah kunjungan harian dan bulanan pada dashboard ringkasan. | Sedang |
| FR-039 | Sistem harus menampilkan grafik tren jenis layanan/diagnosis terbanyak dalam periode yang dipilih pengguna. | Rendah |
| FR-040 | Sistem harus menampilkan grafik jam kunjungan tersibuk berdasarkan data reservasi 30 hari terakhir. | Rendah |
| FR-041 | Sistem harus memungkinkan pemilik praktik mengekspor laporan pendapatan bulanan ke format PDF atau Excel. | Rendah |

#### 3.2.8 Modul Halaman Publik & Branding (Aktor: Pengunjung/Calon Pasien)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-042 | Sistem harus menampilkan halaman publik yang memuat profil praktik, layanan yang ditawarkan, dan informasi kontak. | Sedang |
| FR-043 | Sistem harus menyediakan tautan pada halaman publik yang mengarahkan pengunjung langsung ke formulir reservasi online. | Sedang |
| FR-044 | Sistem harus menampilkan galeri atau testimoni pasien pada halaman publik, dengan konten yang dapat dikelola (ditambah/dihapus) oleh admin. | Rendah |

#### 3.2.9 Modul Autentikasi & Otorisasi (Aktor: Bidan, Admin)
Modul ini merupakan kebutuhan turunan, tidak dinyatakan sebagai satu baris Business Requirement tersendiri pada BRD, namun diperlukan untuk mendukung dan melindungi BR-001 dan BR-002 yang mensyaratkan pengelolaan data rekam medis dan riwayat alergi pasien, mengingat data tersebut bersifat sensitif dan wajib dibatasi aksesnya sesuai UU PDP.

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-045 | Sistem harus mewajibkan pengguna internal (bidan, admin) melakukan login menggunakan username dan kata sandi sebelum dapat mengakses modul internal manapun. | Tinggi |
| FR-046 | Sistem harus mengunci akun sementara selama 15 menit setelah 5 kali percobaan login gagal berturut-turut pada akun yang sama. | Sedang |
| FR-047 | Sistem harus mengakhiri sesi pengguna secara otomatis (auto-logout) setelah 30 menit tanpa aktivitas. | Sedang |
| FR-048 | Sistem harus membedakan hak akses antar peran (Bidan, Admin), sehingga fitur pengelolaan rekam medis dan resep hanya dapat diakses oleh peran Bidan. | Tinggi |
| FR-049 | Sistem harus menyediakan mekanisme reset kata sandi melalui verifikasi nomor telepon terdaftar bagi pengguna yang lupa kata sandi. | Rendah |

#### 3.2.10 Modul Notifikasi & Pengingat (Aktor: Sistem, Pasien, Admin)

| ID | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- |
| FR-050 | Sistem harus mengirim pesan konfirmasi otomatis kepada pasien segera setelah reservasi berhasil dibuat, berisi nomor antrean dan estimasi jam kedatangan. | Sedang |
| FR-051 | Sistem harus mengirim pesan pengingat kunjungan kepada pasien pada waktu yang dikonfigurasi (H-1) sebelum jadwal reservasi. | Sedang |
| FR-052 | Sistem harus mengirim notifikasi kepada admin/bidan ketika terdapat item inventaris berstatus stok menipis atau mendekati kedaluwarsa, dikirim setiap awal minggu. | Rendah |
| FR-053 | Sistem harus mencatat status pengiriman setiap notifikasi (terkirim/gagal) beserta waktunya untuk keperluan pemantauan. | Rendah |

### 3.3 Kebutuhan Non Fungsional (Non Functional Requirements)

#### 3.3.1 Kinerja (Performance)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| NFR-001 | 95% permintaan pencarian riwayat pasien harus menampilkan hasil dalam waktu kurang dari 20 detik pada kondisi operasional normal. |
| NFR-002 | Sistem harus dapat diakses oleh minimal 2 pengguna internal (admin/bidan) secara bersamaan tanpa penurunan waktu respons yang signifikan. |
| NFR-003 | Halaman publik harus selesai dimuat dalam waktu kurang dari 50 detik pada koneksi internet setara 4G/LTE. |

#### 3.3.2 Ketersediaan dan keandalan (Availbility & Relibility)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| NFR-004 | Sistem harus tersedia minimal 99% pada jam operasional praktik. |
| NFR-005 | Sistem harus melakukan pencadangan (backup) data minimal satu kali setiap 24 jam. |

#### 3.3.3 Keamanan (Security)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| NFR-006 | Kata sandi pengguna harus disimpan dalam bentuk terenkripsi (hashed), tidak dalam bentuk teks biasa (plain text). |
| NFR-007 | Sistem harus mematuhi prinsip perlindungan data pribadi sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, khususnya terkait data kesehatan yang tergolong data pribadi bersifat spesifik. |
| NFR-008 | Seluruh komunikasi data antara klien dan server harus dienkripsi menggunakan protokol TLS minimal versi 1.3. |

#### 3.3.4 Usabilitas (Usability)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| NFR-009 | Antarmuka sistem harus menggunakan Bahasa Indonesia agar dapat dipahami oleh seluruh kelas pengguna, termasuk pasien dengan literasi digital dasar. |
| NFR-010 | Ukuran huruf pada halaman publik harus dapat diperbesar melalui pengaturan bawaan browser tanpa merusak tata letak halaman, untuk mengakomodasi pasien lanjut usia. |

#### 3.3.5 Kompatibilitas dan Skalabilitas (Compatibility & Scalability)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| NFR-011 | Halaman publik harus dapat diakses dan digunakan dengan baik melalui perangkat smartphone dengan lebar layar minimal 360px (responsif). |
| NFR-012 | Dashboard internal harus tetap berfungsi dengan baik pada resolusi layar desktop standar (1366×768 ke atas). |
| NFR-013 | Struktur basis data harus dapat menampung pertumbuhan data hingga minimal 10.000 profil pasien tanpa penurunan performa pencarian yang signifikan. |

### 3.4 Kebutuhan Data (Data Requirements)

| ID | Deskripsi Kebutuhan |
| :--- | :--- |
| DR-001 | Sistem harus menyimpan data identitas pasien yang mencakup nama, NIK, tanggal lahir, alamat, dan nomor telepon. |
| DR-002 | Setiap entri rekam medis harus dikaitkan dengan tepat satu profil pasien. |
| DR-003 | Setiap item inventaris harus memiliki tepat satu kategori dan satu nilai jumlah stok yang selalu bernilai non-negatif. |
| DR-004 | Data riwayat alergi dan kondisi khusus pasien harus disimpan sebagai bagian permanen dari profil pasien dan tidak terhapus otomatis oleh proses lain. |
| DR-005 | Setiap transaksi keuangan harus dikaitkan dengan tepat satu kunjungan dan mencatat waktu transaksi dilakukan. |
| DR-006 | Status reservasi/pendaftaran harus disimpan selama periode retensi minimal 1 (satu) tahun sesuai kebijakan praktik. |
| DR-007 | Sistem harus menyimpan kredensial login (username, kata sandi terenkripsi, dan peran pengguna) secara terpisah dari data profil pasien. |
| DR-008 | Setiap log akses (audit trail) harus mencatat identitas pengguna, waktu akses, dan jenis aksi (lihat/ubah) terhadap data rekam medis. |
| DR-009 | Setiap notifikasi yang dikirim harus dicatat statusnya (terkirim/gagal) beserta waktu pengiriman. |
| DR-010 | Data riwayat penggunaan item inventaris harus mencatat tanggal penggunaan, jumlah yang digunakan, dan kunjungan terkait. |

### 3.5 Batasan Perancangan (Design Constraints)
1. Sistem harus sebisa mungkin dikembangkan menggunakan teknologi yang tersedia secara gratis/open-source, mengingat keterbatasan anggaran proyek akademik.
2. Sistem harus dapat diakses melalui web browser standar tanpa memerlukan instalasi aplikasi tambahan di sisi pasien.
3. Format data tanggal dan mata uang harus mengikuti konvensi Indonesia (DD/MM/YYYY dan Rupiah).
4. Arsitektur sistem harus dirancang modular per fitur (Pendaftaran, RME, Keselamatan Pasien, Keuangan, Inventaris, Laporan, Halaman Publik, Autentikasi, Notifikasi) agar setiap modul dapat dikembangkan dan diuji secara relatif oleh anggota tim yang berbeda.
5. Pemilihan basis data dan kerangka kerja pengembangan harus mempertimbangkan pengetahuan tim (Kelompok Tanpa Ampun) agar pengembangan dapat diselesaikan dalam batas waktu mata kuliah.

### 3.6 Atribut Sistem Perangkat Lunak (Software System Attributes)

#### 3.6.1 Keandalan (Reliability)
Sistem harus menampilkan pesan kesalahan yang jelas dan tidak menghapus data yang telah diisi pengguna apabila proses penyimpanan formulir (reservasi maupun rekam medis) gagal, sehingga pengguna dapat mencoba menyimpan ulang tanpa perlu mengetik ulang seluruh data. Kegagalan pada satu modul (misalnya modul notifikasi) tidak boleh menyebabkan kegagalan pada modul lain yang tidak bergantung padanya (mis. pencatatan rekam medis tetap dapat dilakukan meskipun pengiriman notifikasi gagal). Verifikasi dilakukan melalui pengujian skenario kegagalan (negative testing) pada tahap Verification, Validation & Testing.

#### 3.6.2 Ketersediaan (Availability)
Mengacu pada NFR-004 dan NFR-005: sistem harus tersedia minimal 99% pada jam operasional praktik, didukung oleh mekanisme pencadangan data harian agar downtime akibat kegagalan sistem dapat dipulihkan tanpa kehilangan data lebih dari 24 jam terakhir.

#### 3.6.3 Keamanan (Security)
Berdasarkan NFR-006, NFR-007, dan NFR-008 Sistem harus membatasi akses terhadap data rekam medis hanya untuk peran yang berwenang (Bidan dan Admin sesuai batasan masing-masing) melalui mekanisme autentikasi (login) dan otorisasi berbasis peran. Sistem harus mencatat log akses setiap kali data rekam medis pasien dibuka atau diubah, mencakup identitas pengguna dan waktu akses, sebagai bentuk akuntabilitas dan kepatuhan terhadap prinsip UU PDP mengenai data kesehatan sebagai data pribadi bersifat spesifik.

#### 3.6.4 Kemudahan Pemeliharaan (Maintainability)
Kode sumber sistem harus disusun secara modular per fitur (sesuai pembagian pada Bagian 3.2.2 hingga 3.2.10) dan didokumentasikan agar memudahkan pemeliharaan serta pengembangan lanjutan oleh tim, termasuk oleh anggota tim yang tidak menulis modul tersebut sejak awal.

#### 3.6.5 Portabilitas (Portability)
Sistem berbasis website harus dapat diakses dari berbagai web browser (Google, Chrome, Mozilla Firefox, Microsoft Edge, Safari) tanpa memerlukan modifikasi khusus pada kode program dan tidak bergantung pada sistem operasi tertentu di sisi pengguna karna secara keseluruhan berjalan melalui browser.

### 3.7 Kreteria Penerimaan (Acceptace Creteria)
Kriteria penerimaan berikut diturunkan langsung dari kebutuhan fungsional berprioritas tinggi, digunakan sebagai dasar penyusunan test case pada tahap Verification, Validation & Testing.

| Kebutuhan | Kriteria Penerimaan |
| :--- | :--- |
| FR-002 | 1. Data pasien tersimpan ketika nama, NIK, dan nomor telepon terisi valid<br>2. Sistem menolak penyimpanan dan menampilkan pesan spesifik ketika salah satu field wajib kosong<br>3. Data yang sudah diketik pengguna tidak hilang ketika penyimpanan ditolak. |
| FR-005 | 1. Setiap reservasi yang berhasil disimpan menerima tepat satu nomor antrean unik<br>2. Tidak ada dua reservasi pada sesi yang sama menerima nomor antrean yang identik. |
| FR-021 | 1. Notifikasi red-flag tampil dalam warna mencolok (mis. merah) segera saat profil pasien dengan alergi/kondisi khusus dibuka<br>2. Notifikasi tidak muncul pada profil pasien tanpa catatan alergi/kondisi khusus. |
| FR-022 | 1. Sistem menampilkan peringatan ketika nama obat pada resep cocok dengan data alergi pasien<br>2. Sistem mencegah penyimpanan resep tersebut hingga bidan mengonfirmasi override atau mengubah resep. |
| FR-032 | 1. Stok item berkurang sejumlah yang digunakan segera setelah kunjungan disimpan<br>2. Jumlah pengurangan pada log riwayat penggunaan sesuai dengan jumlah yang dicatat pada kunjungan. |
| FR-037 | 1. Sistem menolak permintaan penggunaan item ketika jumlah yang diminta melebihi stok tersedia<br>2. Nilai stok pada basis data tidak pernah bernilai negatif setelah transaksi apa pun. |
| FR-045 | 1. Pengguna tanpa kredensial valid tidak dapat mengakses modul internal manapun<br>2. Pengguna dengan kredensial valid berhasil masuk dan diarahkan ke dashboard sesuai perannya. |

### 3.8 Matriks Traceability Kebutuhan (Requirement Traceability Matrix)
Matriks berikut menelusuri kembali setiap kelompok kebutuhan fungsional pada SRS ke Business Requirement (BR) atau Business Objective (BO) yang asalnya dari BRD, sehingga dapat dipastikan tidak ada kebutuhan perangkat lunak yang menyimpang dari kebutuhan bisnis yang telah disepakati, maupun kebutuhan bisnis yang tidak terwakili oleh perangkat lunak manapun.

| Sumber (BRD) | Kebutuhan Bisnis | Kebutuhan Perangkat Lunak Terkait | Prioritas |
| :--- | :--- | :--- | :--- |
| BR-001 | Rekam medis: profil, riwayat kunjungan, diagnosis, dan resep pasien tersimpan digital dan mudah dicari | FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-019 | Tinggi |
| BR-002 | Riwayat alergi obat dan penyakit bawaan pasien tampil otomatis saat pemeriksaan | FR-020, FR-021, FR-022, FR-023, FR-024 | Tinggi |
| BR-003 | Pasien dapat mendaftar online dan melihat estimasi jam kedatangan | FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-008, FR-009, FR-010 | Tinggi |
| BR-004 | Tagihan per kunjungan terhitung otomatis | FR-025, FR-029 | Tinggi |
| BR-005 | Dashboard menampilkan tren diagnosis, jam tersibuk, dan performa praktik | FR-038, FR-039, FR-040, FR-041 | Sedang |
| BR-006 | Pengingat jadwal kunjungan dikirim otomatis | FR-007, FR-050, FR-051, FR-052, FR-053 | Sedang |
| BR-007 | Halaman publik menampilkan profil dan branding praktik | FR-042, FR-043, FR-044 | Sedang |
| BR-008 | Rekap pendapatan dapat ditampilkan | FR-026, FR-027, FR-028, FR-030 | Sedang |
| BO-006 | Mengelola inventaris obat-obatan dan produk kesehatan (Tujuan Bisnis pada BRD Bagian 2.2) | FR-031, FR-032, FR-033, FR-034, FR-035, FR-036, FR-037 | Tinggi |

---

## 4. Informasi Pendukung dan Lampiran (Supporting Information)

### Lampiran A: Glosarium Tambahan

| Istilah | Definisi |
| :--- | :--- |
| Actor | Pihak (pengguna atau sistem lain) yang melakukan interaksi dengan sistem, misalnya Bidan, Admin, atau Pasien |
| Atomic Requirement | Kebutuhan yang memuat satu kewajiban utama sehingga dapat dievaluasi dan diverifikasi secara independen |
| Acceptance Criteria | Kondisi yang dapat diamati untuk menentukan apakah suatu kebutuhan telah terpenuhi |
| Traceability | Keterkaitan yang dapat ditelusuri antara kebutuhan bisnis, kebutuhan perangkat lunak, dan bukti verifikasinya |
| Derived Requirement | Kebutuhan yang muncul sebagai konsekuensi logis dari kebutuhan lain atau batasan (mis. regulasi), meskipun tidak dinyatakan eksplisit oleh stakeholder |
| Walk-in | Istilah untuk pasien yang datang langsung ke praktik tanpa melakukan reservasi terlebih dahulu |