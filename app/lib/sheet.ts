// Alttan açılan pencere davranışı: açılırken yukarı kayar, tutamaçtan sürüklenince parmağı izler,
// yeterince çekilince ya da arkaya dokununca aşağı kayarak kapanır.
import { Screen } from '@nativescript/core';
const H = () => Screen.mainScreen.heightDIPs;

export function sheetIn(view: any) { if (!view) return; view.translateY = H(); view.animate({ translate: { x: 0, y: 0 }, duration: 260, curve: 'easeOut' }); }
export function sheetOut(view: any, scrim: any, done: () => void) {
  if (!view) return done();
  scrim?.animate({ opacity: 0, duration: 200 });
  view.animate({ translate: { x: 0, y: H() }, duration: 220, curve: 'easeIn' }).then(done, done);
}
/** Tutamaçtaki pan hareketi: state 2 = sürüyor, 3 = bitti. */
export function sheetPan(e: any, view: any, scrim: any, done: () => void) {
  if (!view) return;
  if (e.state === 2) { view.translateY = Math.max(0, e.deltaY); return; }
  if (e.state === 3) {
    if (e.deltaY > 110) sheetOut(view, scrim, done);
    else view.animate({ translate: { x: 0, y: 0 }, duration: 180, curve: 'easeOut' });
  }
}
