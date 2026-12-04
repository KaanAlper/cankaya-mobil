// Etkinlik Sistemi: portaldaki EventsView-*.js mantığının birebir karşılığı (Zn gövde, na doğrulama, Dt/Ut alanlar).
import { t } from './i18n';

export const KINDS = ['request', 'evaluation', 'cancel', 'stand', 'tour'] as const;
export type Kind = typeof KINDS[number];
export const LIST: Record<Kind, string> = { request: 'requests', evaluation: 'evaluations', cancel: 'cancels', stand: 'stands', tour: 'tours' };
export const EP: Record<Kind, { create: string; delete: string; cancel?: string }> = {
  request: { create: 'events/requests', delete: 'events/requests/delete' },
  evaluation: { create: 'events/evaluations', delete: 'events/evaluations/delete' },
  cancel: { create: 'events/cancels', delete: 'events/cancels/delete' },
  stand: { create: 'events/stands', delete: 'events/stands/delete', cancel: 'events/stands/cancel' },
  tour: { create: 'events/tours', delete: 'events/tours/delete', cancel: 'events/tours/cancel' },
};
export const DOCS = [
  { title: 'Öğrenci Topluluğu Tüzük Değişikliği Formu', href: 'https://vueapp.cankaya.edu.tr/files/etkinlik/Ogrenci_Toplulugu_Tuzuk_Degisikligi_Formu.pdf' },
  { title: 'Topluluk Kurma Bilgilendirme Formu', href: 'https://vueapp.cankaya.edu.tr/files/etkinlik/Topluluk_Kurma_Bilgilendirme_Formu.pdf' },
];
export const STAND_REASONS = ['Tanıtım', 'Üye Kaydı', 'Diğer']; // sunucuya bu değerler gider
export const SEMESTERS = [1, 2, 3]; // Güz, Bahar, Yaz Okulu

export function initial(k: Kind): any {
  switch (k) {
    case 'request': return { clubs: [], is_online: false, place_id: null, quality_id: null, other_quality: '', type_id: null, other_type: '', lecture_semester: null, lecture_name: '', lecture_time: '', start: '', end: '', name: '', subject: '', speakers: '', participants_university: '', participants_other: '', note: '', equipments: [], other_equipment: '', plate_count: '', plate_persons: '', banner_count: '', cancel_info_approval: false, end_info_approval: false };
    case 'evaluation': return { clubs: [], name: '', subject: '', event_date: '', is_online: false, speakers: '', aim: '', info: '', quality_id: null, other_quality: '', participant_count: '', type_id: null, other_type: '', realized_info_approval: false };
    case 'cancel': return { event_name: '', event_date: '', organizer: '', notice: '' };
    case 'stand': return { club: '', start: '', end: '', place: '', reason: '', other_reason: '', explanation: '', equipments: [], other_equipment: '', officials: '', contact: '' };
    case 'tour': return { clubs: [], place: '', tour_date: '', transportation: '', requests: '', staff: '' };
  }
}

const B = (n: any) => (typeof n === 'string' ? n.trim() : '');
const ue = (n: any) => B(n) || null;
const Ae = (n: any) => { if (n === '' || n == null) return null; const x = Number(n); return Number.isInteger(x) ? x : NaN; };
const Le = (n: any) => [...new Set((Array.isArray(n) ? n : []).map(B).filter(Boolean))];
const xe = (n: any) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(B(n)) ? B(n) : B(n).slice(0, 16));

export function body(k: Kind, f: any, o: any = {}) {
  const OQ = o.other_quality_id ?? 6, LT = o.lecture_type_id ?? 11, OT = o.other_type_id ?? 12;
  switch (k) {
    case 'request': { const lec = f.type_id === LT; return { clubs: Le(f.clubs), is_online: !!f.is_online, place_id: f.place_id, quality_id: f.quality_id, other_quality: f.quality_id === OQ ? ue(f.other_quality) : null, type_id: f.type_id, other_type: f.type_id === OT ? ue(f.other_type) : null, lecture_semester: lec ? Ae(f.lecture_semester) : null, lecture_name: lec ? ue(f.lecture_name) : null, lecture_time: lec ? ue(f.lecture_time) : null, start: xe(f.start), end: xe(f.end), name: B(f.name), subject: B(f.subject), speakers: ue(f.speakers), participants_university: Ae(f.participants_university), participants_other: Ae(f.participants_other), note: ue(f.note), equipments: Le(f.equipments), other_equipment: ue(f.other_equipment), plate_count: Ae(f.plate_count), plate_persons: ue(f.plate_persons), banner_count: Ae(f.banner_count), cancel_info_approval: f.cancel_info_approval === true, end_info_approval: f.end_info_approval === true }; }
    case 'evaluation': return { clubs: Le(f.clubs), name: B(f.name), subject: B(f.subject), event_date: xe(f.event_date), is_online: !!f.is_online, speakers: B(f.speakers), aim: B(f.aim), info: B(f.info), quality_id: f.quality_id, other_quality: f.quality_id === OQ ? ue(f.other_quality) : null, participant_count: Ae(f.participant_count), type_id: f.type_id, other_type: f.type_id === OT ? ue(f.other_type) : null, realized_info_approval: f.realized_info_approval === true };
    case 'cancel': return { event_name: B(f.event_name), event_date: xe(f.event_date), organizer: B(f.organizer), notice: B(f.notice) };
    case 'stand': return { club: B(f.club), start: xe(f.start), end: xe(f.end), place: B(f.place), reason: f.reason, other_reason: f.reason === 'Diğer' ? ue(f.other_reason) : null, explanation: B(f.explanation), equipments: Le(f.equipments), other_equipment: ue(f.other_equipment), officials: B(f.officials), contact: B(f.contact) };
    case 'tour': return { clubs: Le(f.clubs), place: B(f.place), tour_date: xe(f.tour_date), transportation: B(f.transportation), requests: B(f.requests), staff: B(f.staff) };
  }
}

const REQ: Record<Kind, string[]> = {
  request: ['clubs', 'place_id', 'quality_id', 'type_id', 'start', 'end', 'name', 'subject', 'participants_university', 'participants_other', 'cancel_info_approval', 'end_info_approval'],
  evaluation: ['clubs', 'name', 'subject', 'event_date', 'speakers', 'aim', 'info', 'quality_id', 'participant_count', 'type_id', 'realized_info_approval'],
  cancel: ['event_name', 'event_date', 'organizer', 'notice'],
  stand: ['club', 'start', 'end', 'place', 'reason', 'explanation', 'officials', 'contact'],
  tour: ['clubs', 'place', 'tour_date', 'transportation', 'requests', 'staff'],
};
const empty = (v: any) => (Array.isArray(v) ? v.length === 0 : v === false ? true : v == null || v === '');
/** Gövde üzerinde doğrulama (portalda na: Zn çıktısına uygulanır). */
export function errors(k: Kind, b: any, o: any = {}) {
  const e: Record<string, string> = {};
  for (const f of REQ[k]) if (empty(b[f])) e[f] = t('ev.required');
  for (const [f, v] of Object.entries(b)) if (Number.isNaN(v) || (typeof v === 'number' && v < 0)) e[f] = t('ev.number');
  if ((k === 'request' || k === 'stand') && b.start && b.end && b.end < b.start) e.end = t('ev.code.invalid_dates');
  if ((k === 'request' || k === 'evaluation') && b.quality_id === (o.other_quality_id ?? 6) && !b.other_quality) e.other_quality = t('ev.code.other_quality_required');
  if ((k === 'request' || k === 'evaluation') && b.type_id === (o.other_type_id ?? 12) && !b.other_type) e.other_type = t('ev.code.other_type_required');
  if (k === 'request' && b.type_id === (o.lecture_type_id ?? 11)) { if (!b.lecture_semester) e.lecture_semester = t('ev.required'); if (!b.lecture_name) e.lecture_name = t('ev.required'); }
  if (k === 'stand' && b.reason === 'Diğer' && !b.other_reason) e.other_reason = t('ev.code.other_reason_required');
  return e;
}

const CODES = ['invalid_club', 'invalid_place', 'invalid_quality', 'invalid_type', 'other_quality_required', 'other_type_required', 'lecture_required', 'other_reason_required', 'invalid_equipment', 'invalid_dates', 'too_long', 'daily_limit', 'decided', 'already_cancelled', 'not_found'];
export function evError(e: any): string {
  if (typeof e?.detail === 'string' && CODES.includes(e.detail)) return t(`ev.code.${e.detail}`);
  return e?.status === 403 ? t('common.forbidden') : e?.status === 422 ? t('ev.err.invalid') : e?.status === 503 ? t('health.err.unavailable') : t('dm.err.generic');
}

const dash = (n: any) => (n == null ? '—' : String(n).trim() || '—');
export function dt(s: any) { const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s) : null; return m ? (m[4] ? `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}` : `${m[3]}.${m[2]}.${m[1]}`) : '—'; }
const yn = (n: any) => (n == null ? '—' : n ? t('dm.yes') : t('dm.no'));
const withOther = (a: any, b: any) => { const x = dash(a), y = typeof b === 'string' ? b.trim() : ''; return y ? `${x} (${y})` : x; };
const num = (n: any, unit = '') => (n == null || n === '' ? '—' : unit ? `${n} ${unit}` : String(n));

/** Durum (Ue). */
export function status(k: Kind, r: any): { key: string; label: string } | null {
  if (k === 'request') { const s = ['approved', 'rejected'].includes(r.status) ? r.status : 'pending'; return { key: s, label: t(`ev.status.${s}`) }; }
  if (k === 'stand' || k === 'tour') { const s = r.cancelled ? 'cancelled' : 'active'; return { key: s, label: t(`ev.status.${s}`) }; }
  return null;
}
/** Listede başlık ve alt satır (Dt'nin ilk iki-üç sütunu). */
export function summary(k: Kind, r: any): { title: string; sub: string } {
  switch (k) {
    case 'request': return { title: dash(r.name), sub: [dt(r.start), dash(r.place), dash(r.clubs)].join(' · ') };
    case 'evaluation': return { title: dash(r.name), sub: [dt(r.event_date), dash(r.clubs), dash(r.type)].join(' · ') };
    case 'cancel': return { title: dash(r.event_name), sub: [dt(r.event_date), dash(r.organizer)].join(' · ') };
    case 'stand': return { title: dash(r.club), sub: [dt(r.start), dash(r.place)].join(' · ') };
    case 'tour': return { title: dash(r.clubs), sub: [dt(r.tour_date), dash(r.place), dash(r.transportation)].join(' · ') };
  }
}
/** Ayrıntı satırları (Ut). Etiketler i18n anahtarı. */
export function detail(k: Kind, r: any): [string, string][] {
  switch (k) {
    case 'request': {
      const e: [string, string][] = [['ev.f.requestClubs', dash(r.clubs)], ['ev.f.isOnline', yn(r.is_online)], ['ev.f.place', dash(r.place)], ['ev.f.quality', withOther(r.quality, r.other_quality)], ['ev.f.type', withOther(r.type, r.other_type)]];
      if (r.lecture_name || r.lecture_semester) e.push(['ev.f.lecture', [r.lecture_semester, r.lecture_name, r.lecture_time].filter(Boolean).join(' · ')]);
      e.push(['ev.f.start', dt(r.start)], ['ev.f.end', dt(r.end)], ['ev.f.name', dash(r.name)], ['ev.f.subject', dash(r.subject)], ['ev.f.speakers', dash(r.speakers)],
        ['ev.f.participants', t('ev.participantsText', { a: num(r.participants_university), b: num(r.participants_other) })], ['ev.f.isOutside', yn(r.is_outside)], ['ev.f.note', dash(r.note)],
        ['ev.f.equipments', withOther(r.equipments, r.other_equipment)], ['ev.f.plateCount', num(r.plate_count)], ['ev.f.platePersons', dash(r.plate_persons)]);
      if (r.is_vehicle) { const v = [r.vehicle_address, r.vehicle_hour && t('ev.departure', { h: r.vehicle_hour }), r.vehicle_capacity && t('ev.capacity', { n: r.vehicle_capacity })].filter(Boolean).join(' · '); e.push(['ev.f.vehicle', t('ev.requested') + (v ? ` — ${v}` : '')]); }
      e.push(['ev.f.banner', num(r.banner_count, t('ev.pcs'))], ['ev.f.status', (status(k, r)?.label || '') + (r.decided_at ? ` (${dt(r.decided_at)})` : '')]);
      return e;
    }
    case 'evaluation': return [['ev.f.evalClubs', dash(r.clubs)], ['ev.f.name', dash(r.name)], ['ev.f.subject', dash(r.subject)], ['ev.f.eventDate', dt(r.event_date)], ['ev.f.isOnline', yn(r.is_online)], ['ev.f.speakers', dash(r.speakers)], ['ev.f.aim', dash(r.aim)], ['ev.f.info', dash(r.info)], ['ev.f.quality', withOther(r.quality, r.other_quality)], ['ev.f.participantCount', num(r.participant_count)], ['ev.f.type', withOther(r.type, r.other_type)]];
    case 'cancel': return [['ev.f.name', dash(r.event_name)], ['ev.f.eventDate', dt(r.event_date)], ['ev.f.notice', dash(r.notice)], ['ev.f.organizer', dash(r.organizer)]];
    case 'stand': { const e: [string, string][] = [['ev.f.club', dash(r.club)], ['ev.f.start', dt(r.start)], ['ev.f.end', dt(r.end)], ['ev.f.standPlace', dash(r.place)], ['ev.f.reason', dash(r.reason)], ['ev.f.explanation', dash(r.explanation)], ['ev.f.standEquipments', dash(r.equipments)], ['ev.f.officials', dash(r.officials)], ['ev.f.contact', dash(r.contact)]]; if (r.cancelled) e.push(['ev.f.cancelState', t('ev.status.cancelled')]); return e; }
    case 'tour': { const e: [string, string][] = [['ev.f.club', dash(r.clubs)], ['ev.f.tourDate', dt(r.tour_date)], ['ev.f.tourPlace', dash(r.place)], ['ev.f.transportation', dash(r.transportation)], ['ev.f.requests', dash(r.requests)], ['ev.f.staff', dash(r.staff)]]; if (r.cancelled) e.push(['ev.f.cancelState', t('ev.status.cancelled')]); return e; }
  }
}
