import { randomUUID } from 'node:crypto';
import type sql from 'mssql';
import KlinisRepository from '../src/repositories/klinis.repository';
import InventarisRepository from '../src/repositories/inventaris.repository';
import db from '../src/db/pool';

describe('Fase 1 — Alur Tulis RME, Pemisahan Penyerahan Obat FEFO, Red-Flag Alergi, & Koreksi Append-Only', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('tetap menyimpan RME dan resep walaupun stok obat PMB kosong atau tidak mencukupi tanpa memotong stok dan tanpa menagih obat', async () => {
    const executedQueries: string[] = [];

    jest.spyOn(db, 'transaction').mockImplementation(async <T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> =>
      fn({} as sql.Transaction)
    );

    jest.spyOn(db, 'queryInTx').mockImplementation(async (_tx, text) => {
      executedQueries.push(text);
      if (text.includes('FROM [Pasien]')) {
        return { recordset: [{ pasien_id: '11111111-1111-1111-1111-111111111111' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Alergi_Kondisi]')) {
        return { recordset: [], rowsAffected: [0] } as never;
      }
      if (text.includes('FROM [Obat]') && text.includes('SELECT TOP 1')) {
        return {
          recordset: [
            {
              obat_id: '22222222-2222-2222-2222-222222222222',
              nama_generik: 'Asam Folat',
              nama_dagang: 'Folavit',
              golongan: 'SUPLEMEN'
            }
          ],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Staf]')) {
        return { recordset: [{ staf_id: '33333333-3333-3333-3333-333333333333' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Unit_Pelayanan]')) {
        return { recordset: [{ unit_id: '44444444-4444-4444-4444-444444444444' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Penjamin]')) {
        return { recordset: [{ penjamin_id: '55555555-5555-5555-5555-555555555555' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Reservasi]') && text.includes('SELECT TOP 1')) {
        return { recordset: [], rowsAffected: [0] } as never;
      }
      if (text.includes('today_iso')) {
        return { recordset: [{ today_iso: '2026-11-28' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Kunjungan] k') && text.includes('NOT IN')) {
        return { recordset: [], rowsAffected: [0] } as never;
      }
      if (text.includes('FROM [Diagnosa]')) {
        return {
          recordset: [
            {
              diagnosa_id: '66666666-6666-6666-6666-666666666666',
              kode_icd: 'Z34.8',
              nama: 'Pengawasan Kehamilan Normal Rutin (ANC Terpadu)'
            }
          ],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Layanan_Medis]')) {
        return { recordset: [{ layanan_id: '77777777-7777-7777-7777-777777777777' }], rowsAffected: [1] } as never;
      }
      if (text.includes('total_batch')) {
        // Stok hanya 3, padahal diresepkan 10 -> simpanRme tetap berhasil!
        return { recordset: [{ total_batch: 3, stok_col: 3 }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Harga_Layanan]')) {
        return { recordset: [{ harga: 50000 }], rowsAffected: [1] } as never;
      }
      if (text.includes('SELECT CAST') && text.includes('FROM [Tagihan]')) {
        return { recordset: [{ total: 50000 }], rowsAffected: [1] } as never;
      }
      return { recordset: [], rowsAffected: [1] } as never;
    });

    const repo = new KlinisRepository();
    const res = await repo.simpanRme({
      pasien_id: '11111111-1111-1111-1111-111111111111',
      keluhan: 'Kontrol kehamilan trimester 2',
      kode_icd10: 'Z34.8',
      diagnosa: 'Pengawasan Kehamilan Normal Rutin (ANC Terpadu)',
      resep_obat: [{ obat_id: '22222222-2222-2222-2222-222222222222', qty: 10 }],
      stafId: '33333333-3333-3333-3333-333333333333'
    });

    expect(res.resep_id).toBeTruthy();
    expect(res.resep_items).toEqual([
      {
        obat_id: '22222222-2222-2222-2222-222222222222',
        qty_diminta: 10,
        stok_tersedia: 3,
        status_penyerahan: 'BELUM_DISERAHKAN'
      }
    ]);
    // Tidak memotong Stok_Batch, tidak membuat Pengeluaran_Obat, dan tidak menagih obat saat RME disimpan
    expect(executedQueries.some((q) => q.includes('UPDATE [Stok_Batch]'))).toBe(false);
    expect(executedQueries.some((q) => q.includes('INSERT INTO [Pengeluaran_Obat]'))).toBe(false);
    expect(executedQueries.some((q) => q.includes('INSERT INTO [Tagihan_Rincian]') && q.includes('@oid'))).toBe(false);
  });

  test('menolak simpan resep bila obat cocok dengan Alergi_Kondisi aktif pasien tanpa override (ERR-RME-01 & ERR-RME-02)', async () => {
    const pasienId = randomUUID().toUpperCase();
    const obatId = randomUUID().toUpperCase();

    jest.spyOn(db, 'transaction').mockImplementation(async <T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> =>
      fn({} as sql.Transaction)
    );

    jest.spyOn(db, 'queryInTx').mockImplementation(async (_tx, text) => {
      if (text.includes('FROM [Pasien]')) {
        return { recordset: [{ pasien_id: pasienId }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Alergi_Kondisi]')) {
        return {
          recordset: [{ obat_id: obatId, nama: 'Amoksisilin / Penisilin', kategori: 'ALERGI_OBAT' }],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Obat]')) {
        return {
          recordset: [
            { obat_id: obatId, nama_generik: 'Amoksisilin', nama_dagang: 'Amoxsan', golongan: 'KERAS' }
          ],
          rowsAffected: [1]
        } as never;
      }
      return { recordset: [], rowsAffected: [0] } as never;
    });

    const repo = new KlinisRepository();

    // 1. Tanpa override -> ERR-RME-01
    await expect(
      repo.simpanRme({
        pasien_id: pasienId,
        keluhan: 'Nyeri luka perineum',
        resep_obat: [{ obat_id: obatId, qty: 1 }],
        stafId: randomUUID().toUpperCase()
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      errorId: 'ERR-RME-01'
    });

    // 2. override_alergi = true tetapi alasan kosong -> ERR-RME-02
    await expect(
      repo.simpanRme({
        pasien_id: pasienId,
        keluhan: 'Nyeri luka perineum',
        override_alergi: true,
        alasan_override: '',
        resep_obat: [{ obat_id: obatId, qty: 1 }],
        stafId: randomUUID().toUpperCase()
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      errorId: 'ERR-RME-02'
    });
  });

  test('penyerahan obat resep memotong stok secara FEFO lintas beberapa batch, mencatat Mutasi_Stok, dan menambah Tagihan hanya sejumlah yang diserahkan PMB', async () => {
    const resepId = randomUUID().toUpperCase();
    const kunjunganId = randomUUID().toUpperCase();
    const obatId = randomUUID().toUpperCase();
    const batchNear = randomUUID().toUpperCase();
    const batchFar = randomUUID().toUpperCase();
    const gudangId = randomUUID().toUpperCase();
    const tagihanId = randomUUID().toUpperCase();
    const stafId = randomUUID().toUpperCase();

    const deductedBatches: Array<{ batchId: string; ambil: number }> = [];
    const mutasiRecorded: Array<{ batchId: string; qty: number }> = [];
    let billedQty = 0;

    jest.spyOn(db, 'query').mockResolvedValue({ recordset: [], rowsAffected: [0] } as never);
    jest.spyOn(db, 'transaction').mockImplementation(async <T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> =>
      fn({} as sql.Transaction)
    );

    jest.spyOn(db, 'queryInTx').mockImplementation(async (_tx, text, params = {}) => {
      if (text.includes('FROM [Resep] WITH (UPDLOCK, ROWLOCK)')) {
        return {
          recordset: [{ resep_id: resepId, kunjungan_id: kunjunganId, tanggal: '2026-11-28', status_penyerahan: 'BELUM_DISERAHKAN' }],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Kunjungan] WHERE kunjungan_id')) {
        return { recordset: [{ koreksi_dari_id: null }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Resep_Detail] rd WITH (UPDLOCK, ROWLOCK)')) {
        return {
          recordset: [{
            obat_id: obatId,
            nama_obat: 'Tablet Tambah Darah',
            jumlah: 7,
            qty_diserahkan: 0,
            qty_ditebus_luar: 0,
            status_penyerahan: 'BELUM_DISERAHKAN'
          }],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Stok_Batch] sb WITH (UPDLOCK, ROWLOCK)')) {
        return {
          recordset: [
            { batch_id: batchNear, gudang_id: gudangId, jumlah: 4 },
            { batch_id: batchFar, gudang_id: gudangId, jumlah: 10 }
          ],
          rowsAffected: [2]
        } as never;
      }
      if (text.includes('UPDATE [Stok_Batch]') && text.includes('jumlah = jumlah - @ambil')) {
        deductedBatches.push({ batchId: String(params.bid), ambil: Number(params.ambil) });
        return { recordset: [], rowsAffected: [1] } as never;
      }
      if (text.includes('INSERT INTO [Mutasi_Stok]')) {
        mutasiRecorded.push({ batchId: String(params.bid), qty: Number(params.ambil) });
        return { recordset: [], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Tagihan]')) {
        return { recordset: [{ tagihan_id: tagihanId, status: 'BELUM_LUNAS' }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Harga_Obat]')) return { recordset: [{ harga_jual: 15000 }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Tagihan_Rincian]')) return { recordset: [], rowsAffected: [0] } as never;
      if (text.includes('INSERT INTO [Tagihan_Rincian]')) {
        billedQty += Number(params.qty ?? 0);
        return { recordset: [], rowsAffected: [1] } as never;
      }
      return { recordset: [], rowsAffected: [1] } as never;
    });

    const invRepo = new InventarisRepository();
    const res = await invRepo.prosesPenyerahanResep({
      resepId,
      stafId,
      items: [{ obat_id: obatId, aksi: 'SERAHKAN_PMB', qty: 7 }]
    });

    expect(deductedBatches).toEqual([
      { batchId: batchNear, ambil: 4 },
      { batchId: batchFar, ambil: 3 }
    ]);
    expect(mutasiRecorded).toEqual([
      { batchId: batchNear, qty: 4 },
      { batchId: batchFar, qty: 3 }
    ]);
    expect(billedQty).toBe(7);
    expect(res.status_penyerahan).toBe('SUDAH_DISERAHKAN');
  });

  test('hanya menutup reservasi yang dipilih, bukan semua reservasi terbuka pasien', async () => {
    const pasienId = randomUUID().toUpperCase();
    const reservasiA = randomUUID().toUpperCase();
    const layananId = randomUUID().toUpperCase();
    const stafId = randomUUID().toUpperCase();
    const reservasiUpdates: Array<{ text: string; params: Record<string, unknown> }> = [];
    const openReservationScans: string[] = [];

    jest.spyOn(db, 'transaction').mockImplementation(async <T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> =>
      fn({} as sql.Transaction)
    );

    jest.spyOn(db, 'queryInTx').mockImplementation(async (_tx, text, params = {}) => {
      if (text.includes('FROM [Pasien]')) return { recordset: [{ pasien_id: pasienId }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Reservasi]') && text.includes('SELECT TOP 1')) {
        if (text.includes("status IN ('MENUNGGU', 'DIPANGGIL')")) openReservationScans.push(text);
        return { recordset: [{ reservasi_id: reservasiA, layanan_id: layananId }], rowsAffected: [1] } as never;
      }
      if (text.includes('FROM [Staf]')) return { recordset: [{ staf_id: stafId }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Unit_Pelayanan]')) return { recordset: [{ unit_id: randomUUID().toUpperCase() }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Penjamin]')) return { recordset: [{ penjamin_id: randomUUID().toUpperCase() }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Diagnosa]')) {
        return {
          recordset: [{ diagnosa_id: randomUUID().toUpperCase(), kode_icd: 'Z34.8', nama: 'Pengawasan Kehamilan Normal Rutin' }],
          rowsAffected: [1]
        } as never;
      }
      if (text.includes('FROM [Layanan_Medis]')) return { recordset: [{ layanan_id: layananId }], rowsAffected: [1] } as never;
      if (text.includes('FROM [Kunjungan] k') && text.includes('NOT IN')) return { recordset: [], rowsAffected: [0] } as never;
      if (text.includes('UPDATE [Reservasi]')) {
        reservasiUpdates.push({ text, params });
        return { recordset: [], rowsAffected: [1] } as never;
      }
      return { recordset: [], rowsAffected: [1] } as never;
    });

    const repo = new KlinisRepository();
    await repo.simpanRme({
      pasien_id: pasienId,
      reservasi_id: reservasiA,
      layanan_id: layananId,
      keluhan: 'Kontrol kehamilan',
      kode_icd10: 'Z34.8',
      stafId
    });

    expect(reservasiUpdates).toHaveLength(1);
    const firstUpdate = reservasiUpdates[0]!;
    expect(firstUpdate.params.rsvId).toBe(reservasiA);
    expect(firstUpdate.text).not.toContain('pasien_id');

    reservasiUpdates.length = 0;
    await repo.simpanRme({
      pasien_id: pasienId,
      layanan_id: layananId,
      keluhan: 'Kontrol kehamilan tanpa reservasi',
      kode_icd10: 'Z34.8',
      stafId
    });

    expect(reservasiUpdates).toHaveLength(0);
    expect(openReservationScans).toHaveLength(0);
  });
});
