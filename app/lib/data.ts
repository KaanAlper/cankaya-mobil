// Uygulama verisi. Şimdilik geliştirme kopyasından (app/dev, git'e girmez) okunur;
// giriş bağlanınca aynı alanlar /api/v1/me/* uçlarından gelecek (bkz. ~/cankaya-ss/ICERIK.md).
import { reactive } from 'nativescript-vue';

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
});

export function loadDevSnapshot() {
  state.summary = require('../dev/summary.json');
  state.facts = require('../dev/quick-facts.json');
  state.schedule = require('../dev/course-schedule.json').courses;
  state.exams = require('../dev/exams.json').exams;
  state.taken = require('../dev/taken-courses.json');
  state.attendance = require('../dev/attendance.json');
  state.transcripts = require('../dev/transcripts.json');
  state.curriculum = require('../dev/curriculum.json');
  state.calendar = require('../dev/academic-calendar.json');
  state.announcements = require('../dev/announcements_all.json').announcements;
  state.ready = true;
}

/** Ders adı: alınan derslerden, yoksa sınavlardan. */
export function courseName(code: string): string {
  const t = state.taken;
  const all = t ? [...t.main, ...t.double_major] : [];
  return all.find((x: any) => x.course_code === code)?.ad || state.exams.find(e => e.course_code === code)?.ad || code;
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
