// "Diğer" altındaki okuma sayfaları: hangi uç okunur ve yanıt hangi bölümlere dönüşür.
// Alanlar ~/cankaya-ss/ICERIK.md envanterinden ve uçların gerçek yanıtlarından.
import { fmt, fmt0, dLong } from './format';

export type Row = { t: string; s?: string; v?: string };
export type Section = { h?: string; rows: Row[]; empty?: string };
export type Page = { endpoint: string; build: (j: any) => Section[]; note?: string };

const tl = (n: number | null | undefined) => (n == null ? '—' : `₺${fmt0(n)}`);
const d = (s: string | null | undefined) => (s ? `${dLong(s.slice(0, 10))} ${s.slice(0, 4)}` : '—');
const TERM: Record<number, string> = { 1: 'Güz', 2: 'Bahar', 3: 'Yaz' };
const val = (v: any) => (v == null || v === '' ? '—' : String(v));
const kv = (o: any, labels: [string, string][]) => labels.map(([k, l]) => ({ t: l, v: val(o?.[k]) }));

export const PAGES: Record<string, Page> = {
  'Sağlık merkezi randevuları': {
    endpoint: 'health/appointments',
    build: j => {
      const free = j.slots.filter((s: any) => s.available).map((s: any) => s.time);
      return [
        { h: `Bugün · ${d(j.today)}`, rows: j.state === 'open' && free.length ? [{ t: `${free.length} uygun saat`, s: free.join('  ') }] : [], empty: j.closed_note || j.reason || 'Bugün için uygun saat kalmadı.' },
        { h: 'Bu dönemki randevularım', rows: j.appointments.map((a: any) => ({ t: [a.date && d(a.date), a.time].filter(Boolean).join(' · ') || 'Randevu', s: a.status || '' })), empty: 'Bu dönem randevun yok.' },
      ];
    },
    note: 'Sıra alma: eklenecek. Şimdilik web portalından alınır.',
  },
  'Çift anadal / yandal başvurusu': {
    endpoint: 'applications/double-major',
    build: j => [
      { h: 'Başvuru dönemi', rows: [
        { t: `${j.period.year} ${j.period.semester_label}`, s: `${d(j.period.start)} ${j.period.start.slice(11, 16)} – ${d(j.period.end)} ${j.period.end.slice(11, 16)}`, v: j.state === 'open' ? 'Açık' : 'Kapalı' },
        ...(j.reason ? [{ t: j.reason }] : [])] },
      { h: 'Durumun', rows: [{ t: 'Bölüm', v: j.student.department }, { t: 'Dönem sayısı', v: String(j.student.semesters) }, { t: 'GNO', v: fmt(j.student.cgpa) }] },
      { h: 'Koşullar', rows: [
        ...(j.rules?.double_min_gpa != null ? [{ t: 'Çift anadal için en az GNO', v: fmt(j.rules.double_min_gpa) }] : []),
        ...(j.rules?.min_gpa != null ? [{ t: 'Yandal için en az GNO', v: fmt(j.rules.min_gpa) }] : []),
        ...(j.rules?.min_semester != null ? [{ t: 'Çift anadal: başvurulabilen dönemler', v: `${j.rules.min_semester}–${j.rules.double_max_semester ?? j.rules.max_semester}. dönem` }, { t: 'Yandal: başvurulabilen dönemler', v: `${j.rules.min_semester}–${j.rules.max_semester}. dönem` }] : [])], empty: 'Koşul bilgisi yok.' },
      { h: 'Başvurum', rows: j.application ? Object.entries(j.application).filter(([, v]) => v != null && typeof v !== 'object').map(([k, v]) => ({ t: k.replace(/_/g, ' '), v: String(v) })) : [], empty: 'Henüz başvurun yok.' },
      { h: `Çift anadal yapılabilen bölümler (${j.options.double.length})`, rows: j.options.double.map((o: any) => ({ t: o.name })) },
      { h: `Yandal yapılabilen bölümler (${j.options.minor.length})`, rows: j.options.minor.map((o: any) => ({ t: o.name })) },
    ],
    note: 'Başvuru formu (tercihler, ÖSYS belgesi yükleme): eklenecek. Şimdilik web portalından yapılır.',
  },
  'Ofis kayıtları': {
    endpoint: 'office-records',
    build: j => j.programs.map((p: any) => ({
      h: p.program === 'major' ? 'Ana dal' : `Çift ana dal${p.department ? ' · ' + p.department : ''}`,
      rows: p.records.map((r: any) => ({ t: r.action, s: [`${r.year} ${r.term}`, r.decision_date && `karar ${d(r.decision_date)}`, r.description].filter(Boolean).join(' · ') })),
      empty: 'Kayıt yok.',
    })),
  },
  'Yeterlilik sonuçları': {
    endpoint: 'prep-qualification',
    build: j => [{ h: 'Hazırlık sınıfı yeterlilik sınavları', rows: j.items.map((i: any) => ({ t: i.exam_name, s: d(i.date), v: `${i.grade} · ${i.result === 'successful' ? 'Başarılı' : i.result === 'unsuccessful' ? 'Başarısız' : i.result}` })), empty: 'Sonuç yok.' }],
  },
  'Danışmanım': {
    endpoint: 'advisor',
    build: j => [{ rows: j.advisor ? Object.entries(j.advisor).filter(([, v]) => v).map(([k, v]) => ({ t: k.replace(/_/g, ' '), v: String(v) })) : [], empty: 'Danışman bilgin bulunamadı. Bölümünle iletişime geç.' }],
  },
  'Ücret bilgileri': {
    endpoint: 'fees',
    build: j => [
      { h: `${j.period.year}-${j.period.year + 1} ${TERM[j.period.term] || ''} dönemi ücreti`, rows: j.fee.hidden ? [] : [
        { t: 'Yıllık ücret', v: tl(j.fee.annual_fee) }, { t: 'Toplam indirim', v: `%${fmt0(j.fee.discount_percent)}` },
        { t: 'İndirimli dönem ücreti', v: tl(j.fee.semester_fee_discounted) },
        { t: 'Artık yıl ve baraj (kredi başına)', v: tl(j.fee.credit_fee) }, { t: 'Gecikme ücreti', v: tl(j.fee.delay_fee) }], empty: 'Ücret bilgisi gösterilmiyor.' },
      { h: 'Ödenen ücretler', rows: j.payments.map((p: any) => ({ t: tl(p.amount), s: `${p.year}/${p.year + 1} ${TERM[p.term] || ''} · ${d(p.date)}` })), empty: 'Ödeme yok.' },
    ],
  },
  'Kişisel bilgiler': {
    endpoint: 'personal-info',
    build: j => [
      { h: 'Nüfus', rows: kv(j.population, [['tc_no', 'TC kimlik no'], ['nationality', 'Uyruk'], ['gender', 'Cinsiyet'], ['father_name', 'Baba adı'], ['mother_name', 'Anne adı'], ['birth_place', 'Doğum yeri'], ['birth_date', 'Doğum tarihi'], ['province_district', 'İl / ilçe'], ['marital_status', 'Medeni durum']]) },
      { h: 'İletişim', rows: j.contacts.map((c: any) => ({ t: c.type + (c.active ? ' · aktif' : ''), s: [c.address, [c.city, c.district].filter(Boolean).join(' / '), c.email1, c.email2].filter(Boolean).join(' · '), v: c.mobile_phone || c.home_phone || '' })) },
      { h: 'ÖSYM', rows: kv(j.osym, [['score', 'ÖSYM puanı'], ['ranking', 'Türkiye sıralaması'], ['preference', 'Tercih sırası'], ['language_exam', 'Dil sınavı'], ['language_score', 'Dil puanı']]) },
      ...Object.entries(j.education || {}).filter(([, v]) => v).map(([k, v]: any) => ({ h: k === 'high_school' ? 'Lise' : k === 'undergraduate' ? 'Lisans' : 'Lisansüstü', rows: Object.entries(v).filter(([, x]) => x != null && x !== '').map(([a, b]) => ({ t: a.replace(/_/g, ' '), v: String(b) })) })),
    ],
    note: 'Adres ekleme ve fotoğraf yükleme: eklenecek.',
  },
  'Sağlık raporları': {
    endpoint: 'health/reports',
    build: j => [{ h: 'Bu dönem', rows: j.reports.map((r: any) => ({ t: Object.values(r).filter(Boolean).slice(0, 1).join(''), s: Object.values(r).filter(Boolean).slice(1).join(' · ') })), empty: 'Bu dönem için sağlık raporun yok.' }],
  },
  'Onaylar': {
    endpoint: 'kvkk/status',
    build: j => [{ rows: ([['kvkk_genel', 'Genel Aydınlatma Metni'], ['yoksis', 'E-Posta Adreslerinin YÖKSİS’e Aktarımı'], ['onay_1', 'Uzaktan Öğretim ve Çevrimiçi Sınavlar Aydınlatma Metni'], ['onay_2', 'Kişisel Verilerin İşlenmesi Onay Formu']] as [string, string][])
      .map(([k, l]) => ({ t: l, s: j[k]?.approved_at ? `Onay: ${d(j[k].approved_at)} ${j[k].approved_at.slice(11, 16)}` : '', v: j[k]?.approved ? 'Onaylandı' : 'Onaylanmadı' })) }],
  },
  'Yardım masası': {
    endpoint: 'helpdesk/tickets',
    build: j => [{ h: 'Bildirimlerim', rows: j.tickets.map((t: any) => ({ t: t.title || t.subject || 'Bildirim', s: [t.category, t.status, t.date && d(t.date)].filter(Boolean).join(' · ') })), empty: 'Henüz bir bildirimin yok.' }],
    note: 'Yeni bildirim ve geri bildirim gönderme: eklenecek.',
  },
  'Araç işlemleri': {
    endpoint: 'vehicle',
    build: j => [
      { h: 'Araç plakalarım', rows: j.plates.map((p: any) => ({ t: p.plate || String(p), s: p.status || '' })), empty: 'Kayıtlı araç plakan yok.' },
      { h: 'Taşıt pulu taleplerim', rows: j.stickers.map((s: any) => ({ t: s.plate || 'Talep', s: s.status || '' })), empty: 'Taşıt pulu talebin yok.' },
      { h: 'Cezalar', rows: j.penalties.map((p: any) => ({ t: p.description || 'Ceza', s: p.date ? d(p.date) : '' })), empty: 'Aracına yazılmış ceza yok.' },
    ],
    note: 'Plaka ekleme ve taşıt pulu talebi: eklenecek.',
  },
  'Etkinlik sistemi': {
    endpoint: 'events',
    build: j => [{ h: 'Başvurularım', rows: [['requests', 'Etkinlik istekleri'], ['evaluations', 'Etkinlik değerlendirmeleri'], ['cancels', 'Etkinlik iptalleri'], ['stands', 'Stant istekleri'], ['tours', 'Teknik geziler']].map(([k, l]) => ({ t: l, v: String(j[k]?.length ?? 0) })) }],
    note: 'Yeni etkinlik başvurusu: eklenecek.',
  },
  'İlişik kesme': {
    endpoint: 'discharge',
    build: j => [{ rows: j.application ? Object.entries(j.application).filter(([, v]) => v).map(([k, v]) => ({ t: k.replace(/_/g, ' '), v: String(v) })) : [], empty: 'Başlatılmış bir ilişik kesme işlemin yok.' }],
    note: 'İlişik kesmeyi başlatmak geri dönüşü zor bir işlem; uygulamadan başlatma eklenmedi, web portalından yapılır.',
  },
};
