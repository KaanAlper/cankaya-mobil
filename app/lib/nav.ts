// Sekmeler arası gezinme: Program'da bir derse dokununca Notlar'da o ders açılır.
import { t } from './i18n';
import { reactive } from 'nativescript-vue';
export const ui = reactive({ tab: 'today', progSeg: 'ders', notesSeg: 'donem', openCourse: '' as string, scrollCourse: '' as string, sheet: null as null | { kind: string; props?: any }, toast: '' });
let toastTimer: any;
export function toast(msg: string) { ui.toast = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => (ui.toast = ''), 2600); }
let sheetBack: null | (() => void) = null;
export function openSheet(kind: string, props?: any) { ui.sheet = { kind, props }; sheetBack?.(); sheetBack = onBack(closeSheet); }
export function closeSheet() { ui.sheet = null; sheetBack?.(); sheetBack = null; }
// Bir satırın altında açılan küçük liste (ör. sınavın bütün salonları). Main.vue çizer.
export const pop = reactive({ open: false, x: 0, top: 0, maxH: 0, above: false, title: '', items: [] as string[] });
let popRoot: any = null, popBack: null | (() => void) = null;
export const setPopRoot = (v: any) => { popRoot = v; };
export function openPopover(anchor: any, title: string, items: string[]) {
  if (!popRoot || !anchor) return;
  const p = anchor.getLocationRelativeTo(popRoot), a = anchor.getActualSize(), r = popRoot.getActualSize();
  const below = r.height - (p.y + a.height) - 90; // alttaki sekme çubuğu payı
  pop.above = below < 220 && p.y > below;
  pop.x = Math.max(12, Math.min(p.x, r.width - 292));
  pop.top = pop.above ? 0 : p.y + a.height + 6;
  pop.maxH = pop.above ? p.y - 20 : below;
  pop.title = title; pop.items = items; pop.open = true;
  popBack?.(); popBack = onBack(closePopover);
  (pop as any).anchorY = p.y; // yukarıda açılırken alt kenar bu çizgiye hizalanır
}
export function closePopover() { pop.open = false; popBack?.(); popBack = null; }
/** Başka sekmeden (Program) bir derse gidilir: Notlar açılır, ders genişler ve sayfa o derse kayar. */
export function openCourse(code: string) { ui.notesSeg = 'donem'; ui.openCourse = code; ui.tab = 'notes'; ui.scrollCourse = code; }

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
