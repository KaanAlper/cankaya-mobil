// Fotoğraf yükleme: portaldaki PhotoTab + index-*.js kırpma fonksiyonlarının (yA, bA, Wb, kA) karşılığı.
// Çerçeve 3:4; çıktı 600×800 JPEG (0.9), POST /me/photo { content }. Kısa kenar en az 300 px.
import { Application } from '@nativescript/core';
const g = globalThis as any; const AN = g.android, JV = g.java;

export const OUT_W = 600, OUT_H = 800, MIN_SIDE = 300, MAX_MB = 15;
export type Crop = { scale: number; min: number; max: number; x: number; y: number };

/** Kaplama ölçeği ile başlangıç (yA). */
export function initCrop(iw: number, ih: number, W: number, H: number): Crop {
  const s = Math.max(W / iw, H / ih); return { scale: s, min: s, max: s * 4, x: (W - iw * s) / 2, y: (H - ih * s) / 2 };
}
/** Görüntü çerçeveden kaçmasın (Wb). */
export function clampPos(x: number, y: number, iw: number, ih: number, s: number, W: number, H: number) {
  return { x: Math.min(0, Math.max(W - iw * s, x)), y: Math.min(0, Math.max(H - ih * s, y)) };
}
/** Çerçeve merkezine göre yakınlaştırma (bA). */
export function zoomTo(c: Crop, scale: number, iw: number, ih: number, W: number, H: number): Crop {
  const s = Math.min(c.max, Math.max(c.min, scale)); const ax = (W / 2 - c.x) / c.scale, ay = (H / 2 - c.y) / c.scale;
  return { ...c, scale: s, ...clampPos(W / 2 - ax * s, H / 2 - ay * s, iw, ih, s, W, H) };
}
/** Kaynak görüntüde kırpılacak dikdörtgen (kA). */
export function sourceRect(c: Crop, iw: number, ih: number, W: number, H: number) {
  const sw = Math.min(iw, W / c.scale), sh = Math.min(ih, H / c.scale);
  return { sx: Math.min(iw - sw, Math.max(0, -c.x / c.scale)), sy: Math.min(ih - sh, Math.max(0, -c.y / c.scale)), sw, sh };
}

/** Seçilen dosyayı belleği taşırmadan (uzun kenar ≤ 2400) ve EXIF yönüyle okur. */
export function decode(uri: any): any | null {
  const cr = (Application.android.foregroundActivity || Application.android.startActivity).getContentResolver();
  try {
    const o = new AN.graphics.BitmapFactory.Options(); o.inJustDecodeBounds = true;
    AN.graphics.BitmapFactory.decodeStream(cr.openInputStream(uri), null, o);
    let ss = 1; while (Math.max(o.outWidth, o.outHeight) / ss > 2400) ss *= 2;
    const o2 = new AN.graphics.BitmapFactory.Options(); o2.inSampleSize = ss;
    let b = AN.graphics.BitmapFactory.decodeStream(cr.openInputStream(uri), null, o2); if (!b) return null;
    try {
      const deg = { 6: 90, 3: 180, 8: 270 }[new AN.media.ExifInterface(cr.openInputStream(uri)).getAttributeInt('Orientation', 1) as 6 | 3 | 8] || 0;
      if (deg) { const m = new AN.graphics.Matrix(); m.postRotate(deg); b = AN.graphics.Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true); }
    } catch {}
    return { bitmap: b, scaled: ss }; // scaled: küçük kenar kontrolü orijinal boyuta göre yapılır
  } catch { return null; }
}

/** Kırpılmış alanı beyaz zeminli 600×800 JPEG (0.9) olarak base64 döndürür. */
export function render(bitmap: any, r: { sx: number; sy: number; sw: number; sh: number }): string {
  const out = AN.graphics.Bitmap.createBitmap(OUT_W, OUT_H, AN.graphics.Bitmap.Config.ARGB_8888);
  const cv = new AN.graphics.Canvas(out); cv.drawColor(AN.graphics.Color.WHITE);
  const p = new AN.graphics.Paint(); p.setFilterBitmap(true);
  cv.drawBitmap(bitmap, new AN.graphics.Rect(Math.round(r.sx), Math.round(r.sy), Math.round(r.sx + r.sw), Math.round(r.sy + r.sh)), new AN.graphics.Rect(0, 0, OUT_W, OUT_H), p);
  const bos = new JV.io.ByteArrayOutputStream(); out.compress(AN.graphics.Bitmap.CompressFormat.JPEG, 90, bos);
  return AN.util.Base64.encodeToString(bos.toByteArray(), 2);
}
