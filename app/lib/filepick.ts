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
