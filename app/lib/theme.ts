// Koyu/açık tema takibi: ders renkleri gibi JS'te hesaplanan renkler için.
import { Application, isAndroid, Utils } from '@nativescript/core';
import { ref } from 'nativescript-vue';

export const dark = ref(false);
function read() { dark.value = Application.systemAppearance?.() === 'dark'; }
Application.on(Application.launchEvent, read);
Application.on(Application.systemAppearanceChangedEvent, read);
read();

/** Android 15+ (edge-to-edge) üst durum çubuğu yüksekliği (dp); eski sürümlerde 0. */
export function statusBarHeight(): number {
  if (!isAndroid || android.os.Build.VERSION.SDK_INT < 35) return 0;
  try {
    const act = Application.android.foregroundActivity || Application.android.startActivity;
    const insets = act?.getWindow?.()?.getDecorView?.()?.getRootWindowInsets?.();
    const topPx = insets?.getInsets?.(android.view.WindowInsets.Type.statusBars())?.top || 0;
    if (topPx > 0) return Utils.layout.toDeviceIndependentPixels(topPx);
    const res = Utils.android.getApplicationContext().getResources();
    const id = res.getIdentifier('status_bar_height', 'dimen', 'android');
    if (id > 0) return Utils.layout.toDeviceIndependentPixels(res.getDimensionPixelSize(id));
  } catch {}
  return 0;
}

/** Durum çubuğu rengini ve ikon tonunu ayarlar (darkBg=true → açık/beyaz ikonlar). */
export function setStatusBar(darkBg: boolean, color?: string) {
  if (!isAndroid) return;
  const apply = () => {
    try {
      const act = Application.android.foregroundActivity || Application.android.startActivity;
      const win = act?.getWindow?.();
      if (!win) return;
      const sdk = android.os.Build.VERSION.SDK_INT;
      win.clearFlags(android.view.WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
      win.addFlags(android.view.WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
      if (color && sdk < 35) {
        win.setStatusBarColor(android.graphics.Color.parseColor(color));
      }
      if (sdk >= 30) {
        const ctrl = win.getInsetsController?.();
        const LIGHT = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
        if (ctrl) ctrl.setSystemBarsAppearance(darkBg ? 0 : LIGHT, LIGHT);
      } else if (sdk >= 23) {
        const dv = win.getDecorView();
        let flags = dv.getSystemUiVisibility();
        if (darkBg) flags &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        else flags |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        dv.setSystemUiVisibility(flags);
      }
    } catch {}
  };
  apply();
  setTimeout(apply, 50);
}
