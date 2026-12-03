// Yan yana kaydırma: yeni içerik seçilen yönden aynı hizada girer (300 ms).
import { Screen } from '@nativescript/core';
export function slideIn(view: any, dir: number) {
  if (!view) return;
  const w = Screen.mainScreen.widthDIPs;
  view.translateX = dir * (w + 24);
  view.animate({ translate: { x: 0, y: 0 }, duration: 300, curve: 'easeOut' });
}
