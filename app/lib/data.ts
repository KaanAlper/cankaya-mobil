// Uygulama verisi: /api/v1/me/* uçları (bkz. ~/cankaya-ss/ICERIK.md).
// Her yanıt cihazda saklanır: uygulama önce son veriyle anında açılır, arkada tazelenir.
import { loc } from './i18n';
import { seal, open, dropKey } from './cachecrypt';
import { reactive } from 'nativescript-vue';
import { ApplicationSettings, Http } from '@nativescript/core';
import { accessToken } from './auth';

export type Course = { day_of_week: number; hour: number; course_label: string; place: string };
export type Exam = {
  course_code: string; ad: string; exam_no: number; date: string;
  start_time: string; end_time: string; places: string[]; description: string | null;
};

export const state = reactive({
  ready: false,
  summary: null as any,
  facts: null as any,
  schedule: [] as Course[],
  exams: [] as Exam[],
  taken: null as any,
  attendance: null as any,
  transcripts: null as any,
  curriculum: null as any,
  calendar: null as any,
  announcements: [] as { subject: string; date: string }[],
  stats: null as any,
});

const API = 'https://vueapp.cankaya.edu.tr/api/v1/me/';

/** Tek uç: token eklenir, 401'de bir kez yenilenip tekrar denenir. */
/** Yazma isteği (JSON). Hata durumunda { status, detail } fırlatır (portaldaki gibi detail koduna göre mesaj). */
export async function post(path: string, body: any, retry = true): Promise<any> {
  const r = await Http.request({ url: API + path, method: 'POST', headers: { Authorization: `Bearer ${await accessToken()}`, Accept: 'application/json', 'Content-Type': 'application/json' }, content: JSON.stringify(body), timeout: 20000 });
  if (r.statusCode === 401 && retry) return post(path, body, false);
  let j: any = null; try { j = r.content?.toJSON(); } catch {}
  if (r.statusCode < 200 || r.statusCode >= 300) throw { status: r.statusCode, detail: j?.detail };
  return j;
}

/** İkili dosya ucu (ör. başvuru belgesi): Java bayt dizisi ve türü. Önbelleğe yazılmaz. */
export async function apiBytes(path: string, retry = true): Promise<{ bytes: any; type: string } | null> {
  const r = await Http.request({ url: API + path, method: 'GET', headers: { Authorization: `Bearer ${await accessToken()}` }, timeout: 30000 });
  if (r.statusCode === 401 && retry) return apiBytes(path, false);
  if (r.statusCode !== 200) throw { status: r.statusCode };
  return { bytes: (r.content as any).raw.toByteArray(), type: String(r.headers?.['Content-Type'] || r.headers?.['content-type'] || '') };
}

/** Görüntü ucu (ör. photo/latest): yetkili istekle ImageSource. Önbelleğe yazılmaz. */
export async function apiImage(path: string, retry = true): Promise<any> {
  const r = await Http.request({ url: API + path, method: 'GET', headers: { Authorization: `Bearer ${await accessToken()}` }, timeout: 20000 });
  if (r.statusCode === 401 && retry) return apiImage(path, false);
  if (r.statusCode !== 200) return null;
  return r.content!.toImage();
}

/** persist: yanıt cihazda önbelleğe yazılsın mı (yalnız ana ekran verileri; hassas sayfalar yazılmaz). */
export async function api(path: string, retry = true, persist = true): Promise<any> {
  const r = await Http.request({ url: API + path, method: 'GET', headers: { Authorization: `Bearer ${await accessToken()}`, Accept: 'application/json' }, timeout: 20000 });
  if (r.statusCode === 401 && retry) return api(path, false, persist);
  if (r.statusCode === 204) return null;
  if (r.statusCode !== 200) throw new Error(`${path}: ${r.statusCode}`);
  const j = r.content!.toJSON();
  if (persist) ApplicationSettings.setString('c:' + path, seal(JSON.stringify(j)));
  return j;
}
// Önbellek şifreli (cachecrypt.ts). Eski sürümlerin şifresiz yazdığı ya da çözülemeyen kayıt silinir.
const cached = (path: string) => {
  const v = ApplicationSettings.getString('c:' + path); if (!v) return null;
  let plain = open(v);
  // 1.1 ve öncesi düz JSON yazıyordu: bir kez şifrelenip yerine yazılır.
  if (plain == null && (v[0] === '{' || v[0] === '[')) { plain = v; ApplicationSettings.setString('c:' + path, seal(v)); }
  if (plain == null) { ApplicationSettings.remove('c:' + path); return null; }
  try { return JSON.parse(plain); } catch { return null; }
};

const SOURCES: [string, (j: any) => void][] = [
  ['summary', j => (state.summary = j)],
  ['quick-facts', j => (state.facts = j)],
  ['course-schedule', j => (state.schedule = j.courses)],
  ['exams', j => (state.exams = j.exams)],
  ['taken-courses', j => (state.taken = j)],
  ['attendance', j => (state.attendance = j)],
  ['transcripts', j => (state.transcripts = j)],
  ['curriculum', j => (state.curriculum = j)],
  ['academic-calendar', j => (state.calendar = j)],
  ['announcements/all', j => (state.announcements = j.announcements)],
  ['taken-courses/stats', j => (state.stats = j)],
];

/** Cihazdaki son veri: varsa uygulama bununla hemen açılır. */
export function loadCache(): boolean {
  // Profil (summary) yeterli; diğerleri varsa yüklenir, yoksa arkadan tazelenince gelir.
  for (const [p, set] of SOURCES) { const j = cached(p); if (j) try { set(j); } catch {} }
  state.ready = !!state.summary;
  return state.ready;
}

/** Hepsini paralel tazeler. Tek bir uç hata verirse diğerleri yine güncellenir. */
export async function refreshAll() {
  const res = await Promise.allSettled(SOURCES.map(async ([p, set]) => set(await api(p))));
  const failed = res.filter(r => r.status === 'rejected').length;
  if (failed < SOURCES.length) state.ready = true;
  if (failed) throw new Error(`${failed} sources failed`); // yalnız iç kullanım, ekranda gösterilmez
}

/** Önbellekteki bütün yanıtlar (c:*), eski sürümlerin yazdıkları dahil. */
export function clearCache() {
  for (const k of ApplicationSettings.getAllKeys()) if (k.startsWith('c:')) ApplicationSettings.remove(k);
  dropKey();
}
/** Yalnız ana ekran verileri (SOURCES) önbellekte kalır; başka c:* kaydı (eski sürümlerden) silinir. */
export function dropStaleCache() {
  const keep = new Set(SOURCES.map(([p]) => 'c:' + p));
  for (const k of ApplicationSettings.getAllKeys()) if (k.startsWith('c:') && !keep.has(k)) ApplicationSettings.remove(k);
}
/** Bellekteki veriler (başka bir öğrenci girerse öncekinin verisi görünmesin). Yalnız ekranlar kapalıyken (giriş ekranında) çağrılır. */
export function resetState() {
  for (const k of Object.keys(state)) if (k !== 'ready') (state as any)[k] = Array.isArray((state as any)[k]) ? [] : null;
  state.ready = false;
}

/** Ders adı: alınan derslerden, yoksa sınavlardan. */
export function courseName(code: string): string {
  const t = state.taken;
  const all = t ? [...t.main, ...t.double_major] : [];
  return loc(all.find((x: any) => x.course_code === code), 'ad') || loc(state.exams.find(e => e.course_code === code), 'ad') || code;
}

export type Block = { label: string; code: string; sec: string; start: number; count: number; places: string[]; with: string[]; lane?: number; cols?: number };

/** Bir günün dersleri: aynı dersin ardışık saatleri tek blok; çakışanlar `with` alanında. */
export function blocks(day: number): Block[] {
  const items = state.schedule.filter(s => s.day_of_week === day)
    .sort((a, b) => a.hour - b.hour || a.course_label.localeCompare(b.course_label));
  const out: Block[] = [];
  for (const c of items) {
    const prev = out.find(b => b.label === c.course_label && b.start + b.count === c.hour);
    if (prev) { prev.count++; if (!prev.places.includes(c.place)) prev.places.push(c.place); }
    else { const [code, sec] = c.course_label.split(' - '); out.push({ label: c.course_label, code, sec, start: c.hour, count: 1, places: [c.place], with: [] }); }
  }
  out.sort((a, b) => a.start - b.start);
  for (const b of out) b.with = out.filter(o => o !== b && o.start < b.start + b.count && b.start < o.start + o.count).map(o => o.code);
  return out;
}
export const bStart = (b: Block) => b.start * 60 + 20;
export const bEnd = (b: Block) => (b.start + b.count) * 60 + 10;
