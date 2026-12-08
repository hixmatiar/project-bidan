#!/usr/bin/env node
/**
 * Demo walkthrough 4 peran — PMB Bidan Ria Indrasti.
 *
 * Jalankan penuh (headed, untuk direkam):
 *   node scripts/demo-walkthrough.mjs
 *
 * Cek selector cepat tanpa mengubah data (headless):
 *   DEMO_CHECK=1 node scripts/demo-walkthrough.mjs
 *
 * Override:
 *   DEMO_BASE_URL=http://localhost:5174
 *   DEMO_HEADLESS=1
 *   DEMO_PATIENT_NAME="Ny. Alya Rahmawati"
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const BASE_URL = process.env.DEMO_BASE_URL || 'http://localhost:5174';
const CHECK_ONLY = process.env.DEMO_CHECK === '1';
const HEADLESS = CHECK_ONLY || process.env.DEMO_HEADLESS === '1';
const SLOW_MO = Number(process.env.DEMO_SLOWMO || (CHECK_ONLY ? 0 : 700));
const TYPE_DELAY = CHECK_ONLY ? 0 : 75;
const END_SECONDS = 17 * 60 + 30;
const PATIENT_NAME = process.env.DEMO_PATIENT_NAME || 'Ny. Alya Rahmawati';
const NIK = `1371${String(Date.now()).slice(-12)}`;
const PHONE = `0812${String(Date.now()).slice(-8)}`;
const PASSWORD = 'password123';
const EVIDENCE_DIR = path.join(ROOT, '.omo/evidence/demo-walkthrough');

async function loadPlaywright() {
  const candidates = [
    'playwright',
    path.join(ROOT, 'node_modules/playwright/index.mjs'),
    '/tmp/bidan-qa/node_modules/playwright/index.mjs'
  ];
  let lastError;
  for (const candidate of candidates) {
    try {
      const spec = path.isAbsolute(candidate) ? pathToFileURL(candidate).href : candidate;
      return await import(spec);
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    `Playwright tidak ditemukan. Jalankan "npm i -D playwright". ${lastError?.message || ''}`
  );
}

const { chromium } = await loadPlaywright();

function fmt(seconds) {
  const safe = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function logAction(seconds, label) {
  console.log(`[${fmt(seconds)}] ACTION: ${label}`);
}

async function main() {
  if (!CHECK_ONLY) {
    console.log('Menunggu 3 detik sebelum browser dibuka. Sembunyikan terminal sekarang...');
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  const browser = await chromium.launch({ headless: HEADLESS, slowMo: SLOW_MO });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);

  try {
    if (CHECK_ONLY) await runCheck(page);
    else await runFull(page);
  } catch (error) {
    mkdirSync(EVIDENCE_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshot = path.join(EVIDENCE_DIR, `failure-${stamp}.png`);
    const html = path.join(EVIDENCE_DIR, `failure-${stamp}.html`);
    await page.screenshot({ path: screenshot, fullPage: false }).catch(() => {});
    const content = await page.content().catch(() => '');
    if (content) writeFileSync(html, content);
    console.error(`\nGAGAL. Screenshot: ${screenshot}\nHTML: ${html}`);
    throw error;
  } finally {
    await context.close();
    await browser.close();
  }
}

async function waitForLogin(page) {
  await page.locator('input[placeholder="Masukkan 16 digit NIK / Email / Username staf"]').waitFor();
}

async function waitForDashboard(page) {
  await page.locator('.dash-sidebar').waitFor();
}

async function waitForText(page, pattern, timeout = 10000) {
  try {
    await page.getByText(pattern).first().waitFor({ timeout });
    return true;
  } catch {
    return false;
  }
}

async function clickLocator(page, locator, { timeout = 25000 } = {}) {
  await locator.waitFor({ state: 'visible', timeout });
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 });
  await locator.click();
}

async function clickButton(page, name, options = {}) {
  const { exact = true, timeout = 25000, scope = page } = options;
  const locator = scope.getByRole('button', name instanceof RegExp ? { name } : { name, exact }).first();
  await clickLocator(page, locator, { timeout });
}

async function clickArticle(page, text) {
  await clickLocator(page, page.locator('article').filter({ hasText: text }).first());
}

async function fillPlaceholder(page, placeholder, value, options = {}) {
  const { scope = page, delay = TYPE_DELAY } = options;
  const locator = scope.locator(`input[placeholder="${placeholder}"], textarea[placeholder="${placeholder}"]`).first();
  await locator.waitFor({ state: 'visible' });
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(value, { delay });
}

async function fillDate(page, value) {
  const locator = page.locator('form input[type="date"]').first();
  await locator.waitFor({ state: 'visible' });
  await locator.fill(value);
}

async function findSelectByOption(page, optionText) {
  const selects = page.locator('select');
  const count = await selects.count();
  for (let i = 0; i < count; i += 1) {
    const select = selects.nth(i);
    const texts = await select.locator('option').allTextContents();
    if (texts.some((text) => text.includes(optionText))) return select;
  }
  throw new Error(`Select dengan opsi "${optionText}" tidak ditemukan.`);
}

async function selectFirstUsable(page, select) {
  const options = await select.locator('option').evaluateAll((nodes) =>
    nodes.map((node) => ({
      value: node.value,
      disabled: node.disabled,
      text: (node.textContent || '').trim()
    }))
  );
  const picked = options.find((option) => option.value && !option.disabled && !/^--/.test(option.text));
  if (!picked) throw new Error('Tidak ada opsi select yang bisa dipilih.');
  await select.selectOption(picked.value);
  return picked.text;
}

async function smoothTo(page, selector) {
  const locator = page.locator(selector).first();
  await locator.waitFor({ state: 'attached' });
  await locator.evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top, behavior: 'smooth' });
  });
  await page.waitForTimeout(900);
}

async function smoothToText(page, text) {
  const locator = page.getByText(text, { exact: true }).first();
  await locator.waitFor({ state: 'visible' });
  await locator.evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top, behavior: 'smooth' });
  });
  await page.waitForTimeout(900);
}

async function loginAs(page, username) {
  await clickButton(page, 'Masuk Portal');
  await waitForLogin(page);
  await fillPlaceholder(page, 'Masukkan 16 digit NIK / Email / Username staf', username);
  await fillPlaceholder(page, 'Masukkan kata sandi', PASSWORD);
  await clickButton(page, 'Masuk');
  await waitForDashboard(page);
}

async function logout(page) {
  await clickButton(page, 'Keluar');
  await page.getByRole('button', { name: 'Masuk Portal' }).waitFor();
}

async function clickRowButton(page, rowText, buttonName) {
  const row = page.locator('tr').filter({ hasText: rowText }).first();
  await row.waitFor({ state: 'visible' });
  await clickButton(page, buttonName, { scope: row });
}

async function runCheck(page) {
  console.log('CHECK: halaman publik...');
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await page.locator('header').waitFor();
  await smoothTo(page, '#jadwal');
  await smoothTo(page, '#layanan');
  await smoothTo(page, '#antrean');

  console.log('CHECK: admin...');
  await loginAs(page, 'admin');
  await clickButton(page, 'Antrean Hari Ini');
  await page.getByText('Antrean Ruang Periksa').waitFor();
  await clickButton(page, 'Pendaftaran Loket');
  await page.getByText('Formulir Pendaftaran Pasien Loket (Walk-In)').waitFor();
  await clickButton(page, /^Kasir & Tagihan/);
  await page.locator('input[placeholder="Cari no. tagihan / nama..."]').waitFor();
  await logout(page);

  console.log('CHECK: bidan...');
  await loginAs(page, 'bidan');
  await clickButton(page, 'Input Pemeriksaan (SOAP)');
  await page.locator('input[placeholder="Cari nama, No. RM, atau NIK..."]').waitFor();
  await logout(page);

  console.log('CHECK: pasien...');
  await loginAs(page, 'sitiaminah');
  await page.getByRole('button', { name: 'Buat Reservasi Baru' }).waitFor();
  await logout(page);

  console.log('CHECK: superadmin...');
  await loginAs(page, 'superadmin');
  await page.getByText('Riwayat Aktivitas & Audit Sistem').waitFor();
  await logout(page);

  console.log('CHECK OK: selector utama dan 4 peran dapat diakses.');
}

async function runFull(page) {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await page.locator('header').waitFor();
  const t0 = Date.now();

  const at = async (seconds, label, action) => {
    const target = t0 + seconds * 1000;
    const wait = target - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    else if (wait < -2000) console.warn(`[${fmt(seconds)}] DRIFT: molor ${Math.round(-wait / 1000)} detik.`);
    logAction(seconds, label);
    await action();
  };

  console.log(`Durasi target: ${fmt(END_SECONDS)}. Pasien demo: ${PATIENT_NAME}.`);

  await at(0, 'Halaman publik: hero dan identitas praktik', async () => {
    await page.mouse.move(720, 300, { steps: 25 });
  });

  await at(20, 'Sorot jadwal dan sesi praktik', async () => {
    await smoothTo(page, '#jadwal');
  });

  await at(45, 'Sorot layanan kebidanan', async () => {
    await smoothTo(page, '#layanan');
  });

  await at(70, 'Buka status antrean publik dan pilih sesi', async () => {
    await smoothTo(page, '#antrean');
    const select = page.locator('#pilih-sesi-antrean');
    console.log(`  sesi publik: ${await selectFirstUsable(page, select)}`);
    await page.waitForTimeout(700);
  });

  await at(95, 'Sorot testimoni pasien dan geser carousel', async () => {
    await smoothToText(page, 'Pengalaman Asuhan Kebidanan');
    await clickLocator(page, page.locator('.testimonial-nav-next').first());
  });

  await at(115, 'Buka salah satu artikel edukasi', async () => {
    await smoothToText(page, 'Edukasi Ibu & Anak');
    await clickArticle(page, 'Baca Selengkapnya');
    await page.waitForTimeout(900);
  });

  await at(135, 'Kembali dari detail edukasi', async () => {
    await clickButton(page, 'Kembali ke Beranda');
    await page.waitForTimeout(700);
  });

  await at(145, 'Masuk ke portal admin', async () => {
    await clickButton(page, 'Masuk Portal');
    await waitForLogin(page);
  });

  await at(155, 'Isi kredensial admin', async () => {
    await fillPlaceholder(page, 'Masukkan 16 digit NIK / Email / Username staf', 'admin');
    await fillPlaceholder(page, 'Masukkan kata sandi', PASSWORD);
  });

  await at(175, 'Login admin dan tampilkan dashboard', async () => {
    await clickButton(page, 'Masuk');
    await waitForDashboard(page);
    await page.waitForTimeout(900);
  });

  await at(190, 'Buka antrean hari ini', async () => {
    await clickButton(page, 'Antrean Hari Ini');
    await page.getByText('Antrean Ruang Periksa').waitFor();
  });

  await at(205, 'Filter antrean status menunggu', async () => {
    await clickButton(page, /^Menunggu/);
    await page.waitForTimeout(800);
  });

  await at(220, 'Cari antrean pasien', async () => {
    await fillPlaceholder(page, 'Cari no. antrean / nama...', 'Siti');
    await page.waitForTimeout(900);
    await page.locator('input[placeholder="Cari no. antrean / nama..."]').fill('');
  });

  await at(235, 'Buka pendaftaran walk-in', async () => {
    await clickButton(page, 'Pendaftaran Loket');
    await page.getByText('Formulir Pendaftaran Pasien Loket (Walk-In)').waitFor();
  });

  await at(250, 'Cari pasien terdaftar lalu siapkan pasien baru', async () => {
    await fillPlaceholder(page, 'Ketik minimal 3 karakter NIK, nama, atau No. RM...', 'Siti');
    await page.waitForTimeout(1000);
    const result = page.getByRole('button', { name: /Siti Aminah/ }).first();
    if (await result.isVisible().catch(() => false)) await result.click();
    const reset = page.getByRole('button', { name: 'Reset / Pasien Baru' });
    if (await reset.isVisible().catch(() => false)) await reset.click();
    await page.waitForTimeout(700);
  });

  await at(265, 'Isi identitas pasien baru', async () => {
    await fillPlaceholder(page, '16 digit NIK sesuai KTP', NIK);
    await fillPlaceholder(page, 'Contoh: Ny. Dewi Lestari', PATIENT_NAME);
  });

  await at(285, 'Isi tanggal lahir dan tempat lahir', async () => {
    await fillDate(page, '1994-03-15');
    await fillPlaceholder(page, 'Contoh: Jambi', 'Jambi');
  });

  await at(300, 'Isi kontak dan alamat', async () => {
    await fillPlaceholder(page, '08xxxxxxxxxx (10-13 digit)', PHONE);
    await fillPlaceholder(page, 'Alamat tempat tinggal saat ini', 'Jl. Kenali Besar No. 21, Kota Jambi');
  });

  await at(320, 'Pilih sesi praktik dan layanan', async () => {
    const sesi = await findSelectByOption(page, '-- Pilih Jadwal Sesi --');
    console.log(`  sesi: ${await selectFirstUsable(page, sesi)}`);
    const layanan = await findSelectByOption(page, '-- Pilih Layanan Medis --');
    console.log(`  layanan: ${await selectFirstUsable(page, layanan)}`);
  });

  await at(340, 'Daftarkan pasien dan terbitkan antrean', async () => {
    await clickButton(page, /Daftarkan Pasien & Terbitkan Antrean|Daftarkan Layanan & Terbitkan Antrean/);
    await page.getByText('Antrean Ruang Periksa').waitFor();
    await page.waitForTimeout(900);
  });

  await at(355, 'Cari pasien baru di antrean', async () => {
    await fillPlaceholder(page, 'Cari no. antrean / nama...', PATIENT_NAME);
    await page.waitForTimeout(1000);
  });

  await at(370, 'Panggil pasien baru', async () => {
    await clickRowButton(page, PATIENT_NAME, 'Panggil');
    await page.waitForTimeout(900);
  });

  await at(385, 'Tampilkan antrean yang sudah dipanggil', async () => {
    await clickButton(page, /^Dipanggil/);
    await page.waitForTimeout(800);
  });

  await at(400, 'Buka kasir dan tagihan', async () => {
    await clickButton(page, /^Kasir & Tagihan/);
    await page.locator('input[placeholder="Cari no. tagihan / nama..."]').waitFor();
  });

  await at(415, 'Filter tagihan belum lunas dan cari pasien', async () => {
    await clickButton(page, /^Belum Lunas/);
    await fillPlaceholder(page, 'Cari no. tagihan / nama...', PATIENT_NAME);
    await page.waitForTimeout(1000);
  });

  await at(430, 'Buka pelunasan tagihan', async () => {
    await clickRowButton(page, PATIENT_NAME, 'Lunasi');
    await page.waitForTimeout(900);
  });

  await at(445, 'Pilih metode QRIS', async () => {
    const metode = await findSelectByOption(page, 'QRIS');
    await metode.selectOption('QRIS');
    await page.waitForTimeout(700);
  });

  await at(460, 'Konfirmasi pembayaran', async () => {
    await clickButton(page, 'Konfirmasi Pembayaran');
    await waitForText(page, /berhasil|sukses|terbayar/i, 12000);
    await page.waitForTimeout(900);
  });

  await at(480, 'Buka rekap pendapatan admin', async () => {
    await clickButton(page, 'Rekap Pendapatan');
    await page.waitForTimeout(1200);
  });

  await at(500, 'Tampilkan jadwal dan kuota', async () => {
    await clickButton(page, 'Jadwal & Kuota');
    await page.waitForTimeout(1200);
  });

  await at(520, 'Buka data pasien dan cari pasien baru', async () => {
    await clickButton(page, 'Data Pasien');
    await page.waitForTimeout(800);
    const search = page.locator('input[placeholder*="Cari"]').first();
    if (await search.isVisible().catch(() => false)) {
      await search.fill(PATIENT_NAME);
      await page.waitForTimeout(1000);
    }
  });

  await at(540, 'Logout admin', async () => {
    await logout(page);
  });

  await at(550, 'Login sebagai bidan', async () => {
    await clickButton(page, 'Masuk Portal');
    await waitForLogin(page);
    await fillPlaceholder(page, 'Masukkan 16 digit NIK / Email / Username staf', 'bidan');
    await fillPlaceholder(page, 'Masukkan kata sandi', PASSWORD);
    await clickButton(page, 'Masuk');
    await waitForDashboard(page);
  });

  await at(570, 'Tampilkan rekap pendapatan bidan', async () => {
    await clickButton(page, 'Rekap Pendapatan');
    await page.waitForTimeout(1200);
  });

  await at(590, 'Buka input pemeriksaan SOAP', async () => {
    await clickButton(page, 'Input Pemeriksaan (SOAP)');
    await page.locator('input[placeholder="Cari nama, No. RM, atau NIK..."]').waitFor();
  });

  await at(605, 'Cari dan pilih pasien baru', async () => {
    await fillPlaceholder(page, 'Cari nama, No. RM, atau NIK...', PATIENT_NAME);
    await page.waitForTimeout(1000);
    const card = page
      .getByRole('button', { name: new RegExp(PATIENT_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })
      .first();
    await card.click();
    await page.locator('input[placeholder="120"]').waitFor();
  });

  await at(620, 'Isi tanda vital', async () => {
    await page.locator('input[placeholder="120"]').fill('120');
    await page.locator('input[placeholder="80"]').nth(0).fill('80');
    await page.locator('input[placeholder="80"]').nth(1).fill('82');
    await page.locator('input[placeholder="36.5"]').fill('36.6');
    await page.locator('input[placeholder="20"]').fill('20');
    await page.locator('input[placeholder="98"]').fill('98');
    await page.locator('input[placeholder="60"]').fill('62');
    await page.locator('input[placeholder="28"]').fill('28');
    await page.locator('input[placeholder="24"]').fill('24');
    await page.locator('input[placeholder="142"]').fill('142');
    await page.locator('input[placeholder="Kepala"]').fill('Kepala');
  });

  await at(650, 'Isi catatan SOAP', async () => {
    await fillPlaceholder(
      page,
      'Tuliskan keluhan utama dan riwayat singkat pasien...',
      'Ibu hamil 28 minggu mengeluh mudah lelah dan sering nyeri pinggang. Tidak ada perdarahan.'
    );
    await fillPlaceholder(
      page,
      'Keadaan umum, kesadaran, konjungtiva, ekstremitas...',
      'Keadaan umum baik, compos mentis, konjungtiva tidak anemis, ekstremitas tidak edema.'
    );
    await fillPlaceholder(
      page,
      'Contoh: Pengawasan Kehamilan Normal Rutin (ANC Terpadu)...',
      'Pengawasan kehamilan normal rutin, usia gestasi 28 minggu.'
    );
    await fillPlaceholder(
      page,
      'Rencana asuhan, instruksi konsumsi obat, dan edukasi...',
      'Edukasi nutrisi, istirahat cukup, kontrol ANC 2 minggu lagi, suplemen Fe dan kalsium.'
    );
  });

  await at(690, 'Pilih diagnosis ICD-10', async () => {
    const diagnosa = await findSelectByOption(page, '-- Pilih Master Diagnosis ICD-10 (Opsional) --');
    console.log(`  diagnosis: ${await selectFirstUsable(page, diagnosa)}`);
    await page.waitForTimeout(700);
  });

  await at(705, 'Tambahkan resep obat', async () => {
    const obat = await findSelectByOption(page, '-- Pilih Obat / Vitamin / Alat Kesehatan (Opsional) --');
    console.log(`  obat: ${await selectFirstUsable(page, obat)}`);
    await page.locator('input[placeholder="Jumlah"]').first().fill('1');
    await clickButton(page, 'Tambah Obat');
    await page.waitForTimeout(800);
  });

  await at(720, 'Simpan RME dan kirim ke kasir', async () => {
    await clickButton(page, 'Simpan RME & Kirim ke Kasir');
    await waitForText(page, /berhasil|tersimpan|sukses/i, 15000);
    await page.waitForTimeout(1000);
  });

  await at(745, 'Buka riwayat RME pasien', async () => {
    await clickButton(page, 'Riwayat RME Pasien');
    await page.waitForTimeout(1200);
  });

  await at(765, 'Logout bidan', async () => {
    await logout(page);
  });

  await at(775, 'Login sebagai pasien', async () => {
    await clickButton(page, 'Masuk Portal');
    await waitForLogin(page);
    await fillPlaceholder(page, 'Masukkan 16 digit NIK / Email / Username staf', 'sitiaminah');
    await fillPlaceholder(page, 'Masukkan kata sandi', PASSWORD);
    await clickButton(page, 'Masuk');
    await waitForDashboard(page);
  });

  await at(795, 'Tampilkan tiket dan antrean pasien', async () => {
    await page.waitForTimeout(1000);
  });

  await at(805, 'Buat reservasi baru dari portal pasien', async () => {
    await clickButton(page, 'Buat Reservasi Baru');
    await page.getByText('Reservasi Layanan & Antrean Online').waitFor();
  });

  await at(815, 'Pilih layanan dan sesi reservasi', async () => {
    const layanan = await findSelectByOption(page, '-- Pilih Layanan Kebidanan --');
    console.log(`  layanan reservasi: ${await selectFirstUsable(page, layanan)}`);
    const sesi = await findSelectByOption(page, '-- Tolong Pilih Sesi Jadwal --');
    console.log(`  sesi reservasi: ${await selectFirstUsable(page, sesi)}`);
  });

  await at(830, 'Lanjut ke data pasien', async () => {
    await clickButton(page, 'Lanjutkan ke Akun & Data Pasien');
    await page.locator('textarea[placeholder^="Contoh: Pemeriksaan kehamilan"]').waitFor();
  });

  await at(845, 'Isi keluhan reservasi', async () => {
    await fillPlaceholder(
      page,
      'Contoh: Pemeriksaan kehamilan rutin, keluhan mual, kontrol pasca salin...',
      'Kontrol kehamilan rutin dan konsultasi nyeri pinggang.'
    );
  });

  await at(860, 'Konfirmasi reservasi', async () => {
    await clickButton(page, 'Konfirmasi Reservasi');
    await page.getByText('Reservasi Berhasil Dikonfirmasi').waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
  });

  await at(880, 'Tutup bukti reservasi', async () => {
    await clickButton(page, 'Selesai & Tutup');
    await page.waitForTimeout(800);
  });

  await at(895, 'Buka riwayat reservasi pasien', async () => {
    await clickButton(page, 'Riwayat Reservasi');
    await page.getByText('Riwayat Reservasi Saya').waitFor();
    await page.waitForTimeout(1000);
  });

  await at(910, 'Tampilkan lokasi praktik', async () => {
    await clickButton(page, 'Antrean & Jadwal Saya');
    await smoothToText(page, 'Lokasi Praktik & Petunjuk Arah');
  });

  await at(925, 'Logout pasien', async () => {
    await logout(page);
  });

  await at(935, 'Login sebagai superadmin', async () => {
    await clickButton(page, 'Masuk Portal');
    await waitForLogin(page);
    await fillPlaceholder(page, 'Masukkan 16 digit NIK / Email / Username staf', 'superadmin');
    await fillPlaceholder(page, 'Masukkan kata sandi', PASSWORD);
    await clickButton(page, 'Masuk');
    await waitForDashboard(page);
  });

  await at(955, 'Tampilkan log audit sistem', async () => {
    await page.getByText('Riwayat Aktivitas & Audit Sistem').waitFor();
    await page.waitForTimeout(1000);
  });

  await at(970, 'Filter log aktivitas login', async () => {
    await clickButton(page, 'LOGIN');
    await page.waitForTimeout(900);
  });

  await at(985, 'Cari aktivitas pengguna', async () => {
    await fillPlaceholder(page, 'Cari pengguna, aksi, atau IP...', 'admin');
    await page.waitForTimeout(1000);
    await page.locator('input[placeholder="Cari pengguna, aksi, atau IP..."]').fill('');
  });

  await at(995, 'Buka detail salah satu log', async () => {
    await clickButton(page, 'Detail');
    await page.waitForTimeout(1000);
  });

  await at(1005, 'Tutup detail log', async () => {
    const close = page.locator('button', { hasText: '×' }).first();
    if (await close.isVisible().catch(() => false)) await close.click();
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
  });

  await at(1015, 'Buka dialog ekspor CSV', async () => {
    await clickButton(page, 'Ekspor CSV');
    await page.getByText('Ekspor Log Audit (CSV)').waitFor();
  });

  await at(1025, 'Unduh CSV audit', async () => {
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
    await clickButton(page, 'Unduh CSV');
    const download = await downloadPromise;
    if (download) console.log(`  unduhan: ${download.suggestedFilename()}`);
    await page.waitForTimeout(800);
  });

  await at(1035, 'Logout superadmin dan kembali ke halaman publik', async () => {
    await logout(page);
    await page.waitForTimeout(800);
  });

  await at(1045, 'Penutup demo', async () => {
    await page.mouse.move(720, 300, { steps: 25 });
  });

  const remaining = t0 + END_SECONDS * 1000 - Date.now();
  if (remaining > 0) await page.waitForTimeout(remaining);
  const elapsed = Math.round((Date.now() - t0) / 1000);
  console.log(`[${fmt(elapsed)}] ACTION: Demo selesai. Total aktual ${fmt(elapsed)}.`);
}

await main();
