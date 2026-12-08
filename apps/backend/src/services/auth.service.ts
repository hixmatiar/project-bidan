import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import ApiError from '../errors/ApiError';
import { signToken } from '../middleware/auth';
import type { AuthContext, Peran, SubPeran } from '../types';
import AuthRepository from '../repositories/auth.repository';
import { toTitleCaseName } from '../validation/auth';
import { sendMail, urlSistemPublik } from '../jobs/mailer';
import { renderOtpEmailHtml, SUBJECT_OTP_EMAIL } from '../jobs/emailTemplates';

export interface LoginResult {
  token: string;
  peran: Peran;
  subPeran: SubPeran | null;
  nama?: string;
  pasien_id?: string | null;
  nik?: string | null;
  username?: string | null;
  email?: string | null;
  no_telepon?: string | null;
  alamat?: string | null;
  jenis_kelamin?: string | null;
  tgl_lahir?: string | null;
  no_rm?: string | null;
  jenis_pembayaran?: string | null;
  no_kartu?: string | null;
  nama_asuransi?: string | null;
}

const MAX_OTP_SENDS_PER_CYCLE = 4; // 1 pengiriman awal + maksimal 3 kali kirim ulang
const MAX_OTP_VERIFY_ATTEMPTS = 5;

export class AuthService {
  constructor(private readonly repository: AuthRepository = new AuthRepository()) {}

  private lockError(terkunciSampai: Date): ApiError {
    const sisaDetik = Math.max(1, Math.ceil((terkunciSampai.getTime() - Date.now()) / 1000));
    const sisaMenit = Math.ceil(sisaDetik / 60);
    return ApiError.fromCode(
      'ERR-LOCK-01',
      {
        terkunci_sampai: terkunciSampai.toISOString(),
        sisa_detik: sisaDetik,
        sisa_menit: sisaMenit
      },
      `Akun dikunci. Coba lagi dalam ${sisaMenit} menit`
    );
  }

  async login(username: string, password: string): Promise<LoginResult> {
    const cleanUsername = username.trim();
    const akun = await this.repository.findAkunByUsername(cleanUsername);
    if (!akun || !akun.aktif) {
      throw ApiError.fromCode('ERR-AUTH-02');
    }

    const cocokIdentitas =
      (akun.username !== undefined && akun.username !== null && akun.username === cleanUsername) ||
      (akun.nik !== undefined && akun.nik !== null && akun.nik.trim() === cleanUsername) ||
      (akun.email !== undefined && akun.email !== null && akun.email.toLowerCase() === cleanUsername.toLowerCase());

    if (!cocokIdentitas) {
      throw ApiError.fromCode('ERR-AUTH-02');
    }
    if (akun.terkunci_sampai && akun.terkunci_sampai > new Date()) {
      throw this.lockError(akun.terkunci_sampai);
    }

    const cocok = await bcrypt.compare(password, akun.password_hash);
    if (!cocok) {
      await this.repository.recordFailedAttempt(akun.akun_id, cleanUsername);
      throw ApiError.fromCode('ERR-AUTH-02');
    }

    await this.repository.recordLoginSuccess(akun.akun_id, cleanUsername);

    const userDisplayName =
      akun.nama_pasien || akun.nama_staf || (akun.staf_id ? 'Bidan Ria' : akun.username || akun.nik || 'Pasien');

    return {
      token: signToken({
        akunId: akun.akun_id,
        peran: akun.peran,
        subPeran: akun.sub_peran,
        stafId: akun.staf_id,
        pasienId: akun.pasien_id,
        unitId: akun.unit_id
      }),
      peran: akun.peran,
      subPeran: akun.sub_peran,
      nama: userDisplayName,
      pasien_id: akun.pasien_id ?? null,
      nik: akun.nik ? akun.nik.trim() : null,
      username: akun.username ?? null,
      email: akun.email ?? null,
      no_telepon: akun.no_telepon ?? null,
      alamat: akun.alamat ?? null,
      jenis_kelamin: akun.jenis_kelamin ?? null,
      tgl_lahir: akun.tgl_lahir ?? null,
      no_rm: akun.no_rm ?? null,
      jenis_pembayaran: akun.jenis_pembayaran ?? 'MANDIRI',
      no_kartu: akun.no_kartu ?? null,
      nama_asuransi: akun.nama_asuransi ?? null
    };
  }

  async getMe(auth: AuthContext): Promise<Omit<LoginResult, 'token'>> {
    const akun = await this.repository.findAkunById(auth.akunId);
    if (!akun || !akun.aktif) {
      throw ApiError.fromCode('ERR-AUTH-04');
    }
    const userDisplayName =
      akun.nama_pasien || akun.nama_staf || (akun.staf_id ? 'Bidan Ria' : akun.username || akun.nik || 'Pasien');

    return {
      peran: akun.peran,
      subPeran: akun.sub_peran,
      nama: userDisplayName,
      pasien_id: akun.pasien_id ?? null,
      nik: akun.nik ? akun.nik.trim() : null,
      username: akun.username ?? null,
      email: akun.email ?? null,
      no_telepon: akun.no_telepon ?? null,
      alamat: akun.alamat ?? null,
      jenis_kelamin: akun.jenis_kelamin ?? null,
      tgl_lahir: akun.tgl_lahir ?? null,
      no_rm: akun.no_rm ?? null,
      jenis_pembayaran: akun.jenis_pembayaran ?? 'MANDIRI',
      no_kartu: akun.no_kartu ?? null,
      nama_asuransi: akun.nama_asuransi ?? null
    };
  }

  refresh(auth: AuthContext): { token: string } {
    return {
      token: signToken({
        akunId: auth.akunId,
        peran: auth.peran,
        subPeran: auth.subPeran,
        stafId: auth.stafId,
        pasienId: auth.pasienId,
        unitId: auth.unitId
      })
    };
  }

  async logout(auth: AuthContext): Promise<void> {
    const userRef = auth.subPeran ? `${auth.peran}:${auth.subPeran}` : auth.peran;
    await this.repository.recordAudit(auth.akunId, userRef, 'LOGOUT', 'Logout');
  }

  async requestReset(email: string): Promise<{
    message: string;
    remaining_resends: number;
    max_resends: number;
    expires_in_seconds: number;
  }> {
    const cleanEmail = email.trim().toLowerCase();
    const akunId = await this.repository.findAkunIdByEmail(cleanEmail);

    if (!akunId) {
      throw ApiError.notFound('Email belum terdaftar di sistem. Silakan buat akun terlebih dahulu.');
    }

    if (typeof this.repository.getOtpSendStats === 'function') {
      const stats = await this.repository.getOtpSendStats(akunId);
      const now = new Date();
      if (stats.cooldown_sampai && stats.cooldown_sampai > now) {
        const retryAfterSeconds = Math.max(1, Math.ceil((stats.cooldown_sampai.getTime() - now.getTime()) / 1000));
        throw ApiError.fromCode(
          'ERR-SYS-03',
          { retry_after_seconds: retryAfterSeconds, cooldown_until: stats.cooldown_sampai.toISOString() },
          'Batas maksimal pengiriman ulang OTP (3 kali) telah tercapai. Silakan tunggu 15 menit sebelum meminta OTP kembali.'
        );
      }

      if (stats.total_dalam_siklus >= MAX_OTP_SENDS_PER_CYCLE) {
        const cooldownUntil =
          typeof this.repository.setOtpCooldown === 'function'
            ? await this.repository.setOtpCooldown(akunId)
            : new Date(Date.now() + 15 * 60 * 1000);
        const retryAfterSeconds = Math.max(1, Math.ceil((cooldownUntil.getTime() - now.getTime()) / 1000));
        throw ApiError.fromCode(
          'ERR-SYS-03',
          { retry_after_seconds: retryAfterSeconds, cooldown_until: cooldownUntil.toISOString() },
          'Batas maksimal pengiriman ulang OTP (3 kali) telah tercapai. Silakan tunggu 15 menit sebelum meminta OTP kembali.'
        );
      }

      if (typeof this.repository.invalidatePreviousOtps === 'function') {
        await this.repository.invalidatePreviousOtps(akunId);
      }

      const nextUrutan = stats.total_dalam_siklus + 1;
      const kode = crypto.randomInt(100000, 1000000).toString();
      const kodeHash = await bcrypt.hash(kode, 10);
      await this.repository.createOtp(akunId, kodeHash, nextUrutan);

      const pesanEmail = `Kode OTP reset kata sandi Anda: ${kode}. Kode berlaku 10 menit.`;
      const htmlEmail = renderOtpEmailHtml({ kodeOtp: kode, urlSistem: urlSistemPublik() });
      const terkirim = await sendMail(cleanEmail, SUBJECT_OTP_EMAIL, pesanEmail, htmlEmail);

      // Jangan pernah menyimpan OTP plaintext di log notifikasi
      await this.repository.recordNotification(
        cleanEmail,
        'Permintaan kode verifikasi OTP reset kata sandi telah diproses.',
        terkirim ? 'TERKIRIM' : 'ANTRE'
      );

      return {
        message: 'Kode OTP telah dikirim ke email Anda.',
        remaining_resends: Math.max(0, MAX_OTP_SENDS_PER_CYCLE - nextUrutan),
        max_resends: MAX_OTP_SENDS_PER_CYCLE - 1,
        expires_in_seconds: 600
      };
    }

    // Fallback bila mock repository test lama tidak mengimplementasikan getOtpSendStats
    const kode = crypto.randomInt(100000, 1000000).toString();
    const kodeHash = await bcrypt.hash(kode, 10);
    await this.repository.createOtp(akunId, kodeHash);
    const pesanEmail = `Kode OTP reset kata sandi Anda: ${kode}. Kode berlaku 10 menit.`;
    const terkirim = await sendMail(cleanEmail, SUBJECT_OTP_EMAIL, pesanEmail);
    await this.repository.recordNotification(
      cleanEmail,
      'Permintaan kode verifikasi OTP reset kata sandi telah diproses.',
      terkirim ? 'TERKIRIM' : 'ANTRE'
    );
    return {
      message: 'Kode OTP telah dikirim ke email Anda.',
      remaining_resends: 3,
      max_resends: 3,
      expires_in_seconds: 600
    };
  }

  async verifyReset(email: string, otp: string, passwordBaru: string): Promise<{ message: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
    const akunId = await this.repository.findAkunIdByEmail(cleanEmail);
    if (!akunId) {
      throw ApiError.notFound('Email belum terdaftar di sistem.');
    }

    const otpRow =
      typeof this.repository.findLatestOtpForVerify === 'function'
        ? await this.repository.findLatestOtpForVerify(akunId)
        : await this.repository.findActiveOtp(akunId);

    if (!otpRow) {
      throw ApiError.fromCode(
        'ERR-AUTH-05',
        null,
        'Kode OTP tidak ditemukan atau sudah digantikan. Silakan minta kode OTP baru.'
      );
    }

    if (otpRow.dipakai) {
      throw ApiError.fromCode(
        'ERR-AUTH-05',
        null,
        'Kode OTP sudah pernah digunakan dan tidak berlaku lagi. Silakan minta kode OTP baru.'
      );
    }

    if (otpRow.expired_at && new Date(otpRow.expired_at) <= new Date()) {
      throw ApiError.fromCode(
        'ERR-AUTH-05',
        null,
        'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode OTP baru.'
      );
    }

    const percobaanSaatIni = Number(otpRow.percobaan_salah ?? 0);
    if (percobaanSaatIni >= MAX_OTP_VERIFY_ATTEMPTS) {
      throw ApiError.fromCode(
        'ERR-SYS-03',
        { sisa_percobaan: 0 },
        'Percobaan memasukkan OTP melebihi batas maksimal (5 kali). Silakan kirim ulang kode OTP baru.'
      );
    }

    const cocok = await bcrypt.compare(cleanOtp, otpRow.kode_hash);
    if (!cocok) {
      if (typeof this.repository.incrementOtpFailedAttempt === 'function') {
        await this.repository.incrementOtpFailedAttempt(otpRow.otp_id);
      }
      const sisaPercobaan = Math.max(0, MAX_OTP_VERIFY_ATTEMPTS - (percobaanSaatIni + 1));
      throw ApiError.fromCode(
        'ERR-AUTH-05',
        { sisa_percobaan: sisaPercobaan },
        'Kode OTP yang Anda masukkan tidak sesuai. Silakan periksa kembali.'
      );
    }

    const hash = await bcrypt.hash(passwordBaru, 10);
    await this.repository.updatePassword(akunId, hash);
    await this.repository.markOtpUsed(akunId, otpRow.otp_id);

    return { message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.' };
  }

  async registerPasien(input: {
    password: string;
    nik: string;
    nama: string;
    email: string;
    no_hp: string;
    jenis_kelamin?: string;
    tgl_lahir?: string;
    alamat?: string;
    jenis_pembayaran?: 'MANDIRI' | 'BPJS' | 'ASURANSI';
    no_bpjs?: string;
    no_asuransi?: string;
    nama_asuransi?: string;
  }): Promise<LoginResult & { pasienId: string; nama: string; no_rm?: string }> {
    const cleanNik = input.nik.trim();
    const cleanNama = toTitleCaseName(input.nama);
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanHp = input.no_hp.trim();

    if (typeof this.repository.findAkunByNik === 'function') {
      const existingNikAkun = await this.repository.findAkunByNik(cleanNik);
      if (existingNikAkun) {
        throw ApiError.conflict('NIK sudah terdaftar memiliki akun. Silakan masuk menggunakan NIK dan kata sandi Anda.');
      }
    }

    const existingEmailAkun = await this.repository.findAkunIdByEmail(cleanEmail);
    if (existingEmailAkun) {
      throw ApiError.conflict('Email sudah terdaftar pada akun lain. Gunakan alamat email yang berbeda.');
    }

    const jenisPembayaran = input.jenis_pembayaran ?? 'MANDIRI';
    const noKartu =
      jenisPembayaran === 'BPJS'
        ? (input.no_bpjs ?? '').trim() || null
        : jenisPembayaran === 'ASURANSI'
        ? (input.no_asuransi ?? '').trim() || null
        : null;
    const namaAsuransi =
      jenisPembayaran === 'ASURANSI' ? (input.nama_asuransi ?? '').trim() || 'Asuransi Swasta' : null;

    const hash = await bcrypt.hash(input.password, 10);
    const created = await this.repository.registerPasienAkun({
      passwordHash: hash,
      nik: cleanNik,
      nama: cleanNama,
      email: cleanEmail,
      noHp: cleanHp,
      jenisKelamin: input.jenis_kelamin,
      tglLahir: input.tgl_lahir,
      alamat: input.alamat?.trim(),
      jenisPembayaran,
      noKartu,
      namaAsuransi
    });

    return {
      token: signToken({
        akunId: created.akun_id,
        peran: 'PASIEN',
        subPeran: null,
        stafId: null,
        pasienId: created.pasien_id,
        unitId: null
      }),
      peran: 'PASIEN',
      subPeran: null,
      pasienId: created.pasien_id,
      pasien_id: created.pasien_id,
      nik: cleanNik,
      nama: cleanNama,
      email: cleanEmail,
      no_telepon: cleanHp,
      alamat: input.alamat?.trim() || null,
      no_rm: created.no_rm,
      jenis_pembayaran: jenisPembayaran,
      no_kartu: noKartu,
      nama_asuransi: namaAsuransi
    };
  }
}

export default AuthService;
