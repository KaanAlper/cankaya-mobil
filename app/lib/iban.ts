// IBAN kaydetme: web portalının FeesView'ındaki (IbanCard) mantık ve metinler birebir.
import { post } from './data';

export const IBAN_TEXT = {
  info: 'Öğrenci tarafından çeşitli nedenlerle fazla yatırılan ücretlerin iade işlemlerinde kullanılacaktır. IBAN numarasının mutlaka öğrenciye ait olması gerekmektedir. Ücret iade işlemleri belirli zamanlarda toplu olarak yapılmaktadır.',
  none: 'Kayıtlı IBAN bilginiz bulunmamaktadır.',
  confirm: 'Girdiğim IBAN numarasının bana ait olduğunu onaylıyorum.',
  replaceNote: 'Yeni IBAN kaydedildiğinde önceki IBAN bilginiz geçersiz olur.',
  saved: 'IBAN bilginiz kaydedildi.',
};
const ERR: Record<string, string> = {
  iban_invalid: 'Lütfen geçerli bir TR IBAN numarası girin (TR ile başlayan 26 karakter).',
  confirm_required: 'Lütfen IBAN numarasının size ait olduğunu onaylayın.',
  daily_limit: 'Bugün için IBAN kaydetme sınırına ulaştınız. Lütfen yarın tekrar deneyin.',
  no_record: 'Öğrenci kaydınız bulunamadı. Lütfen Öğrenci İşleri ile iletişime geçin.',
  no_semester: 'IBAN şu anda kaydedilemiyor. Lütfen daha sonra tekrar deneyin.',
};
const clean = (v: string) => String(v ?? '').replace(/\s+/g, '').toUpperCase();
/** Yazarken: yalnız harf/rakam, en çok 26, dörtlü gruplar. */
export const formatIban = (v: string) => clean(v).replace(/[^0-9A-Z]/g, '').slice(0, 26).replace(/(.{4})(?=.)/g, '$1 ');
function valid(v: string) {
  const r = clean(v);
  if (!/^TR[0-9]{24}$/.test(r)) return false;
  let m = 0;
  for (const ch of r.slice(4) + r.slice(0, 4)) for (const d of /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch) m = (m * 10 + Number(d)) % 97;
  return m === 1;
}
export function ibanError(iban: string, confirmed: boolean) { return !valid(iban) ? ERR.iban_invalid : !confirmed ? ERR.confirm_required : ''; }
export async function saveIban(iban: string) {
  try { await post('fees/iban', { iban: clean(iban), confirmed: true }); }
  catch (e: any) {
    throw new Error(typeof e?.detail === 'string' && ERR[e.detail] ? ERR[e.detail] : e?.status === 403 ? 'Bu işlem için yetkiniz yok.' : e?.status === 422 ? ERR.iban_invalid : 'IBAN kaydedilemedi. Lütfen tekrar deneyin.');
  }
}
