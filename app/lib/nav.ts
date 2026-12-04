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
// Bir satırın altında açılan küçük liste (ör. sınavın bütün salonları). Main.vue çizer.
/** Açılır kutu satırı: yalnız metin (liste) ya da dokununca çalışan seçenek. */
export type PopItem = string | { text: string; icon?: string; danger?: boolean; run: () => void; keep?: boolean; checked?: () => boolean };
export const pop = reactive({ open: false, x: 0, top: 0, maxH: 0, above: false, title: '', items: [] as PopItem[] });
let popRoot: any = null, popBack: null | (() => void) = null;
export const setPopRoot = (v: any) => { popRoot = v; };
export function openPopover(anchor: any, title: string, items: PopItem[]) {
  if (!popRoot || !anchor) return;
  const p = anchor.getLocationRelativeTo(popRoot), a = anchor.getActualSize(), r = popRoot.getActualSize();
  const below = r.height - (p.y + a.height) - 90; // alttaki sekme çubuğu payı
  pop.above = below < 220 && p.y > below;
  // Sağ yarıdaki öğede (ör. filtre) kutu sayfanın sağ kenar boşluğuna (16) dayanır, sol yarıda öğenin sol kenarına hizalanır. Kutu 280 dp.
  const right = p.x + a.width / 2 > r.width / 2;
  pop.x = right ? r.width - 16 - 280 : Math.max(16, Math.min(p.x, r.width - 296));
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
