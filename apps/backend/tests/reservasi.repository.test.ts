jest.mock('../src/db/pool', () => ({
  __esModule: true,
  default: { query: jest.fn() },
  SqlConnection: class SqlConnectionStub {}
}));

import pool from '../src/db/pool';
import ReservasiRepository from '../src/repositories/reservasi.repository';

const queryMock = pool.query as unknown as jest.Mock;

describe('ReservasiRepository.listJadwal', () => {
  beforeEach(() => {
    queryMock.mockReset();
    queryMock.mockResolvedValue({ recordset: [] });
  });

  test('menyertakan nama staf/unit/ruangan lewat LEFT JOIN dan tidak membatasi aktif = 1', async () => {
    await new ReservasiRepository().listJadwal(50, '2026-12-15');

    const [sql, params] = queryMock.mock.calls[0] as [string, Record<string, unknown>];
    expect(sql).toContain('LEFT JOIN [Staf]');
    expect(sql).toContain('LEFT JOIN [Unit_Pelayanan]');
    expect(sql).toContain('LEFT JOIN [Ruangan]');
    expect(sql).toContain('AS staf_nama');
    expect(sql).toContain('AS unit_nama');
    expect(sql).toContain('AS ruangan_nama');
    expect(sql).not.toContain('j.aktif = 1');
    expect(params).toEqual({ limit: 50, tanggal: '2026-12-15' });
  });
});
