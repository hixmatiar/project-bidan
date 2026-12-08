import { z } from 'zod';
import { dateSchema } from './common';

export const TIPE_KONTEN_VALUES = ['TESTIMONI', 'EDUKASI'] as const;

export const TESTIMONI_NAME_ERROR_MSG =
  'Nama pemberi testimoni wajib diisi (2–100 karakter) dan hanya boleh berisi huruf, spasi, titik, tanda hubung, atau apostrof.';

export const isValidTestimoniName = (val: string): boolean => {
  const trimmed = val.trim();
  if (trimmed.length < 2 || trimmed.length > 100) return false;
  if (!/[A-Za-zÀ-ÿ]/.test(trimmed)) return false;
  if (!/^[A-Za-zÀ-ÿ.'\-\s]+$/.test(trimmed)) return false;
  return true;
};

// Alias kompatibilitas bila diimpor tempat lain
export const isValidTestimoniInitials = isValidTestimoniName;

export const periodeSchema = z.object({
  jenis_periode: z.enum(['HARIAN', 'BULANAN']).optional(),
  dari: dateSchema.optional(),
  sampai: dateSchema.optional(),
  pembanding_dari: dateSchema.optional(),
  pembanding_sampai: dateSchema.optional(),
  format: z.enum(['PDF', 'EXCEL', 'JSON']).optional(),
  limit: z.coerce.number().int().min(1).max(50000).optional()
});

export const kontenSchema = z
  .object({
    tipe: z.enum(TIPE_KONTEN_VALUES),
    judul: z.string().trim().min(1, 'Judul wajib diisi').max(150, 'Judul maksimal 150 karakter'),
    isi: z.string().trim().min(1, 'Isi konten wajib diisi'),
    media_url: z.string().max(255).default(''),
    urutan: z.coerce.number().int().min(0).default(0),
    terbit: z.boolean().default(true)
  })
  .superRefine((val, ctx) => {
    if (val.tipe === 'TESTIMONI' && !isValidTestimoniName(val.judul)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['judul'],
        message: TESTIMONI_NAME_ERROR_MSG
      });
    }
  });

export const kontenUpdateSchema = z
  .object({
    tipe: z.enum(TIPE_KONTEN_VALUES).optional(),
    judul: z.string().trim().min(1, 'Judul wajib diisi').max(150, 'Judul maksimal 150 karakter').optional(),
    isi: z.string().trim().min(1, 'Isi konten wajib diisi').optional(),
    media_url: z.string().max(255).optional(),
    urutan: z.coerce.number().int().min(0).optional(),
    terbit: z.boolean().optional()
  })
  .superRefine((val, ctx) => {
    if (val.tipe === 'TESTIMONI' && val.judul !== undefined && !isValidTestimoniName(val.judul)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['judul'],
        message: TESTIMONI_NAME_ERROR_MSG
      });
    }
  });

export type PeriodeInput = z.infer<typeof periodeSchema>;
export type KontenBody = z.infer<typeof kontenSchema>;
export type KontenUpdateBody = z.infer<typeof kontenUpdateSchema>;
