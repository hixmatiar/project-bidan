import cron from 'node-cron';
import config from '../config/env';
import db from '../db/pool';
import { isMailerEnabled, sendMail, urlSistemPublik } from './mailer';
import {
  renderLaporanMingguanEmailHtml,
  renderOtpEmailHtml,
  renderPengingatEmailHtml,
  SUBJECT_LAPORAN_MINGGUAN,
  SUBJECT_OTP_EMAIL,
  SUBJECT_PENGINGAT_EMAIL,
  type LaporanMingguanEmailParams,
  type LaporanMingguanHarianItem
} from './emailTemplates';

const TZ = 'Asia/Jakarta';
const tasks: Array<ReturnType<typeof cron.schedule>> = [];

const enqueueReservasi = async (): Promise<number> => {
  const result = await db.query<{ jumlah: number }>(
    `INSERT INTO [Notifikasi_Log] (reservasi_id, jenis, tujuan, pesan, status, retry_count, waktu_kirim)
     SELECT r.reservasi_id, 'PENGINGAT_RESERVASI', p.email,
            'Pengingat reservasi besok ' + CONVERT(VARCHAR(10), j.tanggal, 105) +
            ' pukul ' + CONVERT(VARCHAR(5), j.jam_mulai) + ' (' + ISNULL(l.nama, 'layanan') + ').',
            'ANTRE', 0, SYSDATETIME()
       FROM [Reservasi] r
       JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
       JOIN [Pasien] p ON p.pasien_id = r.pasien_id
       LEFT JOIN [Layanan_Medis] l ON l.layanan_id = r.layanan_id
      WHERE j.tanggal = CAST(DATEADD(DAY, 1, SYSDATETIME()) AS DATE)
        AND r.status = 'MENUNGGU'
        AND p.email IS NOT NULL
        AND NOT EXISTS (
              SELECT 1 FROM [Notifikasi_Log] n
               WHERE n.reservasi_id = r.reservasi_id
                 AND n.jenis = 'PENGINGAT_RESERVASI'
                 AND n.created_at >= CAST(SYSDATETIME() AS DATE));
     SELECT @@ROWCOUNT AS jumlah;`,
    {}
  );
  return result.recordset[0]?.jumlah ?? 0;
};

const enqueueKontrolKb = async (): Promise<number> => {
  const result = await db.query<{ jumlah: number }>(
    `INSERT INTO [Notifikasi_Log] (jenis, tujuan, pesan, status, retry_count, waktu_kirim)
     SELECT 'PENGINGAT_KB', p.email,
            'Pengingat kontrol KB besok (' + CONVERT(VARCHAR(10), kb.kontrol_berikutnya, 105) + ').',
            'ANTRE', 0, SYSDATETIME()
       FROM [Pelayanan_KB] kb
       JOIN [Pasien] p ON p.pasien_id = kb.pasien_id
      WHERE kb.kontrol_berikutnya = CAST(DATEADD(DAY, 1, SYSDATETIME()) AS DATE)
        AND p.email IS NOT NULL
        AND NOT EXISTS (
              SELECT 1 FROM [Notifikasi_Log] n
               WHERE n.jenis = 'PENGINGAT_KB'
                 AND n.tujuan = p.email
                 AND n.created_at >= CAST(SYSDATETIME() AS DATE));
     SELECT @@ROWCOUNT AS jumlah;`,
    {}
  );
  return result.recordset[0]?.jumlah ?? 0;
};

// ponytail: kontrol neonatal diasumsikan H+28 dari tanggal lahir; ubah bila jadwal resmi berbeda
const enqueueNeonatal = async (): Promise<number> => {
  const result = await db.query<{ jumlah: number }>(
    `INSERT INTO [Notifikasi_Log] (jenis, tujuan, pesan, status, retry_count, waktu_kirim)
     SELECT 'KONTROL_NEONATAL', p.email,
            'Pengingat kontrol neonatal besok untuk bayi ' + p.nama + '.',
            'ANTRE', 0, SYSDATETIME()
       FROM [Bayi_Lahir] b
       JOIN [Pasien] p ON p.pasien_id = b.pasien_id
      WHERE CAST(DATEADD(DAY, 28, p.tgl_lahir) AS DATE) = CAST(DATEADD(DAY, 1, SYSDATETIME()) AS DATE)
        AND p.email IS NOT NULL
        AND NOT EXISTS (
              SELECT 1 FROM [Notifikasi_Log] n
               WHERE n.jenis = 'KONTROL_NEONATAL'
                 AND n.tujuan = p.email
                 AND n.created_at >= CAST(SYSDATETIME() AS DATE));
     SELECT @@ROWCOUNT AS jumlah;`,
    {}
  );
  return result.recordset[0]?.jumlah ?? 0;
};

export const runDailyReminders = async (): Promise<void> => {
  try {
    const [reservasi, kb, neonatal] = await Promise.all([
      enqueueReservasi(),
      enqueueKontrolKb(),
      enqueueNeonatal()
    ]);
    console.log(`[cron] pengingat H-1: reservasi=${reservasi}, kb=${kb}, neonatal=${neonatal}`);
  } catch (err) {
    console.error('[cron] gagal menyiapkan pengingat H-1:', err instanceof Error ? err.message : err);
  }
};

export const flushQueue = async (): Promise<void> => {
  if (!isMailerEnabled()) {
    return;
  }
  try {
    const pending = await db.query<{
      notif_id: string;
      tujuan: string;
      jenis: string;
      pesan: string;
      pasien_nama: string | null;
      nomor_antrean: string | null;
      nama_layanan: string | null;
      tanggal_kunjungan: string | null;
      sesi_praktik: string | null;
    }>(
      `SELECT TOP 50
              n.notif_id,
              n.tujuan,
              n.jenis,
              n.pesan,
              pInfo.nama AS pasien_nama,
              CASE
                WHEN r.nomor_antrean IS NOT NULL THEN 'A' + RIGHT('000' + CAST(r.nomor_antrean AS VARCHAR(10)), 3)
                ELSE NULL
              END AS nomor_antrean,
              l.nama AS nama_layanan,
              CONVERT(VARCHAR(10), j.tanggal, 105) AS tanggal_kunjungan,
              CASE
                WHEN j.jam_mulai IS NOT NULL AND j.jam_selesai IS NOT NULL
                THEN LEFT(CONVERT(VARCHAR(8), j.jam_mulai, 108), 5) + ' - ' + LEFT(CONVERT(VARCHAR(8), j.jam_selesai, 108), 5) + ' WIB'
                ELSE NULL
              END AS sesi_praktik
         FROM [Notifikasi_Log] n
         LEFT JOIN [Reservasi] r ON r.reservasi_id = n.reservasi_id
         LEFT JOIN [Jadwal_Praktik] j ON j.jadwal_id = r.jadwal_id
         LEFT JOIN [Layanan_Medis] l ON l.layanan_id = r.layanan_id
         OUTER APPLY (
           SELECT TOP 1 ps.nama
             FROM [Pasien] ps
            WHERE (r.pasien_id IS NOT NULL AND ps.pasien_id = r.pasien_id)
               OR (r.pasien_id IS NULL AND ps.email = n.tujuan)
            ORDER BY CASE WHEN ps.pasien_id = r.pasien_id THEN 0 ELSE 1 END ASC
         ) pInfo
        WHERE n.status = 'ANTRE' AND n.waktu_kirim <= SYSDATETIME()
        ORDER BY n.waktu_kirim ASC`,
      {}
    );

    const urlSistem = urlSistemPublik();

    for (const row of pending.recordset) {
      let subject = row.jenis;
      let html: string | undefined;

      if (row.jenis === 'OTP_RESET') {
        const otpMatch = String(row.pesan ?? '').match(/(\d{6})/);
        if (otpMatch?.[1]) {
          subject = SUBJECT_OTP_EMAIL;
          html = renderOtpEmailHtml({
            kodeOtp: otpMatch[1],
            urlSistem
          });
        }
      } else {
        subject = SUBJECT_PENGINGAT_EMAIL;
        const defaultLayanan =
          row.jenis === 'PENGINGAT_KB'
            ? 'Pelayanan Keluarga Berencana (KB)'
            : row.jenis === 'KONTROL_NEONATAL'
            ? 'Kontrol Neonatal & Tumbuh Kembang Bayi'
            : 'Pemeriksaan Kebidanan';
        const dateMatch = String(row.pesan ?? '').match(/(\d{2}-\d{2}-\d{4})/);
        html = renderPengingatEmailHtml({
          namaPasien: row.pasien_nama ?? 'Pasien',
          nomorAntrean: row.nomor_antrean ?? 'A001',
          namaLayanan: row.nama_layanan ?? defaultLayanan,
          tanggalKunjungan: row.tanggal_kunjungan ?? dateMatch?.[1] ?? new Date().toLocaleDateString('id-ID'),
          sesiPraktik: row.sesi_praktik ?? '08:00 - 12:00 WIB',
          urlSistem
        });
      }

      const terkirim = await sendMail(row.tujuan, subject, row.pesan, html);
      await db.query(
        `UPDATE [Notifikasi_Log]
            SET status = @status,
                retry_count = retry_count + @inc,
                waktu_kirim = DATEADD(MINUTE, 15, SYSDATETIME())
          WHERE notif_id = @id`,
        {
          id: row.notif_id,
          status: terkirim ? 'TERKIRIM' : 'ANTRE',
          inc: terkirim ? 0 : 1
        }
      );
    }
  } catch (err) {
    console.error('[cron] gagal memproses antrean notifikasi:', err instanceof Error ? err.message : err);
  }
};

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
] as const;

const formatHariIndonesia = (tanggalIso: string): string => {
  const dt = new Date(`${tanggalIso}T00:00:00Z`);
  return HARI_ID[dt.getUTCDay()] ?? tanggalIso;
};

const formatTanggalIndonesia = (tanggalIso: string): string => {
  const [tahun, bulan, hari] = tanggalIso.split('-');
  const idxBulan = Number(bulan) - 1;
  const namaBulan = BULAN_ID[idxBulan] ?? bulan;
  return `${hari} ${namaBulan} ${tahun}`;
};

export interface WeeklyRecapPayload {
  subject: string;
  text: string;
  html: string;
  data: LaporanMingguanEmailParams;
}

interface WeeklyRecapDbRow {
  tanggal: string;
  kunjungan: number;
  pendapatan: number;
}

export const buildWeeklyRecapPayload = async (): Promise<WeeklyRecapPayload> => {
  const rekap = await db.query<WeeklyRecapDbRow>(
    `WITH HariSeri AS (
       SELECT 0 AS idx UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
       UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
     ),
     Tanggal AS (
       SELECT DATEADD(DAY, idx - 7, CAST(SYSDATETIME() AS DATE)) AS tanggal
         FROM HariSeri
     ),
     KunjunganPerHari AS (
       SELECT CAST(k.tgl_masuk AS DATE) AS tanggal, COUNT(*) AS kunjungan
         FROM [Kunjungan] k
         LEFT JOIN [Reservasi] r ON r.reservasi_id = k.reservasi_id
        WHERE k.koreksi_dari_id IS NULL
          AND k.status <> 'BATAL'
          AND (r.reservasi_id IS NULL OR r.status NOT IN ('BATAL', 'DIBATALKAN'))
          AND k.tgl_masuk >= DATEADD(DAY, -7, CAST(SYSDATETIME() AS DATE))
          AND k.tgl_masuk < CAST(SYSDATETIME() AS DATE)
        GROUP BY CAST(k.tgl_masuk AS DATE)
     ),
     PendapatanPerHari AS (
       SELECT CAST(pb.waktu_bayar AS DATE) AS tanggal, ISNULL(SUM(pb.jumlah), 0) AS pendapatan
         FROM [Pembayaran] pb
        INNER JOIN [Tagihan] t ON t.tagihan_id = pb.tagihan_id
        INNER JOIN [Kunjungan] k ON k.kunjungan_id = t.kunjungan_id
         LEFT JOIN [Reservasi] r ON r.reservasi_id = k.reservasi_id
        WHERE t.status = 'LUNAS'
          AND k.status <> 'BATAL'
          AND (r.reservasi_id IS NULL OR r.status NOT IN ('BATAL', 'DIBATALKAN'))
          AND pb.waktu_bayar >= DATEADD(DAY, -7, CAST(SYSDATETIME() AS DATE))
          AND pb.waktu_bayar < CAST(SYSDATETIME() AS DATE)
        GROUP BY CAST(pb.waktu_bayar AS DATE)
     )
     SELECT CONVERT(VARCHAR(10), t.tanggal, 23) AS tanggal,
            ISNULL(k.kunjungan, 0) AS kunjungan,
            ISNULL(p.pendapatan, 0) AS pendapatan
       FROM Tanggal t
       LEFT JOIN KunjunganPerHari k ON k.tanggal = t.tanggal
       LEFT JOIN PendapatanPerHari p ON p.tanggal = t.tanggal
      ORDER BY t.tanggal ASC`,
    {}
  );

  const rows = rekap.recordset;
  const tglMulaiIso = rows[0]?.tanggal ?? '';
  const tglSelesaiIso = rows[rows.length - 1]?.tanggal ?? '';

  const rincianHarian: LaporanMingguanHarianItem[] = rows.map((row) => ({
    hari: formatHariIndonesia(String(row.tanggal)),
    kunjungan: Number(row.kunjungan ?? 0),
    pendapatan: Number(row.pendapatan ?? 0)
  }));

  const totalKunjungan = rincianHarian.reduce((sum, item) => sum + item.kunjungan, 0);
  const totalPendapatan = rincianHarian.reduce((sum, item) => sum + item.pendapatan, 0);
  const tglMulai = tglMulaiIso ? formatTanggalIndonesia(tglMulaiIso) : '-';
  const tglSelesai = tglSelesaiIso ? formatTanggalIndonesia(tglSelesaiIso) : '-';
  const dashboardUrl = `${urlSistemPublik().replace(/\/$/, '')}/app/dashboard`;

  const data: LaporanMingguanEmailParams = {
    tglMulai,
    tglSelesai,
    totalKunjungan,
    totalPendapatan,
    rincianHarian,
    dashboardUrl
  };

  const html = renderLaporanMingguanEmailHtml(data);
  const textLines = [
    `Laporan Mingguan - Praktek Mandiri Bidan Ria Indrasti J., S.Keb`,
    `Periode: ${tglMulai} sampai ${tglSelesai}`,
    '',
    ...rincianHarian.map(
      (item) =>
        `- ${item.hari}: ${item.kunjungan} kunjungan | Rp ${Math.round(item.pendapatan).toLocaleString('id-ID')}`
    ),
    '',
    `Total Kunjungan: ${totalKunjungan}`,
    `Total Pendapatan: Rp ${Math.round(totalPendapatan).toLocaleString('id-ID')}`,
    `Dashboard: ${dashboardUrl}`
  ];

  return {
    subject: SUBJECT_LAPORAN_MINGGUAN,
    text: textLines.join('\n'),
    html,
    data
  };
};

export const sendWeeklyRecap = async (): Promise<void> => {
  const tujuan = config.SENDER_EMAIL ?? config.SMTP_USER;
  if (!isMailerEnabled() || !tujuan) {
    return;
  }
  try {
    const payload = await buildWeeklyRecapPayload();
    await sendMail(tujuan, payload.subject, payload.text, payload.html);
  } catch (err) {
    console.error('[cron] gagal mengirim rekap mingguan:', err instanceof Error ? err.message : err);
  }
};

export const startJobs = (): void => {
  if (config.NODE_ENV === 'test') {
    return;
  }

  tasks.push(
    cron.schedule('0 8 * * *', () => { void runDailyReminders(); }, { timezone: TZ }),
    cron.schedule('*/5 * * * *', () => { void flushQueue(); }, { timezone: TZ }),
    cron.schedule('0 7 * * 1', () => { void sendWeeklyRecap(); }, { timezone: TZ })
  );

  console.log('[cron] background jobs aktif (Asia/Jakarta)');
};

export const stopJobs = (): void => {
  for (const task of tasks) {
    task.stop();
  }
  tasks.length = 0;
};
