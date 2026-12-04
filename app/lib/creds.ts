// Oturum boyunca giriş bilgisi: yalnız bellekte. Diske yazılmaz; kalıcı saklama yalnız
// biyometrik açıkken ve şifreli olarak lib/vault.ts'de. Okulun posta sunucusu (IMAP/SMTP) şifreyle
// çalıştığı ve Keycloak oturumu 30 dk'da bittiği için şifre oturum boyunca gerekir.
export type Login = { user: string; pass: string };
let mem: Login | null = null;
export const setCreds = (l: Login) => { mem = l; };
export const getCreds = () => mem;
export const clearCreds = () => { mem = null; };
