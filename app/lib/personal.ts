// Kişisel bilgiler: iletişim adresi ekleme (ContactAddressForm) ve fotoğraf (PhotoTab) — portaldaki kurallar ve metinler.
import { t } from './i18n';

/** Telefon yazarken (phone-*.js d): (5xx) xxx xx xx. */
export function phoneFmt(n: string): string {
  let e = String(n ?? '').replace(/\D/g, '');
  if (e.startsWith('90') && e.length > 10) e = e.slice(2);
  if (e.startsWith('0')) e = e.slice(1);
  e = e.slice(0, 10);
  const i = [e.slice(0, 3), e.slice(3, 6), e.slice(6, 8), e.slice(8, 10)];
  let s = ''; if (i[0]) s = e.length > 3 ? `(${i[0]})` : `(${i[0]}`;
  if (i[1]) s += ` ${i[1]}`; if (i[2]) s += ` ${i[2]}`; if (i[3]) s += ` ${i[3]}`;
  return s;
}
const ctl = /[\u0000-\u001f\u007f<>]/;
const EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const sq = (o: any) => String(o ?? '').replace(/\s+/g, ' ').trim();
export const districtsOf = (provinces: any[], code: any) => (provinces || []).find((r: any) => r.code === code)?.districts || [];

export function addressErrors(f: any, provinces: any[]) {
  const e: Record<string, string> = {};
  const a = sq(f.address); if (a.length < 10 || a.length > 250 || ctl.test(a)) e.address = t('addr.code.address_invalid');
  if (f.province == null) e.province = t('addr.code.place_invalid');
  if (f.district == null || !districtsOf(provinces, f.province).some((d: any) => d.code === f.district)) e.district = t('addr.code.place_invalid');
  if (f.postal_code && !/^\d{5}$/.test(f.postal_code)) e.postal_code = t('addr.code.postal_invalid');
  if (f.mobile_phone && !/^5\d{9}$/.test(String(f.mobile_phone).replace(/\D/g, '').replace(/^(90|0)/, ''))) e.mobile_phone = t('addr.code.phone_invalid');
  for (const k of ['email1', 'email2']) { const v = sq(f[k]); if (v && (v.length > 50 || !EMAIL.test(v))) e[k] = t(`addr.code.${k}_invalid`); }
  return e;
}
export function addressBody(f: any) {
  const v = (x: any) => sq(x) || null;
  return { address: sq(f.address), province: f.province, district: f.district, postal_code: f.postal_code || null, mobile_phone: v(f.mobile_phone), email1: v(f.email1)?.toLowerCase() ?? null, email2: v(f.email2)?.toLowerCase() ?? null };
}
export function addressError(e: any): string {
  const C = ['address_invalid', 'place_invalid', 'phone_invalid', 'email1_invalid', 'email2_invalid', 'postal_invalid', 'daily_limit'];
  if (typeof e?.detail === 'string' && C.includes(e.detail)) return t(`addr.code.${e.detail}`);
  return e?.status === 403 ? t('common.forbidden') : e?.status === 422 ? t('addr.err.invalid') : t('addr.err.generic');
}
export function photoError(e: any): string {
  const C = ['created', 'daily_limit', 'file_type', 'file_too_large', 'file_empty', 'file_encoding', 'no_record'];
  if (typeof e?.detail === 'string' && C.includes(e.detail)) return t(`photo.code.${e.detail}`);
  return e?.status === 403 ? t('common.forbidden') : e?.status === 413 ? t('photo.code.file_too_large') : e?.status === 503 ? t('health.err.unavailable') : t('photo.err.generic');
}
