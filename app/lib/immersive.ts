// Tam ekran: durum çubuğu ve gezinme çubuğu gizli; kenardan kaydırınca geçici görünür.
import { Application, isAndroid } from '@nativescript/core';
declare const android: any;

function apply(activity: any) {
  if (!isAndroid || !activity) return;
  const win = activity.getWindow();
  const sdk = android.os.Build.VERSION.SDK_INT;
  if (sdk >= 30) {
    const c = win.getInsetsController();
    if (!c) return;
    c.hide(android.view.WindowInsets.Type.statusBars() | android.view.WindowInsets.Type.navigationBars());
    c.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  } else {
    const V = android.view.View;
    win.getDecorView().setSystemUiVisibility(V.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | V.SYSTEM_UI_FLAG_FULLSCREEN | V.SYSTEM_UI_FLAG_HIDE_NAVIGATION | V.SYSTEM_UI_FLAG_LAYOUT_STABLE | V.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | V.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
  }
}

export function enableImmersive() {
  if (!isAndroid) return;
  Application.android.on('activityResumed', (a: any) => apply(a.activity));
  Application.android.on('activityStarted', (a: any) => apply(a.activity));
}
