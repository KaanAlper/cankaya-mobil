// Sekmeler arası gezinme: Program'da bir derse dokununca Notlar'da o ders açılır.
import { t } from './i18n';
import { reactive } from 'nativescript-vue';
export const ui = reactive({ tab: 'today', progSeg: 'ders', notesSeg: 'donem', openCourse: '' as string, sheet: null as null | { kind: string; props?: any }, toast: '' });
let toastTimer: any;
export function toast(msg: string) { ui.toast = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => (ui.toast = ''), 2600); }
let sheetBack: null | (() => void) = null;
export function openSheet(kind: string, props?: any) { ui.sheet = { kind, props }; sheetBack?.(); sheetBack = onBack(closeSheet); }
export function closeSheet() { ui.sheet = null; sheetBack?.(); sheetBack = null; }
export function openCourse(code: string) { ui.notesSeg = 'donem'; ui.openCourse = code; ui.tab = 'notes'; }

// Geri tuşu: önce açık pencere/sayfa/ders kapanır, sonra Bugün'e dönülür; Bugün'de çıkış sorulur.
import { Application, isAndroid, Dialogs, Frame } from '@nativescript/core';
const closers: (() => void)[] = [];
/** Açılan pencere kendi kapatıcısını kaydeder; geri tuşu en üsttekini kapatır. Dönen fonksiyon kaydı siler. */
export function onBack(close: () => void) { closers.push(close); return () => { const i = closers.indexOf(close); if (i >= 0) closers.splice(i, 1); }; }
let asking = false;
if (isAndroid) Application.android.on('activityBackPressed', (a: any) => {
  if (closers.length) { a.cancel = true; closers.pop()!(); return; }
  // İtilmiş bir sayfadaysak (Ayarlar, takvim, harita, ileti…) normal geri: o sayfa kapanır.
  if (Frame.topmost()?.canGoBack()) return;
  a.cancel = true;
  if (ui.openCourse) { ui.openCourse = ''; return; }
  if (ui.tab !== 'today') { ui.tab = 'today'; return; }
  if (asking) return; asking = true;
  Dialogs.confirm({ title: t('nav.exitTitle'), message: t('nav.exitQuestion'), okButtonText: t('nav.exit'), cancelButtonText: t('common.cancel') })
    .then(ok => { asking = false; if (ok) Application.android.foregroundActivity?.finish(); });
});
