import { z } from 'zod';
import { nikSchema, optionalEmailSchema, phoneSchema, uuidSchema } from './common';

export const kontenListSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  tipe: z.string().max(20).optional()
});

export const layananListSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  unit_id: uuidSchema.optional()
});

export const jadwalListSchema = layananListSchema;

export const antreanListSchema = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD').optional(),
  layanan_id: uuidSchema.optional()
});

export const cekPasienSchema = z
  .object({
    nik: nikSchema.optional(),
    no_rm: z.string().trim().max(30).optional()
  })
  .refine((value) => Boolean(value.nik ?? value.no_rm), {
    message: 'nik atau no_rm wajib diisi'
  });

const optionalPhoneSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  phoneSchema.optional()
);

const optionalNikSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  nikSchema.optional()
);

export const reservasiSchema = z.object({
  pasien_id: uuidSchema.optional(),
  jadwal_id: uuidSchema.optional(),
  sesi_id: uuidSchema.optional(),
  layanan_id: uuidSchema,
  metode_daftar: z.enum(['ONLINE', 'WALK_IN', 'TELEPON']).default('ONLINE'),
  nik: optionalNikSchema,
  nama: z.string().trim().max(100).optional(),
  no_hp: optionalPhoneSchema,
  email: optionalEmailSchema,
  jenis_kelamin: z.enum(['P', 'L']).optional(),
  jenis_pembayaran: z.enum(['MANDIRI', 'BPJS', 'ASURANSI']).optional(),
  keluhan: z.string().trim().max(1000).optional(),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128).optional()
});

export type KontenListInput = z.infer<typeof kontenListSchema>;
export type LayananListInput = z.infer<typeof layananListSchema>;
export type AntreanListInput = z.infer<typeof antreanListSchema>;
export type CekPasienInput = z.infer<typeof cekPasienSchema>;
export type ReservasiInput = z.infer<typeof reservasiSchema>;
