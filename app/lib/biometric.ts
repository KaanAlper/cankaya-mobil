// Biyometrik giriş: oturum telefonda açık kalır, açılışta parmak izi/yüz ile kilit açılır.
import { t } from './i18n';
import { FingerprintAuth } from '@nativescript/fingerprint-auth';
const fp = new FingerprintAuth();
export async function biometricAvailable() { try { return (await fp.available()).any; } catch { return false; } }
export async function verifyBiometric(): Promise<boolean> {
  try { await fp.verifyFingerprint({ title: t('brand.line1'), subTitle: t('bio.unlock'), message: t('bio.prompt') }); return true; }
  catch { return false; }
}
