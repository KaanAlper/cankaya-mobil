// "Diğer" altındaki okuma sayfaları: hangi uç okunur ve yanıt hangi bölümlere dönüşür.
// Alanlar ~/cankaya-ss/ICERIK.md envanterinden ve uçların gerçek yanıtlarından.
// Sayfalar Diğer menüsündeki anahtarla bulunur (more.*). Sunucudan gelen metinler (işlem adı, bölüm adı…) çevrilmez.
import { fmt, fmt0, dLong } from './format';
import { t } from './i18n';

export type Row = { t: string; s?: string; v?: string };
export type Section = { h?: string; rows: Row[]; empty?: string; note?: string };
export type Page = { endpoint: string; build: (j: any) => Section[]; note?: string };

const tl = (n: number | null | undefined) => (n == null ? '—' : `₺${fmt0(n)}`);
const d = (s: string | null | undefined) => (s ? `${dLong(s.slice(0, 10))} ${s.slice(0, 4)}` : '—');
const TERM: Record<number, string> = { 1: 'term.fall', 2: 'term.spring', 3: 'term.summer' };
const term = (n: number) => (TERM[n] ? t(TERM[n]) : '');
const dash = (v: any) => (v == null ? '—' : String(v).trim() || '—');
const d10 = (s: any) => { const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(s) : null; return m ? `${m[3]}.${m[2]}.${m[1]}` : '—'; };
const val = (v: any) => (v == null || v === '' ? '—' : String(v));
// Portaldaki kişisel bilgiler biçimi (it): tarih alanları gg.aa.yyyy, puan/derece iki ondalık, diğerleri metin.
const DATE_KEYS = new Set(['birth_date', 'arrival_date', 'graduation_date', 'language_exam_date']);
const NUM_KEYS = new Set(['score', 'ales_quantitative', 'ales_verbal', 'ales_equal_weight', 'degree']);
function pval(o: any, k: string) {
  const v = o?.[k];
  if (DATE_KEYS.has(k)) { const m = typeof v === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(v) : null; return m ? `${m[3]}.${m[2]}.${m[1]}` : '—'; }
  if (NUM_KEYS.has(k)) return typeof v === 'number' && Number.isFinite(v) ? fmt(v) : '—';
  return typeof v === 'string' && v.trim() !== '' ? v : Number.isFinite(v) ? String(v) : '—';
}
const kv = (o: any, labels: [string, string][]) => labels.map(([k, l]) => ({ t: t(l), v: pval(o, k) }));
// Etiket listeleri portaldaki ot (nüfus), rt (ÖSYM), ut (lise), ct (lisans), dt (yüksek lisans) ile aynı sırada.
const POP: [string, string][] = [['tc_no', 'pi.tc_no'], ['yoksis_tc_no', 'pi.yoksis_tc_no'], ['nationality', 'pi.nationality'], ['gender', 'pi.gender'], ['father_name', 'pi.father_name'], ['mother_name', 'pi.mother_name'], ['birth_place', 'pi.birth_place'], ['birth_date', 'pi.birth_date'], ['id_card_serial', 'pi.id_card_serial'], ['id_card_no', 'pi.id_card_no'], ['province_district', 'pi.province_district'], ['neighborhood', 'pi.neighborhood'], ['volume_no', 'pi.volume_no'], ['family_no', 'pi.family_no'], ['sequence_no', 'pi.sequence_no'], ['marital_status', 'pi.marital_status'], ['passport_no', 'pi.passport_no'], ['arrival_date', 'pi.arrival_date']];
const OSYM: [string, string][] = [['candidate_no', 'pi.candidate_no'], ['score', 'pi.score'], ['ranking', 'pi.ranking'], ['preference', 'pi.preference'], ['ales_quantitative', 'pi.ales_quantitative'], ['ales_verbal', 'pi.ales_verbal'], ['ales_equal_weight', 'pi.ales_equal_weight'], ['language_exam', 'pi.language_exam'], ['language_score', 'pi.language_score'], ['language_exam_date', 'pi.language_exam_date']];
const HIGH: [string, string][] = [['name', 'pi.hs.name'], ['type', 'pi.hs.type'], ['branch', 'pi.hs.branch'], ['status', 'pi.hs.status'], ['degree', 'pi.hs.degree'], ['graduation_date', 'pi.graduation_date'], ['language', 'pi.hs.language'], ['diploma_no', 'pi.hs.diploma_no']];
const UNDER: [string, string][] = [['university', 'pi.university'], ['faculty', 'pi.faculty'], ['department', 'pi.department'], ['graduation_date', 'pi.graduation_date'], ['degree', 'pi.grad_degree'], ['country', 'pi.country']];
const GRAD: [string, string][] = [['university', 'pi.university'], ['institute', 'pi.institute'], ['program', 'pi.program'], ['graduation_date', 'pi.graduation_date'], ['degree', 'pi.grad_degree'], ['country', 'pi.country']];

export const PAGES: Record<string, Page> = {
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
    // Portaldaki AdvisorView (E): ad başlıkta; fakülte, bölüm, oda no, dahili telefon, e-posta.
    build: j => j.advisor ? [{ h: dash(j.advisor.name), rows: ([['faculty', 'adv.faculty'], ['department', 'adv.department'], ['room', 'adv.room'], ['phone', 'adv.phone'], ['email', 'adv.email']] as [string, string][]).map(([k, l]) => ({ t: t(l), v: dash(j.advisor[k]) })) }] : [{ rows: [], empty: t('info.advisor.none') }],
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
      { h: t('info.personal.population'), rows: kv(j.population, POP), note: t('pi.maskNote') },
      { h: t('info.personal.contacts'), rows: j.contacts.map((c: any) => ({ t: c.type + (c.active ? ' · ' + t('info.personal.active') : ''), s: [c.address, [c.city, c.district].filter(Boolean).join(' / '), c.email1, c.email2].filter(Boolean).join(' · '), v: c.mobile_phone || c.home_phone || '' })) },
      { h: t('info.personal.osym'), rows: kv(j.osym, OSYM) },
      ...(j.education?.high_school ? [{ h: t('pi.highSchoolInfo'), rows: kv(j.education.high_school, HIGH) }] : []),
      ...(j.education?.undergraduate ? [{ h: t('pi.undergradInfo'), rows: kv(j.education.undergraduate, UNDER) }] : []),
      ...(j.education?.graduate ? [{ h: t('pi.gradInfo'), rows: kv(j.education.graduate, GRAD) }] : []),
    ],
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
  'more.discharge': {
    endpoint: 'discharge',
    // Portaldaki DischargeView: başvuru tarihi, birim onayları (Re/Ve), diploma gönderimi (qe). Başlatma/güncelleme uygulamada yok.
    build: j => {
      const a = j.application; if (!a) return [{ rows: [], empty: t('info.discharge.none') }];
      const UNITS = ['ens', 'abd', 'butce', 'kutuphane', 'tanitim', 'mezun', 'oim'];
      const st = (s: string, d: string) => { const m = ['pending', 'rejected', 'approved'].includes(s) ? t(`dis.status.${s}`) : '—'; return s !== 'pending' && d ? `${m} (${d10(d)})` : m; };
      const addr = `${dash(a.address)} ${dash(a.district)} - ${dash(a.province)} ${t('dis.postal')}: ${dash(a.postal_code)}`;
      const dip = a.send_to_address === 1 ? (a.diploma_post === 1 ? [t('dis.dip.sent'), t('dis.dip.sentTo', { a: addr }), t('dis.dip.sentOn', { d: d10(a.diploma_post_date) })] : a.diploma_post === 2 ? [t('dis.dip.handed')] : [t('dis.dip.willSend'), t('dis.dip.willSendTo', { a: addr })])
        : a.send_to_address === 0 ? [t('dis.dip.notSend'), t('dis.dip.address', { a: addr })] : [t('dis.contact', { a: addr })];
      return [
        { h: t('dis.applied'), rows: [{ t: t('dis.appliedAt'), v: d10(a.applied_at) }] },
        { h: t('dis.approvals'), rows: (a.approvals || []).map((x: any) => ({ t: UNITS.includes(x.unit) ? t(`dis.unit.${x.unit}`) : '—', s: x.reason || '', v: st(x.status, x.date) })), empty: t('common.noRecords') },
        { h: t('dis.diploma'), rows: dip.map(x => ({ t: x })) },
      ];
    },
    note: 'info.discharge.note',
  },
};
