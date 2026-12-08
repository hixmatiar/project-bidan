jest.mock('../src/db/pool', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
    execute: jest.fn(),
    transaction: jest.fn(),
    close: jest.fn(),
    connect: jest.fn()
  }
}));

jest.mock('../src/jobs/mailer', () => ({
  __esModule: true,
  isMailerEnabled: jest.fn(),
  sendMail: jest.fn(),
  urlSistemPublik: jest.fn(() => 'https://pmb-ria.example.id')
}));

import db from '../src/db/pool';
import { buildWeeklyRecapPayload, sendWeeklyRecap } from '../src/jobs/cron';
import {
  renderLaporanMingguanEmailHtml,
  SUBJECT_LAPORAN_MINGGUAN
} from '../src/jobs/emailTemplates';
import { isMailerEnabled, sendMail } from '../src/jobs/mailer';

const mockedQuery = db.query as jest.Mock;
const mockedIsMailerEnabled = isMailerEnabled as jest.Mock;
const mockedSendMail = sendMail as jest.Mock;

describe('Laporan Mingguan Email & Cron Job', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renderLaporanMingguanEmailHtml merender template sesuai data nyata tanpa placeholder tersisa', () => {
    const html = renderLaporanMingguanEmailHtml({
      tglMulai: '30 November 2026',
      tglSelesai: '06 Desember 2026',
      totalKunjungan: 30,
      totalPendapatan: 4843500,
      dashboardUrl: 'https://pmb-ria.example.id/app/dashboard',
      rincianHarian: [
        { hari: 'Senin', kunjungan: 5, pendapatan: 1620500 },
        { hari: 'Selasa', kunjungan: 8, pendapatan: 860500 },
        { hari: 'Rabu', kunjungan: 8, pendapatan: 1980500 },
        { hari: 'Kamis', kunjungan: 8, pendapatan: 382000 },
        { hari: 'Jumat', kunjungan: 0, pendapatan: 0 },
        { hari: 'Sabtu', kunjungan: 1, pendapatan: 0 },
        { hari: 'Minggu', kunjungan: 0, pendapatan: 0 }
      ]
    });

    expect(html).toContain('Ringkasan Aktivitas Mingguan');
    expect(html).toContain('Periode <strong>30 November 2026</strong> sampai <strong>06 Desember 2026</strong>');
    expect(html).toContain('Rincian Per Hari');
    expect(html).toContain('Rp 1.620.500');
    expect(html).toContain('Rp 1.980.500');
    expect(html).toContain('Rp 4.843.500');
    expect(html).toContain('>30<');
    expect(html).toContain('background:#FDFCFF;');
    expect(html).toContain('background:#F9F7FE;');
    expect(html).toContain('href="https://pmb-ria.example.id/app/dashboard"');
    expect(html).toContain('Lihat Dashboard Lengkap');

    // Tidak boleh ada angka contoh mock template maupun placeholder mentah yang tersisa
    expect(html).not.toContain('112.500');
    expect(html).not.toContain('137.500');
    expect(html.match(/\{[a-z0-9_]+\}/gi)).toBeNull();
  });

  test('renderLaporanMingguanEmailHtml melakukan escape HTML pada input string', () => {
    const html = renderLaporanMingguanEmailHtml({
      tglMulai: '<script>alert(1)</script>',
      tglSelesai: '06 Desember 2026',
      totalKunjungan: 1,
      totalPendapatan: 50000,
      dashboardUrl: 'https://pmb.local/"onclick="x()',
      rincianHarian: [{ hari: '<b>Senin</b>', kunjungan: 1, pendapatan: 50000 }]
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Senin&lt;/b&gt;');
    expect(html).toContain('&quot;onclick=&quot;x()');
  });

  test('buildWeeklyRecapPayload menghitung agregasi 7 hari dari query database', async () => {
    mockedQuery.mockResolvedValueOnce({
      recordset: [
        { tanggal: '2026-11-30', kunjungan: 5, pendapatan: 1620500 },
        { tanggal: '2026-12-01', kunjungan: 8, pendapatan: 860500 },
        { tanggal: '2026-12-02', kunjungan: 8, pendapatan: 1980500 },
        { tanggal: '2026-12-03', kunjungan: 8, pendapatan: 382000 },
        { tanggal: '2026-12-04', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-05', kunjungan: 1, pendapatan: 0 },
        { tanggal: '2026-12-06', kunjungan: 0, pendapatan: 0 }
      ]
    });

    const payload = await buildWeeklyRecapPayload();

    expect(mockedQuery).toHaveBeenCalledTimes(1);
    const sqlText = String(mockedQuery.mock.calls[0][0]);
    expect(sqlText).toContain("t.status = 'LUNAS'");
    expect(sqlText).toContain("k.status <> 'BATAL'");

    expect(payload.subject).toBe(SUBJECT_LAPORAN_MINGGUAN);
    expect(payload.data.tglMulai).toBe('30 November 2026');
    expect(payload.data.tglSelesai).toBe('06 Desember 2026');
    expect(payload.data.totalKunjungan).toBe(30);
    expect(payload.data.totalPendapatan).toBe(4843500);
    expect(payload.data.rincianHarian).toHaveLength(7);
    expect(payload.data.rincianHarian[0]).toEqual({
      hari: 'Senin',
      kunjungan: 5,
      pendapatan: 1620500
    });
    expect(payload.data.rincianHarian[6]).toEqual({
      hari: 'Minggu',
      kunjungan: 0,
      pendapatan: 0
    });
    expect(payload.html).toContain('Rp 4.843.500');
    expect(payload.text).toContain('Total Kunjungan: 30');
    expect(payload.text).toContain('Total Pendapatan: Rp 4.843.500');
  });

  test('sendWeeklyRecap mengirim email HTML ketika mailer aktif', async () => {
    mockedIsMailerEnabled.mockReturnValue(true);
    mockedSendMail.mockResolvedValue(true);
    mockedQuery.mockResolvedValueOnce({
      recordset: [
        { tanggal: '2026-11-30', kunjungan: 2, pendapatan: 150000 },
        { tanggal: '2026-12-01', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-02', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-03', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-04', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-05', kunjungan: 0, pendapatan: 0 },
        { tanggal: '2026-12-06', kunjungan: 0, pendapatan: 0 }
      ]
    });

    await sendWeeklyRecap();

    expect(mockedSendMail).toHaveBeenCalledTimes(1);
    const [, subject, text, html] = mockedSendMail.mock.calls[0] as [
      string,
      string,
      string,
      string
    ];
    expect(subject).toBe(SUBJECT_LAPORAN_MINGGUAN);
    expect(text).toContain('Total Kunjungan: 2');
    expect(html).toContain('Rp 150.000');
    expect(html).toContain('Ringkasan Aktivitas Mingguan');
  });

  test('sendWeeklyRecap tidak melakukan query atau kirim email saat mailer nonaktif', async () => {
    mockedIsMailerEnabled.mockReturnValue(false);

    await sendWeeklyRecap();

    expect(mockedQuery).not.toHaveBeenCalled();
    expect(mockedSendMail).not.toHaveBeenCalled();
  });
});
