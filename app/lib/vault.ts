// Şifre kasası: giriş bilgisi Android Keystore'daki bir AES-GCM anahtarıyla şifrelenir.
// Anahtar yalnız biyometrik doğrulamadan hemen sonra (BiometricPrompt + CryptoObject) kullanılabilir ve
// telefona yeni parmak izi/yüz eklenince Android onu kalıcı olarak geçersiz kılar. Diskte yalnız şifreli veri durur.
// Biyometrik kapalıyken şifre hiç diske yazılmaz (lib/creds.ts: yalnız bellekte).
import { Application, ApplicationSettings, Utils } from '@nativescript/core';
import { t } from './i18n';

// Java/Android sınıfları (bu sınıfların TS tipleri projede yok).
const g = globalThis as any; const AX = g.androidx, JX = g.javax, JV = g.java, AN = g.android;

const KEY = 'cankaya_vault';
const STORE = 'vault'; // ApplicationSettings: { iv, ct } (base64)
const B64 = 2; // AN.util.Base64.NO_WRAP
const KP = () => AN.security.keystore.KeyProperties;
const BM = () => AX.biometric.BiometricManager;

export type Login = { user: string; pass: string };
/** Kasa açılamadı: 'cancel' kullanıcı vazgeçti, 'invalidated' biyometrik kayıtlar değişti, 'error' diğer. */
export class VaultError extends Error { constructor(public kind: 'cancel' | 'invalidated' | 'error', msg: string = kind) { super(msg); } }

export function biometricAvailable(): boolean {
  try { return BM().from(Utils.android.getApplicationContext()).canAuthenticate(BM().Authenticators.BIOMETRIC_STRONG) === BM().BIOMETRIC_SUCCESS; }
  catch { return false; }
}
export const hasVault = () => !!ApplicationSettings.getString(STORE);

function keyStore() { const ks = JV.security.KeyStore.getInstance('AndroidKeyStore'); ks.load(null); return ks; }
function getKey(create: boolean) {
  const ks = keyStore();
  if (!ks.containsAlias(KEY)) {
    if (!create) return null;
    const gen = JX.crypto.KeyGenerator.getInstance(KP().KEY_ALGORITHM_AES, 'AndroidKeyStore');
    gen.init(new AN.security.keystore.KeyGenParameterSpec.Builder(KEY, KP().PURPOSE_ENCRYPT | KP().PURPOSE_DECRYPT)
      .setBlockModes([KP().BLOCK_MODE_GCM]).setEncryptionPaddings([KP().ENCRYPTION_PADDING_NONE]).setKeySize(256)
      .setUserAuthenticationRequired(true) // süre verilmedi: her kullanımda ayrı doğrulama (CryptoObject)
      .setInvalidatedByBiometricEnrollment(true)
      .build());
    gen.generateKey();
  }
  return ks.getKey(KEY, null);
}
const cipher = () => JX.crypto.Cipher.getInstance('AES/GCM/NoPadding');

/** Biyometrik penceresi; doğrulanınca Keystore'un kilidini açtığı Cipher döner. */
function prompt(c: any, subtitle: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const Callback = (AX.biometric.BiometricPrompt.AuthenticationCallback as any).extend({
      onAuthenticationSucceeded(r: any) { resolve(r.getCryptoObject().getCipher()); },
      // Tek başarısız deneme pencereyi kapatmaz; yalnız hata/iptal sonlandırır.
      onAuthenticationError(code: number, msg: any) {
        const P = AX.biometric.BiometricPrompt;
        reject(new VaultError(code === P.ERROR_USER_CANCELED || code === P.ERROR_NEGATIVE_BUTTON || code === P.ERROR_CANCELED ? 'cancel' : 'error', String(msg)));
      },
      onAuthenticationFailed() {},
    });
    const activity = Application.android.foregroundActivity || Application.android.startActivity;
    const executor = AX.core.content.ContextCompat.getMainExecutor(Utils.android.getApplicationContext());
    const info = new AX.biometric.BiometricPrompt.PromptInfo.Builder()
      .setTitle(t('brand.full')).setSubtitle(subtitle).setNegativeButtonText(t('common.cancel'))
      .setAllowedAuthenticators(BM().Authenticators.BIOMETRIC_STRONG).build();
    new AX.biometric.BiometricPrompt(activity, executor, new Callback()).authenticate(info, new AX.biometric.BiometricPrompt.CryptoObject(c));
  });
}

/** Giriş bilgisini kasaya koyar (biyometrik doğrulama ister). */
export async function vaultSave(login: Login): Promise<void> {
  const c = cipher();
  try { c.init(JX.crypto.Cipher.ENCRYPT_MODE, getKey(true)); }
  catch (e) { vaultClear(); try { c.init(JX.crypto.Cipher.ENCRYPT_MODE, getKey(true)); } catch (e2) { throw new VaultError('error', String(e2)); } }
  const ok = await prompt(c, t('bio.saveSubtitle'));
  const ct = ok.doFinal(new JV.lang.String(JSON.stringify(login)).getBytes('UTF-8'));
  ApplicationSettings.setString(STORE, JSON.stringify({ iv: AN.util.Base64.encodeToString(ok.getIV(), B64), ct: AN.util.Base64.encodeToString(ct, B64) }));
}

/** Kasayı biyometrikle açar. Biyometrik kayıtlar değiştiyse kasa silinir ve 'invalidated' fırlatılır. */
export async function vaultOpen(): Promise<Login> {
  const raw = ApplicationSettings.getString(STORE); const key = getKey(false);
  if (!raw || !key) { vaultClear(); throw new VaultError('invalidated'); }
  const { iv, ct } = JSON.parse(raw);
  const c = cipher();
  try { c.init(JX.crypto.Cipher.DECRYPT_MODE, key, new JX.crypto.spec.GCMParameterSpec(128, AN.util.Base64.decode(iv, B64))); }
  catch (e) {
    // KeyPermanentlyInvalidatedException: yeni parmak izi/yüz eklendi ya da ekran kilidi kaldırıldı.
    vaultClear(); throw new VaultError('invalidated', String(e));
  }
  const ok = await prompt(c, t('bio.unlock'));
  const plain = ok.doFinal(AN.util.Base64.decode(ct, B64));
  return JSON.parse(String(new JV.lang.String(plain, 'UTF-8')));
}

export function vaultClear() {
  ApplicationSettings.remove(STORE);
  try { const ks = keyStore(); if (ks.containsAlias(KEY)) ks.deleteEntry(KEY); } catch {}
}
