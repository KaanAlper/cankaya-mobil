// Okulun Keycloak'u ile giriş: Authorization Code + PKCE (S256).
// GEÇİCİ: Bilgi İşlem mobil client tanımlayana kadar web portalının public client'ı (sql-spa)
// ve onun yönlendirme adresi kullanılıyor. Şifre uygulamadan geçmez; giriş okulun sayfasında yapılır.
// Mobil client gelince yalnız CLIENT_ID ve REDIRECT değişir.
import { t, i18n } from './i18n';
import { ApplicationSettings, Http } from '@nativescript/core';
import { SecureStorage } from '@nativescript/secure-storage';

declare const java: any;
declare const android: any;

export const ISSUER = 'https://oauth.cankaya.edu.tr/realms/sql';
export const CLIENT_ID = 'sql-spa';
export const REDIRECT = 'https://vueapp.cankaya.edu.tr/';
const TOKEN_URL = `${ISSUER}/protocol/openid-connect/token`;

// android.util.Base64: URL_SAFE(8) | NO_WRAP(2) | NO_PADDING(1)
const B64 = 8 | 2 | 1;
function b64url(bytes: any): string { return android.util.Base64.encodeToString(bytes, B64); }
function randomBytes(n: number): any {
  const arr = (Array as any).create('byte', n);
  new java.security.SecureRandom().nextBytes(arr);
  return arr;
}
function sha256(text: string): any {
  const md = java.security.MessageDigest.getInstance('SHA-256');
  return md.digest(new java.lang.String(text).getBytes('US-ASCII'));
}

let pending: { verifier: string; state: string } | null = null;

/** Giriş sayfasının adresi; doğrulayıcı (verifier) bellekte tutulur. */
export function authorizeUrl(): string {
  const verifier = b64url(randomBytes(32));
  const state = b64url(randomBytes(16));
  pending = { verifier, state };
  const q = {
    client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: 'code', response_mode: 'query', ui_locales: i18n.lang, // Keycloak hata mesajı seçili dilde
    scope: 'openid', state, code_challenge: b64url(sha256(verifier)), code_challenge_method: 'S256',
  };
  return `${ISSUER}/protocol/openid-connect/auth?` + Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

/** WebView'in gittiği adres yönlendirme adresiyse kodu döndürür. */
export function codeFromRedirect(url: string): string | null {
  if (!url.startsWith(REDIRECT) || !pending) return null;
  const q = url.split('?')[1]?.split('#')[0] || '';
  const p: Record<string, string> = {};
  for (const kv of q.split('&')) { const [k, v] = kv.split('='); if (k) p[k] = decodeURIComponent(v || ''); }
  if (p.state !== pending.state || !p.code) return null;
  return p.code;
}

type Tokens = { access: string; refresh: string; exp: number };
let tokens: Tokens | null = null;

function form(o: Record<string, string>) { return Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); }
async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const r = await Http.request({ url: TOKEN_URL, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, content: form(body), timeout: 20000 });
  if (r.statusCode !== 200) throw new Error(`Token ${r.statusCode}`);
  const j: any = r.content!.toJSON();
  const t = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in - 30) * 1000 };
  tokens = t;
  // Not: geçici olarak ApplicationSettings; yayın öncesi Android Keystore'a taşınacak.
  ApplicationSettings.setString('rt', t.refresh);
  return t;
}

export async function exchangeCode(code: string) {
  if (!pending) throw new Error(t('auth.notStarted'));
  const v = pending.verifier; pending = null;
  return tokenRequest({ grant_type: 'authorization_code', client_id: CLIENT_ID, code, redirect_uri: REDIRECT, code_verifier: v });
}

/**
 * Uygulamanın kendi giriş ekranı için: Keycloak'un giriş formunu tarayıcının yaptığı gibi doldurur.
 * Yönlendirmeler tek tek izlenir, çerezler elle taşınır; yönlendirme adresine gelinince kod alınır.
 * Şifre yalnız okulun sunucusuna gider, cihaza kaydedilmez.
 */
export async function passwordLogin(username: string, password: string) {
  const jar = new Map<string, string>();
  const keep = (h: any) => {
    for (const k of Object.keys(h || {})) if (k.toLowerCase() === 'set-cookie') {
      for (const c of ([] as string[]).concat(h[k])) { const [nv] = c.split(';'); const i = nv.indexOf('='); if (i > 0) jar.set(nv.slice(0, i).trim(), nv.slice(i + 1).trim()); }
    }
  };
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const location = (h: any) => { for (const k of Object.keys(h || {})) if (k.toLowerCase() === 'location') return String(([] as string[]).concat(h[k])[0]); return ''; };
  const unescape = (u: string) => u.replace(/&amp;/g, '&');

  // 1) Giriş sayfası (yönlendirmeleri elle izle).
  let url = authorizeUrl(), html = '';
  for (let i = 0; i < 5; i++) {
    const r = await Http.request({ url, method: 'GET', headers: { Cookie: cookie() }, dontFollowRedirects: true, timeout: 20000 });
    keep(r.headers);
    const loc = location(r.headers);
    if (r.statusCode >= 300 && r.statusCode < 400 && loc) { const code = codeFromRedirect(loc); if (code) return exchangeCode(code); url = loc; continue; }
    html = r.content!.toString(); break;
  }
  const action = html.match(/<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/)?.[1] || html.match(/action="([^"]*login-actions\/authenticate[^"]*)"/)?.[1];
  if (!action) throw new Error(t('auth.pageUnreadable'));

  // 2) Formu gönder.
  const r = await Http.request({
    url: unescape(action), method: 'POST', dontFollowRedirects: true, timeout: 20000,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie() },
    content: form({ username, password, credentialId: '' }),
  });
  keep(r.headers);
  const loc = location(r.headers);
  const code = loc ? codeFromRedirect(loc) : null;
  if (code) return exchangeCode(code);
  // Hata metni sayfadan alınır (ör. "Geçersiz kullanıcı adı veya şifre").
  const page = r.content?.toString() || '';
  const msg = page.match(/id="input-error"[^>]*>\s*([^<]+)/)?.[1] || page.match(/kc-feedback-text"?[^>]*>\s*([^<]+)/)?.[1];
  throw new Error(msg ? msg.trim() : t('auth.failed'));
}

export function hasSession() { return !!ApplicationSettings.getString('rt'); }

// Okulun Keycloak'u oturumu 30 dk işlemsizlikte bitirir (refresh_expires_in 1800), refresh token da ölür.
// Şifre posta için zaten şifreli depoda (giriş sırasında kaydedilir; biyometrik kapalıysa açılışta silinir):
// oturum bittiyse onunla arka planda yeniden giriş yapılır.
const secure = new SecureStorage();
function storedLogin(): { user: string; pass: string } | null {
  const pass = secure.getSync({ key: 'mailPass' });
  // Eski kurulumlarda yalnız posta kullanıcısı var: c2426041 → 202426041 (mailUser'ın tersi).
  const user = secure.getSync({ key: 'loginUser' }) || (secure.getSync({ key: 'mailUser' }) || '').replace(/^c/, '20');
  return pass && user ? { user, pass } : null;
}
export const canRelogin = () => !!storedLogin();
async function relogin(): Promise<string> {
  const c = storedLogin(); if (!c) throw new Error(t('auth.noSession'));
  await passwordLogin(c.user, c.pass);
  return tokens!.access;
}

/** Geçerli erişim token'ı; süresi dolduysa yeniler, oturum bittiyse saklı şifreyle yeniden girer. */
let renewing: Promise<string> | null = null;
export async function accessToken(): Promise<string> {
  if (tokens && Date.now() < tokens.exp) return tokens.access;
  if (renewing) return renewing;
  renewing = (async () => {
    const rt = tokens?.refresh || ApplicationSettings.getString('rt');
    if (rt) try { return (await tokenRequest({ grant_type: 'refresh_token', client_id: CLIENT_ID, refresh_token: rt })).access; } catch { signOut(); }
    return relogin();
  })();
  try { return await renewing; } finally { renewing = null; }
}

export function signOut() { tokens = null; ApplicationSettings.remove('rt'); }
