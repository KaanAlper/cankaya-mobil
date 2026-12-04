// IBAN kaydetme: web portalının FeesView'ındaki (IbanCard) mantık ve metinler birebir.
import { post } from './data';
import { t } from './i18n';

export const IBAN_TEXT = {
  get info() { return t('iban.info'); },
  get none() { return t('iban.none'); },
  get confirm() { return t('iban.confirm'); },
  get replaceNote() { return t('iban.replaceNote'); },
  get saved() { return t('iban.saved'); },
};
const ERR: Record<string, string> = {
  get iban_invalid() { return t('iban.err.invalid'); },
  get confirm_required() { return t('iban.err.confirmRequired'); },
  get daily_limit() { return t('iban.err.dailyLimit'); },
  get no_record() { return t('iban.err.noRecord'); },
  get no_semester() { return t('iban.err.noSemester'); },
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
    throw new Error(typeof e?.detail === 'string' && e.detail in ERR ? ERR[e.detail] : e?.status === 403 ? t('common.forbidden') : e?.status === 422 ? ERR.iban_invalid : t('iban.err.generic'));
  }
}
