// Posta: işçiye komut gönderip yanıtı bekleyen ince istemci + ekranların paylaştığı durum.
import { t } from './i18n';
import { reactive } from 'nativescript-vue';
import { SecureStorage } from '@nativescript/secure-storage';

const secure = new SecureStorage();
let worker: Worker | null = null; let seq = 0;
const waiting = new Map<number, { res: (v: any) => void; rej: (e: any) => void }>();
function w() {
  if (worker) return worker;
  worker = new Worker(new URL('../workers/mail.worker.ts', import.meta.url));
  worker.onmessage = (e: any) => { const p = waiting.get(e.data.id); if (!p) return; waiting.delete(e.data.id); e.data.ok ? p.res(e.data.data) : p.rej(new Error(e.data.error)); };
  return worker;
}
export function call<T = any>(cmd: string, args?: any): Promise<T> {
  return new Promise((res, rej) => { const id = ++seq; waiting.set(id, { res, rej }); w().postMessage({ id, cmd, args }); });
}

/** Posta kullanıcı adı: öğrenci numarasının başındaki "20" yerine "c" (BİM rehberi). */
export const mailUser = (studentNo: string) => 'c' + studentNo.replace(/^20/, '');
/** Posta şifresi şifreli depoda (Hawk); yalnız IMAP/SMTP için. */
export function saveMailCreds(studentNo: string, pass: string) { secure.setSync({ key: 'loginUser', value: studentNo }); secure.setSync({ key: 'mailUser', value: mailUser(studentNo) }); secure.setSync({ key: 'mailPass', value: pass }); }
export function clearMailCreds() { for (const key of ['loginUser', 'mailUser', 'mailPass']) secure.removeSync({ key }); }
export const hasMailCreds = () => !!secure.getSync({ key: 'mailPass' });

/** Klasör → i18n anahtarı. */
export const FOLDER_NAMES: Record<string, string> = { INBOX: 'mail.folder.inbox', Starred: 'mail.folder.starred', Sent: 'mail.folder.sent', Drafts: 'mail.folder.drafts', Archive: 'mail.folder.archive', Trash: 'mail.folder.trash' };
export const mail = reactive({ ready: false, error: '', total: 0, more: false, folder: 'INBOX', folders: [] as { path: string; total: number; unread: number }[], items: [] as any[], loading: false });

let logged = false;
async function ensureLogin() {
  if (logged) return;
  const user = secure.getSync({ key: 'mailUser' }), pass = secure.getSync({ key: 'mailPass' });
  if (!pass) throw new Error(t('mail.passwordNeeded'));
  await call('login', { user, pass }); logged = true;
}
export async function loadFolder(folder = mail.folder) {
  mail.folder = folder; mail.loading = true; mail.error = '';
  try {
    await ensureLogin();
    const [list, folders] = await Promise.all([folder === 'Starred' ? call('flagged') : call('list', { folder, limit: 40 }), call('folders')]);
    const order = ['INBOX', 'Starred', 'Sent', 'Drafts', 'Archive', 'Trash'];
    const starred = folder === 'Starred' ? list.items.length : mail.folders.find(f => f.path === 'Starred')?.total ?? 0;
    mail.folders = [...folders, { path: 'Starred', total: starred, unread: 0 }].sort((a, b) => (order.indexOf(a.path) + 99) % 99 - (order.indexOf(b.path) + 99) % 99);
    mail.items = list.items; mail.total = list.total; mail.more = folder !== 'Starred' && list.items.length < list.total; mail.ready = true;
  } catch (e: any) { mail.error = e?.message || String(e); logged = false; }
  finally { mail.loading = false; }
}
/** Aşağı kaydırınca: sunucudaki bir sonraki (daha eski) 40 ileti eklenir. */
let loadingMore = false;
export async function loadMore() {
  if (loadingMore || !mail.more || mail.loading) return; loadingMore = true;
  try {
    await ensureLogin();
    const r = await call('list', { folder: mail.folder, offset: mail.items.length, limit: 40 });
    const seen = new Set(mail.items.map(m => m.uid));
    mail.items = [...mail.items, ...r.items.filter((m: any) => !seen.has(m.uid))];
    mail.more = mail.items.length < r.total && r.items.length > 0;
  } catch { /* sessiz: bir sonraki kaydırmada tekrar denenir */ } finally { loadingMore = false; }
}
export const readMessage = async (folder: string, uid: number) => { await ensureLogin(); return call('read', { folder, uid }); };
export const setFlag = async (folder: string, uid: number, which: 'seen' | 'flagged', value: boolean) => { await ensureLogin(); return call('flag', { folder, uid, which, value }); };
export const moveTo = async (folder: string, uid: number, target: string) => { await ensureLogin(); return call('move', { folder, uid, target }); };
export const sendMail = async (m: any) => { await ensureLogin(); return call('send', m); };
export const saveDraft = async (m: any) => { await ensureLogin(); return call('saveDraft', m); };
