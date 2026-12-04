// Android'in kendi belge seçicisi (ACTION_OPEN_DOCUMENT): kullanıcı bir dosya seçer, uygulama yalnız o dosyayı okur.
// Depolama izni gerekmez.
import { Application } from '@nativescript/core';
const g = globalThis as any; const AN = g.android, JV = g.java;
const REQ = 7311;

export type Picked = { name: string; size: number; type: string; uri: any };

export function pickDocument(mimes: string[]): Promise<Picked | null> {
  return new Promise(resolve => {
    const act: any = Application.android.foregroundActivity || Application.android.startActivity;
    const I = AN.content.Intent;
    const intent = new I(I.ACTION_OPEN_DOCUMENT).addCategory(I.CATEGORY_OPENABLE).setType(mimes.length === 1 ? mimes[0] : '*/*');
    const arr = (Array as any).create(JV.lang.String, mimes.length); mimes.forEach((m, i) => (arr[i] = m));
    intent.putExtra(I.EXTRA_MIME_TYPES, arr);
    const onResult = (a: any) => {
      if (a.requestCode !== REQ) return;
      Application.android.off('activityResult', onResult);
      const uri = a.resultCode === AN.app.Activity.RESULT_OK && a.intent ? a.intent.getData() : null;
      if (!uri) return resolve(null);
      const cr: any = act.getContentResolver(); let name = 'belge', size = -1;
      const c = cr.query(uri, null, null, null, null);
      if (c) { try { if (c.moveToFirst()) { const ni = c.getColumnIndex('_display_name'), si = c.getColumnIndex('_size'); if (ni >= 0) name = c.getString(ni); if (si >= 0 && !c.isNull(si)) size = c.getLong(si); } } finally { c.close(); } }
      resolve({ name, size: Number(size), type: String(cr.getType(uri) || ''), uri });
    };
    Application.android.on('activityResult', onResult);
    act.startActivityForResult(intent, REQ);
  });
}

/** Seçilen dosyanın içeriği base64 (en çok maxBytes; aşarsa null). */
export function readBase64(p: Picked, maxBytes: number): string | null {
  const act: any = Application.android.foregroundActivity || Application.android.startActivity;
  const input = act.getContentResolver().openInputStream(p.uri);
  const out = new JV.io.ByteArrayOutputStream();
  try {
    const buf = (Array as any).create('byte', 8192); let n: number;
    while ((n = input.read(buf)) > 0) { out.write(buf, 0, n); if (out.size() > maxBytes) return null; }
  } finally { input.close(); }
  return AN.util.Base64.encodeToString(out.toByteArray(), 2);
}

/** Portaldaki ImageField ile aynı: uzun kenar en çok 1600 px, beyaz zemin, JPEG kalite 0.85→0.75→0.60→0.45
 *  ile 2 MB altına inene dek sıkıştırılır; EXIF yönü uygulanır. Sonuç base64 (null: okunamadı / küçültülemedi). */
export function readImageJpeg(p: Picked, maxSide = 1600, maxBytes = 2 * 1024 * 1024): string | null {
  const act: any = Application.android.foregroundActivity || Application.android.startActivity;
  const cr = act.getContentResolver();
  try {
    let src = AN.graphics.BitmapFactory.decodeStream(cr.openInputStream(p.uri)); if (!src) return null;
    // EXIF yönü (telefon fotoğrafları çoğu zaman yan kaydedilir)
    try {
      const ex = new AN.media.ExifInterface(cr.openInputStream(p.uri));
      const o = ex.getAttributeInt('Orientation', 1); const deg = o === 6 ? 90 : o === 3 ? 180 : o === 8 ? 270 : 0;
      if (deg) { const m = new AN.graphics.Matrix(); m.postRotate(deg); src = AN.graphics.Bitmap.createBitmap(src, 0, 0, src.getWidth(), src.getHeight(), m, true); }
    } catch { /* EXIF yok */ }
    const w = src.getWidth(), h = src.getHeight(); const r = Math.min(1, maxSide / Math.max(w, h));
    const tw = Math.max(1, Math.round(w * r)), th = Math.max(1, Math.round(h * r));
    const out = AN.graphics.Bitmap.createBitmap(tw, th, AN.graphics.Bitmap.Config.ARGB_8888);
    const cv = new AN.graphics.Canvas(out); cv.drawColor(AN.graphics.Color.WHITE);
    cv.drawBitmap(AN.graphics.Bitmap.createScaledBitmap(src, tw, th, true), 0, 0, null);
    for (const q of [85, 75, 60, 45]) {
      const bos = new JV.io.ByteArrayOutputStream();
      out.compress(AN.graphics.Bitmap.CompressFormat.JPEG, q, bos);
      if (bos.size() <= maxBytes) return AN.util.Base64.encodeToString(bos.toByteArray(), 2);
    }
    return null;
  } catch { return null; }
}

/** Android'in "farklı kaydet" penceresi (ACTION_CREATE_DOCUMENT): kullanıcı yeri seçer, izin gerekmez. */
export function saveDocument(name: string, mime: string, bytes: any): Promise<boolean> {
  return new Promise(resolve => {
    const act: any = Application.android.foregroundActivity || Application.android.startActivity;
    const I = AN.content.Intent;
    const intent = new I(I.ACTION_CREATE_DOCUMENT).addCategory(I.CATEGORY_OPENABLE).setType(mime || 'application/octet-stream').putExtra(I.EXTRA_TITLE, name);
    const REQ_SAVE = 7312;
    const onResult = (a: any) => {
      if (a.requestCode !== REQ_SAVE) return;
      Application.android.off('activityResult', onResult);
      const uri = a.resultCode === AN.app.Activity.RESULT_OK && a.intent ? a.intent.getData() : null;
      if (!uri) return resolve(false);
      try { const out = act.getContentResolver().openOutputStream(uri); out.write(bytes); out.close(); resolve(true); } catch { resolve(false); }
    };
    Application.android.on('activityResult', onResult);
    act.startActivityForResult(intent, REQ_SAVE);
  });
}
