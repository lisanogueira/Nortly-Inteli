export function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function toNullableText(value: unknown): string | null {
  const text = typeof value === 'string' ? value : '';
  return text.trim() === '' ? null : text;
}
