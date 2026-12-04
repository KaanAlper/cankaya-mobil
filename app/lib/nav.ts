// Sekmeler arası gezinme: Program'da bir derse dokununca Notlar'da o ders açılır.
import { t } from './i18n';
import { reactive, watch } from 'nativescript-vue';
import { Application, isAndroid, Dialogs, Frame, Utils } from '@nativescript/core';
export const ui = reactive({ tab: 'today', progSeg: 'ders', notesSeg: 'donem', openCourse: '' as string, scrollCourse: '' as string, sheet: null as null | { kind: string; props?: any } });
// Kısa bildirim: Android'in kendi Toast'u; hangi sayfa açık olursa olsun altta görünür.
export function toast(msg: string) {
  if (isAndroid) android.widget.Toast.makeText(Utils.android.getApplicationContext(), msg, android.widget.Toast.LENGTH_SHORT).show();
}
let sheetBack: null | (() => void) = null;
export function openSheet(kind: string, props?: any) { ui.sheet = { kind, props }; sheetBack?.(); sheetBack = onBack(closeSheet); }
export function closeSheet() { ui.sheet = null; sheetBack?.(); sheetBack = null; }
// Bir satırın altında açılan küçük liste (ör. sınavın bütün salonları). components/PopHost.vue çizer;
// her sayfa kendi PopHost'unu kaydeder, kutu en son kaydolan (en üstteki) sayfada açılır.
/** Açılır kutu satırı: yalnız metin (liste) ya da dokununca çalışan seçenek. */
export type PopItem = string | { text: string; icon?: string; danger?: boolean; run: () => void; keep?: boolean; checked?: () => boolean };
export const pop = reactive({ open: false, host: 0, right: false, x: 0, top: 0, bottom: 0, maxH: 0, above: false, title: '', items: [] as PopItem[] });
let popBack: null | (() => void) = null, hostSeq = 0;
const hosts: { id: number; view: () => any }[] = [];
export function registerPopHost(view: () => any) { const h = { id: ++hostSeq, view }; hosts.push(h); return { id: h.id, off: () => { const i = hosts.indexOf(h); if (i >= 0) hosts.splice(i, 1); if (pop.host === h.id) closePopover(); } }; }
export function openPopover(anchor: any, title: string, items: PopItem[]) {
  const h = hosts[hosts.length - 1]; const root = h?.view(); // PopHost'un kapladığı alan
  if (!root || !anchor) return;
  const p = anchor.getLocationRelativeTo(root), a = anchor.getActualSize(), r = root.getActualSize();
  const below = r.height - (p.y + a.height) - 24;
  pop.above = below < 220 && p.y > below;
  // Kutu içeriği kadar geniştir. Sağ yarıdaki öğede (ör. filtre) sayfanın sağ kenar boşluğuna (16) dayanır,
  // sol yarıda öğenin sol kenarından başlar.
  pop.right = p.x + a.width / 2 > r.width / 2;
  pop.x = Math.max(16, Math.min(p.x, r.width - 176));
  pop.top = pop.above ? 0 : p.y + a.height + 6;
  pop.maxH = pop.above ? p.y - 20 : below;
  pop.bottom = r.height - p.y + 6; // yukarıda açılırken alt kenar öğenin üstüne hizalanır
  pop.title = title; pop.items = items; pop.host = h.id; pop.open = true;
  popBack?.(); popBack = onBack(closePopover);
}
export function closePopover() { pop.open = false; popBack?.(); popBack = null; }
/** Başka sekmeden (Program) bir derse gidilir: Notlar açılır, ders genişler ve sayfa o derse kayar. */
export function openCourse(code: string) { ui.notesSeg = 'donem'; ui.openCourse = code; ui.tab = 'notes'; ui.scrollCourse = code; }

// Geri tuşu: önce açık pencere/sayfa/ders kapanır, sonra Bugün'e dönülür; Bugün'de çıkış sorulur.
const closers: (() => void)[] = [];
/** Açılan pencere kendi kapatıcısını kaydeder; geri tuşu en üsttekini kapatır. Dönen fonksiyon kaydı siler. */
export function onBack(close: () => void) { closers.push(close); return () => { const i = closers.indexOf(close); if (i >= 0) closers.splice(i, 1); }; }
// Sekme değişince açık kutu/menü/pencere kalmaz (hepsi onBack'e kayıtlı).
export function closeAll() { while (closers.length) closers.pop()!(); }
watch(() => ui.tab, closeAll);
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
