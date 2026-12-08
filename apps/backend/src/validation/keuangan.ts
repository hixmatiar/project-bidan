import { z } from 'zod';
import { dateSchema, uuidSchema } from './common';

export const tagihanListSchema = z.object({
  status: z.string().max(20).optional(),
  dari: dateSchema.nullable().optional(),
  sampai: dateSchema.nullable().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional()
});

const optionalUuidSchema = z.preprocess(
  (val) => (val === '' || val === null ? undefined : val),
  uuidSchema.optional()
);

export const bayarSchema = z.object({
  jumlah: z.coerce.number().positive(),
  metode: z.enum(['TUNAI', 'TRANSFER', 'KARTU', 'QRIS', 'BPJS', 'ASURANSI']),
  jenis: z.enum(['UANG_MUKA', 'CICILAN', 'PELUNASAN']).default('PELUNASAN'),
  penjamin_id: optionalUuidSchema,
  kasir_staf_id: optionalUuidSchema
});

export const hargaSchema = z.object({
  harga: z.number().positive(),
  kelas_id: uuidSchema.optional(),
  penjamin_id: uuidSchema.optional(),
  berlaku_dari: dateSchema.optional(),
  alasan: z.string().trim().min(3, 'Alasan minimal 3 karakter').max(255)
});

export const hargaListSchema = z.object({
  riwayat_obat_page: z.coerce.number().int().min(1).optional(),
  riwayat_obat_limit: z.coerce.number().int().min(1).max(50).optional(),
  riwayat_layanan_page: z.coerce.number().int().min(1).optional(),
  riwayat_layanan_limit: z.coerce.number().int().min(1).max(50).optional()
});

export const refParams = z.object({
  ref_tipe: z
    .string()
    .transform((value) => value.toUpperCase())
    .pipe(z.enum(['LAYANAN', 'OBAT'], { message: 'ref_tipe harus LAYANAN atau OBAT' })),
  ref_id: uuidSchema
});

export const rekapPendapatanSchema = z.object({
  jenis_periode: z.enum(['HARIAN', 'BULANAN', 'KUSTOM']).optional().default('BULANAN'),
  dari: dateSchema.nullable().optional(),
  sampai: dateSchema.nullable().optional()
});

export type TagihanListInput = z.infer<typeof tagihanListSchema>;
export type RekapPendapatanInput = z.infer<typeof rekapPendapatanSchema>;
export type BayarBody = z.infer<typeof bayarSchema>;
export type HargaBody = z.infer<typeof hargaSchema>;
export type HargaListInput = z.infer<typeof hargaListSchema>;
export type RefParams = z.infer<typeof refParams>;
