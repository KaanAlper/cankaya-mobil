// "Diğer" altındaki okuma sayfaları: hangi uç okunur ve yanıt hangi bölümlere dönüşür.
// Alanlar ~/cankaya-ss/ICERIK.md envanterinden ve uçların gerçek yanıtlarından.
// Sayfalar Diğer menüsündeki anahtarla bulunur (more.*). Sunucudan gelen metinler (işlem adı, bölüm adı…) çevrilmez.
import { fmt, fmt0, dLong } from './format';
import { t } from './i18n';

export type Row = { t: string; s?: string; v?: string };
export type Section = { h?: string; rows: Row[]; empty?: string };
export type Page = { endpoint: string; build: (j: any) => Section[]; note?: string };

const tl = (n: number | null | undefined) => (n == null ? '—' : `₺${fmt0(n)}`);
const d = (s: string | null | undefined) => (s ? `${dLong(s.slice(0, 10))} ${s.slice(0, 4)}` : '—');
const TERM: Record<number, string> = { 1: 'term.fall', 2: 'term.spring', 3: 'term.summer' };
const term = (n: number) => (TERM[n] ? t(TERM[n]) : '');
const val = (v: any) => (v == null || v === '' ? '—' : String(v));
const kv = (o: any, labels: [string, string][]) => labels.map(([k, l]) => ({ t: t(l), v: val(o?.[k]) }));
const raw = (o: any) => Object.entries(o || {}).filter(([, v]) => v != null && v !== '' && typeof v !== 'object').map(([k, v]) => ({ t: k.replace(/_/g, ' '), v: String(v) }));

export const PAGES: Record<string, Page> = {
  'more.healthAppointments': {
    endpoint: 'health/appointments',
    build: j => {
      const free = j.slots.filter((s: any) => s.available).map((s: any) => s.time);
      return [
        { h: `${t('date.today')} · ${d(j.today)}`, rows: j.state === 'open' && free.length ? [{ t: t('info.health.freeSlots', { count: free.length }), s: free.join('  ') }] : [], empty: j.closed_note || j.reason || t('info.health.noSlots') },
        { h: t('info.health.mine'), rows: j.appointments.map((a: any) => ({ t: [a.date && d(a.date), a.time].filter(Boolean).join(' · ') || t('info.health.appointment'), s: a.status || '' })), empty: t('info.health.none') },
      ];
    },
    note: 'info.health.note',
  },
  'more.doubleMajor': {
    endpoint: 'applications/double-major',
    build: j => [
      { h: t('info.dm.period'), rows: [
        { t: `${j.period.year} ${j.period.semester === 1 ? t('term.fall') : j.period.semester === 2 ? t('term.spring') : j.period.semester_label}`, s: `${d(j.period.start)} ${j.period.start.slice(11, 16)} – ${d(j.period.end)} ${j.period.end.slice(11, 16)}`, v: j.state === 'open' ? t('info.dm.open') : t('info.dm.closed') },
        ...(j.reason ? [{ t: j.reason }] : [])] },
      { h: t('info.dm.status'), rows: [{ t: t('info.dm.department'), v: j.student.department }, { t: t('info.dm.semesters'), v: String(j.student.semesters) }, { t: t('notes.cgpaShort'), v: fmt(j.student.cgpa) }] },
      { h: t('info.dm.rules'), rows: [
        ...(j.rules?.double_min_gpa != null ? [{ t: t('info.dm.dmMinGpa'), v: fmt(j.rules.double_min_gpa) }] : []),
        ...(j.rules?.min_gpa != null ? [{ t: t('info.dm.minorMinGpa'), v: fmt(j.rules.min_gpa) }] : []),
        ...(j.rules?.min_semester != null ? [
          { t: t('info.dm.dmSemesters'), v: t('info.dm.semesterRange', { from: j.rules.min_semester, to: j.rules.double_max_semester ?? j.rules.max_semester }) },
          { t: t('info.dm.minorSemesters'), v: t('info.dm.semesterRange', { from: j.rules.min_semester, to: j.rules.max_semester }) }] : [])], empty: t('info.dm.noRules') },
      { h: t('info.dm.mine'), rows: j.application ? raw(j.application) : [], empty: t('info.dm.none') },
      { h: t('info.dm.dmDepartments', { count: j.options.double.length }), rows: j.options.double.map((o: any) => ({ t: o.name })) },
      { h: t('info.dm.minorDepartments', { count: j.options.minor.length }), rows: j.options.minor.map((o: any) => ({ t: o.name })) },
    ],
    note: 'info.dm.note',
  },
  'more.officeRecords': {
    endpoint: 'office-records',
    build: j => j.programs.map((p: any) => ({
      h: p.program === 'major' ? t('info.office.major') : `${t('notes.doubleMajor')}${p.department ? ' · ' + p.department : ''}`,
      rows: p.records.map((r: any) => ({ t: r.action, s: [`${r.year} ${r.term}`, r.decision_date && t('info.office.decision', { date: d(r.decision_date) }), r.description].filter(Boolean).join(' · ') })),
      empty: t('common.noRecords'),
    })),
  },
  'more.prepResults': {
    endpoint: 'prep-qualification',
    build: j => [{ h: t('info.prep.title'), rows: j.items.map((i: any) => ({ t: i.exam_name, s: d(i.date), v: `${i.grade} · ${i.result === 'successful' ? t('info.prep.passed') : i.result === 'unsuccessful' ? t('info.prep.failed') : i.result}` })), empty: t('info.prep.none') }],
  },
  'more.advisor': {
    endpoint: 'advisor',
    build: j => [{ rows: j.advisor ? raw(j.advisor) : [], empty: t('info.advisor.none') }],
  },
  'more.fees': {
    endpoint: 'fees',
    build: j => [
      { h: t('info.fees.termFee', { years: `${j.period.year}-${j.period.year + 1}`, term: term(j.period.term) }), rows: j.fee.hidden ? [] : [
        { t: t('info.fees.annual'), v: tl(j.fee.annual_fee) }, { t: t('info.fees.discount'), v: `%${fmt0(j.fee.discount_percent)}` },
        { t: t('info.fees.discounted'), v: tl(j.fee.semester_fee_discounted) },
        { t: t('info.fees.creditFee'), v: tl(j.fee.credit_fee) }, { t: t('info.fees.delayFee'), v: tl(j.fee.delay_fee) }], empty: t('info.fees.hidden') },
      { h: t('info.fees.paid'), rows: j.payments.map((p: any) => ({ t: tl(p.amount), s: `${p.year}/${p.year + 1} ${term(p.term)} · ${d(p.date)}` })), empty: t('info.fees.noPayments') },
    ],
  },
  'more.personalInfo': {
    endpoint: 'personal-info',
    build: j => [
      { h: t('info.personal.population'), rows: kv(j.population, [['tc_no', 'info.personal.tcNo'], ['nationality', 'info.personal.nationality'], ['gender', 'info.personal.gender'], ['father_name', 'info.personal.father'], ['mother_name', 'info.personal.mother'], ['birth_place', 'info.personal.birthPlace'], ['birth_date', 'info.personal.birthDate'], ['province_district', 'info.personal.province'], ['marital_status', 'info.personal.marital']]) },
      { h: t('info.personal.contacts'), rows: j.contacts.map((c: any) => ({ t: c.type + (c.active ? ' · ' + t('info.personal.active') : ''), s: [c.address, [c.city, c.district].filter(Boolean).join(' / '), c.email1, c.email2].filter(Boolean).join(' · '), v: c.mobile_phone || c.home_phone || '' })) },
      { h: t('info.personal.osym'), rows: kv(j.osym, [['score', 'info.personal.osymScore'], ['ranking', 'info.personal.osymRank'], ['preference', 'info.personal.preference'], ['language_exam', 'info.personal.langExam'], ['language_score', 'info.personal.langScore']]) },
      ...Object.entries(j.education || {}).filter(([, v]) => v).map(([k, v]: any) => ({ h: t(k === 'high_school' ? 'info.personal.highSchool' : k === 'undergraduate' ? 'notes.undergrad' : 'info.personal.graduate'), rows: raw(v) })),
    ],
    note: 'info.personal.note',
  },
  'more.healthReports': {
    endpoint: 'health/reports',
    build: j => [{ h: t('notes.thisTerm'), rows: j.reports.map((r: any) => { const v = Object.values(r).filter(Boolean).map(String); return { t: v[0] || '', s: v.slice(1).join(' · ') }; }), empty: t('info.reports.none') }],
  },
  'more.approvals': {
    endpoint: 'kvkk/status',
    build: j => [{ rows: ([['kvkk_genel', 'info.approvals.general'], ['yoksis', 'info.approvals.yoksis'], ['onay_1', 'info.approvals.remote'], ['onay_2', 'info.approvals.consent']] as [string, string][])
      .map(([k, l]) => ({ t: t(l), s: j[k]?.approved_at ? t('info.approvals.on', { date: `${d(j[k].approved_at)} ${j[k].approved_at.slice(11, 16)}` }) : '', v: j[k]?.approved ? t('info.approvals.approved') : t('info.approvals.notApproved') })) }],
  },
  'more.helpdesk': {
    endpoint: 'helpdesk/tickets',
    build: j => [{ h: t('info.helpdesk.mine'), rows: j.tickets.map((x: any) => ({ t: x.title || x.subject || t('info.helpdesk.ticket'), s: [x.category, x.status, x.date && d(x.date)].filter(Boolean).join(' · ') })), empty: t('info.helpdesk.none') }],
    note: 'info.helpdesk.note',
  },
  'more.vehicle': {
    endpoint: 'vehicle',
    build: j => [
      { h: t('info.vehicle.plates'), rows: j.plates.map((p: any) => ({ t: p.plate || String(p), s: p.status || '' })), empty: t('info.vehicle.noPlates') },
      { h: t('info.vehicle.stickers'), rows: j.stickers.map((s: any) => ({ t: s.plate || t('info.vehicle.request'), s: s.status || '' })), empty: t('info.vehicle.noStickers') },
      { h: t('info.vehicle.penalties'), rows: j.penalties.map((p: any) => ({ t: p.description || t('info.vehicle.penalty'), s: p.date ? d(p.date) : '' })), empty: t('info.vehicle.noPenalties') },
    ],
    note: 'info.vehicle.note',
  },
  'more.events': {
    endpoint: 'events',
    build: j => [{ h: t('info.events.mine'), rows: [['requests', 'info.events.requests'], ['evaluations', 'info.events.evaluations'], ['cancels', 'info.events.cancels'], ['stands', 'info.events.stands'], ['tours', 'info.events.tours']].map(([k, l]) => ({ t: t(l), v: String(j[k]?.length ?? 0) })) }],
    note: 'info.events.note',
  },
  'more.discharge': {
    endpoint: 'discharge',
    build: j => [{ rows: j.application ? raw(j.application) : [], empty: t('info.discharge.none') }],
    note: 'info.discharge.note',
  },
};
