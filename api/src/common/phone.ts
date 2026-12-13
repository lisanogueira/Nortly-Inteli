const mobilePattern = /^[1-9]{2}9\d{8}$/;
const countryPrefix = '+55';
const maxDigits = 11;

export function normalizePhone(value: string): string | null {
  const digits = value.replaceAll(/\D/g, '').slice(0, maxDigits);
  return mobilePattern.test(digits) ? `${countryPrefix}${digits}` : null;
}
