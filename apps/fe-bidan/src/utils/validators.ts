export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PHONE_REGEX = /^08\d{8,11}$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function formatTitleCaseName(value: string): string {
  return value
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
}

export function formatLiveTitleCaseName(value: string): string {
  return value.replace(/\S+/g, (word) =>
    word
      .toLowerCase()
      .replace(/(^|['-])([a-zà-ÿ])/g, (_m, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`)
  );
}

export function validateEmail(value: string, required = true): string | null {
  const raw = value.trim();
  if (!raw) {
    return required ? 'Alamat email wajib diisi.' : null;
  }
  if (/\s/.test(raw)) {
    return 'Alamat email tidak boleh mengandung spasi.';
  }
  if (!EMAIL_REGEX.test(raw)) {
    return 'Format email tidak valid. Gunakan format seperti nama@gmail.com atau nama@kampus.ac.id.';
  }
  return null;
}

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 13);
}

export function validatePhone(value: string, required = true): string | null {
  const raw = value.trim();
  if (!raw) {
    return required ? 'Nomor telepon wajib diisi.' : null;
  }
  if (!/^\d+$/.test(raw)) {
    return 'Nomor telepon hanya boleh berisi angka 0-9 (tanpa huruf, spasi, atau simbol).';
  }
  if (!raw.startsWith('08')) {
    return 'Nomor telepon harus diawali dengan 08 (contoh: 081234567890).';
  }
  if (raw.length < 10 || raw.length > 13) {
    return 'Nomor telepon harus terdiri dari 10 hingga 13 digit angka.';
  }
  return null;
}
