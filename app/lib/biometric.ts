// Biyometrik giriş: oturum telefonda açık kalır, açılışta parmak izi/yüz ile kilit açılır.
import { FingerprintAuth } from '@nativescript/fingerprint-auth';
const fp = new FingerprintAuth();
export async function biometricAvailable() { try { return (await fp.available()).any; } catch { return false; } }
export async function verifyBiometric(): Promise<boolean> {
  try { await fp.verifyFingerprint({ title: 'Çankaya', subTitle: 'Kilidi aç', message: 'Devam etmek için parmak izini ya da yüzünü doğrula' }); return true; }
  catch { return false; }
}
