export function cocokPencarian(nilai: unknown, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const teks = nilai === null || nilai === undefined ? '' : String(nilai).toLowerCase();
  return teks.includes(q);
}

export function barisCocok(row: Record<string, unknown>, query: string, keys: string[]): boolean {
  if (!query.trim()) return true;
  return keys.some((key) => cocokPencarian(row[key], query));
}
