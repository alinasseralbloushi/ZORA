export type Currency = 'KWD' | 'USD';

export function displayPrice(kwd: number, currency: Currency, rate: number | undefined, language: 'ar' | 'en') {
  if (currency === 'USD') {
    if (!rate || !Number.isFinite(rate) || rate <= 0) return '— USD';
    return `${(kwd * rate).toFixed(2)} USD`;
  }
  return `${kwd.toFixed(3)} ${language === 'ar' ? 'د.ك' : 'KWD'}`;
}
