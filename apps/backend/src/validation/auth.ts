import { z } from 'zod';
import { emailStringSchema, nikSchema, phoneSchema } from './common';

const todayWibIso = (): string => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const toTitleCaseName = (raw: string): string =>
  raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) =>
      word
        .toLowerCase()
        .replace(/(^|['-])([a-zà-ÿ])/g, (_m, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`)
    )
    .join(' ');

export const emptyBodySchema = z.object({});

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'NIK atau identitas akun wajib diisi').max(100),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128)
});

export const emailSchema = z.object({
  email: emailStringSchema
});

export const resetVerifySchema = z.object({
  email: emailStringSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus 6 digit angka'),
  password_baru: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128)
});

export const registerPasienSchema = z
  .object({
    password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128),
    nik: nikSchema,
    nama: z.string().trim().min(1, 'Nama lengkap wajib diisi').max(100).transform(toTitleCaseName),
    email: emailStringSchema,
    no_hp: phoneSchema,
    jenis_kelamin: z.string().trim().optional(),
    tgl_lahir: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal lahir harus YYYY-MM-DD')
      .refine((val) => val <= todayWibIso(), {
        message: 'Tanggal lahir tidak boleh melebihi tanggal hari ini.'
      })
      .optional(),
    alamat: z.string().trim().max(255).optional(),
    jenis_pembayaran: z.enum(['MANDIRI', 'BPJS', 'ASURANSI']).default('MANDIRI'),
    no_bpjs: z.string().trim().max(30).optional(),
    no_asuransi: z.string().trim().max(30).optional(),
    nama_asuransi: z.string().trim().max(100).optional()
  })
  .superRefine((val, ctx) => {
    if (val.jenis_pembayaran === 'BPJS') {
      const cleanBpjs = (val.no_bpjs ?? '').trim();
      if (!/^\d{13}$/.test(cleanBpjs)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['no_bpjs'],
          message: 'Nomor BPJS wajib diisi dan harus terdiri dari 13 digit angka'
        });
      }
    }
    if (val.jenis_pembayaran === 'ASURANSI') {
      const cleanAsr = (val.no_asuransi ?? '').trim();
      if (cleanAsr.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['no_asuransi'],
          message: 'Nomor polis asuransi swasta wajib diisi minimal 5 karakter'
        });
      }
      const cleanNama = (val.nama_asuransi ?? '').trim();
      if (cleanNama.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nama_asuransi'],
          message: 'Nama penyedia asuransi swasta wajib diisi'
        });
      }
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type EmailInput = z.infer<typeof emailSchema>;
export type ResetVerifyInput = z.infer<typeof resetVerifySchema>;
export type RegisterPasienInput = z.infer<typeof registerPasienSchema>;
