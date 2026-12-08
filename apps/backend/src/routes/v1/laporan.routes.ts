import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import ApiError from '../../errors/ApiError';
import { authenticate } from '../../middleware/auth';
import { requireProfiles } from '../../middleware/rbac';
import { validate } from './_validate';
import { defineRoute } from './_registry';
import { emptyBodySchema, idParams } from '../../validation/common';
import { ADMIN_LOKAL, P } from '../../auth/profiles';
import { kontenSchema, kontenUpdateSchema, periodeSchema } from '../../validation/laporan';
import {
  createKonten,
  deleteKonten,
  exportLaporan,
  jamTersibuk,
  kirimUlangNotifikasi,
  listAudit,
  listKonten,
  listNotifikasi,
  perbandingan,
  ringkasan,
  trenLayanan,
  updateKonten,
  uploadKontenMedia
} from '../../controllers/laporan.controller';

const router = Router();

// Laporan Operasional & Analisis Efek Harga hanya untuk ADMIN (SUPERADMIN & ADMIN_LOKAL).
const LAPORAN_ADMIN = ADMIN_LOKAL;
const NOTIFIKASI = [P.SUPERADMIN, P.ADMIN_LOKAL, P.RESEPSIONIS];

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }
});

const handleKontenUploadMiddleware: RequestHandler = (req, res, next) => {
  uploadMemory.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.validation('Ukuran berkas gambar melebihi batas maksimal 2 MB.'));
    }
    if (err) {
      return next(ApiError.validation('Gagal memproses unggahan berkas gambar.'));
    }
    return next();
  });
};

const registerPeriode = (
  method: 'post',
  path: string,
  profiles: readonly import('../../types').Profile[],
  handler: import('express').RequestHandler
): void => {
  defineRoute(
    router,
    { method, path, auth: true, profiles, schemas: { body: periodeSchema } },
    authenticate,
    requireProfiles(...profiles),
    validate({ body: periodeSchema }),
    handler
  );
};

registerPeriode('post', '/laporan/ringkasan/list', LAPORAN_ADMIN, ringkasan);
registerPeriode('post', '/laporan/tren-layanan/list', LAPORAN_ADMIN, trenLayanan);
registerPeriode('post', '/laporan/perbandingan/list', LAPORAN_ADMIN, perbandingan);
registerPeriode('post', '/laporan/export', LAPORAN_ADMIN, exportLaporan);

defineRoute(
  router,
  {
    method: 'post',
    path: '/laporan/jam-tersibuk/list',
    auth: true,
    profiles: LAPORAN_ADMIN,
    schemas: { body: emptyBodySchema }
  },
  authenticate,
  requireProfiles(...LAPORAN_ADMIN),
  validate({ body: emptyBodySchema }),
  jamTersibuk
);

registerPeriode('post', '/konten/list', ADMIN_LOKAL, listKonten);
registerPeriode('post', '/notifikasi/log/list', NOTIFIKASI, listNotifikasi);
registerPeriode('post', '/audit-logs/list', ADMIN_LOKAL, listAudit);

defineRoute(
  router,
  { method: 'post', path: '/konten/upload', auth: true, profiles: ADMIN_LOKAL, schemas: {} },
  authenticate,
  requireProfiles(...ADMIN_LOKAL),
  handleKontenUploadMiddleware,
  uploadKontenMedia
);

defineRoute(
  router,
  { method: 'post', path: '/konten', auth: true, profiles: ADMIN_LOKAL, schemas: { body: kontenSchema } },
  authenticate,
  requireProfiles(...ADMIN_LOKAL),
  validate({ body: kontenSchema }),
  createKonten
);

defineRoute(
  router,
  {
    method: 'patch',
    path: '/konten/:id',
    auth: true,
    profiles: ADMIN_LOKAL,
    schemas: { params: idParams, body: kontenUpdateSchema }
  },
  authenticate,
  requireProfiles(...ADMIN_LOKAL),
  validate({ params: idParams, body: kontenUpdateSchema }),
  updateKonten
);

defineRoute(
  router,
  {
    method: 'delete',
    path: '/konten/:id',
    auth: true,
    profiles: ADMIN_LOKAL,
    schemas: { params: idParams }
  },
  authenticate,
  requireProfiles(...ADMIN_LOKAL),
  validate({ params: idParams }),
  deleteKonten
);

defineRoute(
  router,
  {
    method: 'post',
    path: '/notifikasi/:id/kirim-ulang',
    auth: true,
    profiles: NOTIFIKASI,
    schemas: { params: idParams }
  },
  authenticate,
  requireProfiles(...NOTIFIKASI),
  validate({ params: idParams }),
  kirimUlangNotifikasi
);

export default router;
