// Çok dillilik: metinler app/i18n/tr.ts ve en.ts'de, kodda yalnız anahtar: t('mail.noSubject').
// Yer tutucular adlı: t('map.block', { code: 'B' }) → "B Blok" / "Block B".
// Dil Ayarlar'dan (ve giriş ekranından) seçilir; ilk açılışta cihaz dili.
import { ApplicationSettings, Device } from '@nativescript/core';
import { reactive } from 'nativescript-vue';
import { tr } from '../i18n/tr';
import { en } from '../i18n/en';

export type Lang = 'tr' | 'en';
const DICTS: Record<Lang, any> = { tr, en };
export const i18n = reactive({ lang: (ApplicationSettings.getString('lang', '') || (Device.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en')) as Lang });

const lookup = (d: any, key: string) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), d);

/** Anahtarın seçili dildeki metni. Anahtar değilse (sunucudan gelen metin) olduğu gibi döner. */
export function t(key: string, params?: Record<string, any>): string {
  const s = lookup(DICTS[i18n.lang], key) ?? lookup(tr, key);
  const out = typeof s === 'string' ? s : key;
  return params ? out.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k] ?? '') : m)) : out;
}

/** Sunucudaki iki dilli alan: o.ad / o.ad_en (ya da name_tr / name_en, label_tr / label_en). */
export function loc(o: any, field: string): string {
  if (!o) return '';
  if (i18n.lang === 'en') return o[`${field}_en`] || o[field] || o[`${field}_tr`] || '';
  return o[field] ?? o[`${field}_tr`] ?? o[`${field}_en`] ?? '';
}

/** Sunucunun yalnız Türkçe verdiği dönem adı: "2026-2027 Güz Dönemi" → "2026-2027 Fall Semester". */
export function termLabel(s: string): string {
  if (i18n.lang !== 'en' || !s) return s;
  return s.replace('Güz Dönemi', 'Fall Semester').replace('Bahar Dönemi', 'Spring Semester').replace('Yaz Okulu', 'Summer School').replace('Yaz Dönemi', 'Summer Term');
}

export function setLang(l: Lang) { i18n.lang = l; ApplicationSettings.setString('lang', l); }
