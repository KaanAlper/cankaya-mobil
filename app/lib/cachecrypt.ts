// Önbellek şifrelemesi: ana ekran verileri (notlar, transkript, program…) cihazda AES-GCM ile şifreli durur.
// Anahtar Android Keystore'da üretilir, cihazdan çıkarılamaz; kasadan (vault.ts) farkı biyometrik istememesi,
// böylece açılış hızı değişmez. Dosya kopyalansa (adli inceleme, root'lu cihazdan çekme) yalnız şifreli veri görünür.

const g = globalThis as any; const JX = g.javax, JV = g.java, AN = g.android;
const KEY = 'cankaya_cache';
const B64 = 2; // NO_WRAP

function key() {
  const ks = JV.security.KeyStore.getInstance('AndroidKeyStore'); ks.load(null);
  if (!ks.containsAlias(KEY)) {
    const KP = AN.security.keystore.KeyProperties;
    const gen = JX.crypto.KeyGenerator.getInstance(KP.KEY_ALGORITHM_AES, 'AndroidKeyStore');
    gen.init(new AN.security.keystore.KeyGenParameterSpec.Builder(KEY, KP.PURPOSE_ENCRYPT | KP.PURPOSE_DECRYPT)
      .setBlockModes([KP.BLOCK_MODE_GCM]).setEncryptionPaddings([KP.ENCRYPTION_PADDING_NONE]).setKeySize(256).build());
    gen.generateKey();
  }
  return ks.getKey(KEY, null);
}

/** Düz metin → "iv.şifreli" (base64). */
export function seal(text: string): string {
  const c = JX.crypto.Cipher.getInstance('AES/GCM/NoPadding');
  c.init(JX.crypto.Cipher.ENCRYPT_MODE, key());
  const ct = c.doFinal(new JV.lang.String(text).getBytes('UTF-8'));
  return `${AN.util.Base64.encodeToString(c.getIV(), B64)}.${AN.util.Base64.encodeToString(ct, B64)}`;
}

/** seal() çıktısını çözer; bozuk/eski (şifresiz) veri ya da anahtar yoksa null. */
export function open(sealed: string): string | null {
  const i = sealed.indexOf('.'); if (i < 0) return null;
  try {
    const c = JX.crypto.Cipher.getInstance('AES/GCM/NoPadding');
    c.init(JX.crypto.Cipher.DECRYPT_MODE, key(), new JX.crypto.spec.GCMParameterSpec(128, AN.util.Base64.decode(sealed.slice(0, i), B64)));
    return String(new JV.lang.String(c.doFinal(AN.util.Base64.decode(sealed.slice(i + 1), B64)), 'UTF-8'));
  } catch { return null; }
}

/** Anahtarı siler: geride kalmış şifreli kayıt varsa artık çözülemez. Yeni yazımda yeni anahtar üretilir. */
export function dropKey() {
  try { const ks = JV.security.KeyStore.getInstance('AndroidKeyStore'); ks.load(null); if (ks.containsAlias(KEY)) ks.deleteEntry(KEY); } catch {}
}
