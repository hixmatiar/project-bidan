import { rmeSimpanSchema } from '../../src/validation/klinis';
import { todayIsoWib } from '../../src/validation/common';

const offsetDate = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const base = {
  pasien_id: '11111111-1111-1111-1111-111111111111',
  keluhan: 'Kontrol kehamilan'
};

describe('validasi tgl_kontrol_ulang RME', () => {
  const today = todayIsoWib();

  test('menolak tanggal kontrol ulang di masa lalu', () => {
    const result = rmeSimpanSchema.safeParse({
      ...base,
      tgl_kontrol_ulang: offsetDate(today, -1)
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path.includes('tgl_kontrol_ulang'))).toBe(true);
  });

  test('menerima hari ini dan besok', () => {
    expect(rmeSimpanSchema.safeParse({ ...base, tgl_kontrol_ulang: today }).success).toBe(true);
    expect(rmeSimpanSchema.safeParse({ ...base, tgl_kontrol_ulang: offsetDate(today, 1) }).success).toBe(true);
  });

  test('menerima kosong dan menolak format tidak valid', () => {
    expect(rmeSimpanSchema.safeParse(base).success).toBe(true);
    expect(rmeSimpanSchema.safeParse({ ...base, tgl_kontrol_ulang: '' }).success).toBe(true);
    expect(rmeSimpanSchema.safeParse({ ...base, tgl_kontrol_ulang: '03-12-2026' }).success).toBe(false);
  });

  test('default respirasi/SpO2 dan menerima nilai input', () => {
    const defaults = rmeSimpanSchema.parse(base);
    expect(defaults.frekuensi_napas).toBe(20);
    expect(defaults.spo2).toBe(98);

    const custom = rmeSimpanSchema.parse({ ...base, frekuensi_napas: '23', spo2: '96' });
    expect(custom.frekuensi_napas).toBe(23);
    expect(custom.spo2).toBe(96);
  });
});
