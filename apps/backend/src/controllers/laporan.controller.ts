import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import ApiError from '../errors/ApiError';
import { asyncHandler } from '../middleware/asyncHandler';
import respond from '../http/respond';
import { LaporanService } from '../services/laporan.service';
import LaporanRepository from '../repositories/laporan.repository';
import type { KontenBody, KontenUpdateBody, PeriodeInput } from '../validation/laporan';

const service = new LaporanService();
const repo = new LaporanRepository();

export const ringkasan = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  return respond.ok(res, await service.ringkasan(body));
});

export const trenLayanan = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  return respond.ok(res, await service.trenLayanan(body));
});

export const jamTersibuk = asyncHandler(async (_req, res) => {
  return respond.ok(res, await service.jamTersibuk());
});

export const perbandingan = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  return respond.ok(res, await service.perbandingan(body));
});

export const exportLaporan = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  if (body?.format === 'PDF' || body?.format === 'EXCEL') {
    const file = await service.generateExportFile(body);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.setHeader('Content-Length', String(file.buffer.length));
    return res.status(200).send(file.buffer);
  }
  return respond.ok(res, await service.export(body));
});

export const listKonten = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  return respond.ok(res, await service.listKonten(body));
});

export const createKonten = asyncHandler(async (req, res) => {
  const body = req.validated?.body as KontenBody;
  return respond.created(res, await service.createKonten(body, req.auth));
});

export const updateKonten = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params as { id: string };
  const body = req.validated?.body as KontenUpdateBody;
  return respond.ok(res, await service.updateKonten(id, body, req.auth));
});

export const deleteKonten = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params as { id: string };
  return respond.ok(res, await service.deleteKonten(id, req.auth));
});

const detectImageMagic = (buf: Buffer): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null => {
  if (!buf || buf.length < 12) return null;
  // Tolak SVG atau teks XML/HTML meski berekstensi .jpg/.png
  const headText = buf.slice(0, 256).toString('utf8').trimStart().toLowerCase();
  if (headText.startsWith('<svg') || headText.startsWith('<?xml') || headText.includes('<svg')) {
    return null;
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.slice(0, 4).toString('ascii') === 'RIFF' &&
    buf.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
};

export const uploadKontenMedia = asyncHandler(async (req, res) => {
  const file = (req as unknown as { file?: { buffer: Buffer; size: number; originalname: string } }).file;
  if (!file || !file.buffer) {
    throw ApiError.validation('Berkas gambar wajib dipilih (format JPG, PNG, atau WEBP maksimal 2 MB).');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw ApiError.validation('Ukuran berkas gambar melebihi batas maksimal 2 MB.');
  }
  const detected = detectImageMagic(file.buffer);
  if (!detected) {
    throw ApiError.validation(
      'Format berkas tidak valid. Hanya gambar JPG, PNG, atau WEBP asli yang diperbolehkan (SVG dan berkas palsu ditolak).'
    );
  }
  const uploadDir = path.resolve(process.cwd(), 'uploads', 'konten');
  fs.mkdirSync(uploadDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${detected.ext}`;
  fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
  return respond.created(res, {
    media_url: `/uploads/konten/${filename}`,
    mime: detected.mime,
    size: file.size
  });
});

export const listNotifikasi = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  return respond.ok(res, await service.listNotifikasi(body));
});

export const kirimUlangNotifikasi = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params as { id: string };
  return respond.ok(res, await service.kirimUlangNotifikasi(id));
});

export const listAudit = asyncHandler(async (req, res) => {
  const body = req.validated?.body as PeriodeInput;
  const data = await service.listAudit(body);
  let totalPengguna = 0;
  try {
    totalPengguna = await repo.totalPengguna();
  } catch {
    totalPengguna = 0;
  }
  return respond.ok(res, data, totalPengguna > 0 ? { total_pengguna: totalPengguna, total_audit: data.length } : null);
});

export default {
  ringkasan,
  trenLayanan,
  jamTersibuk,
  perbandingan,
  exportLaporan,
  listKonten,
  createKonten,
  updateKonten,
  deleteKonten,
  listNotifikasi,
  kirimUlangNotifikasi,
  listAudit
};
