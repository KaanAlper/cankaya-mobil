// Yan yana kaydırma: yeni içerik seçilen yönden aynı hizada girer (300 ms).
import { Screen } from '@nativescript/core';
export function slideIn(view: any, dir: number) {
  if (!view) return;
  const w = Screen.mainScreen.widthDIPs;
  // Hızlı git-gelde animasyonlar üst üste binmesin: süren animasyon iptal edilir.
  view.__slide?.cancel?.();
  view.translateX = dir * (w + 24);
  view.__slide = view.createAnimation({ translate: { x: 0, y: 0 }, duration: 240, curve: 'easeOut' });
  view.__slide.play().catch(() => {});
}
