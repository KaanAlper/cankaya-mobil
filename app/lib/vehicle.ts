// Araç işlemleri: portaldaki ImageField-*.js modülünün (VehicleView mantığı) birebir karşılığı.
// Uçlar: GET vehicle, POST vehicle/plates, POST vehicle/plates/delete { id }, POST vehicle/stickers.
import { t } from './i18n';

export const CLOSENESS = ['Kendisi', 'Anne', 'Baba', 'Kardeş', 'Eş']; // sunucuya bu Türkçe değerler gider
export const DOCS = [{ key: 'driving_license', label: 'veh.drivingLicense' }, { key: 'identity', label: 'veh.identity' }, { key: 'car_license', label: 'veh.carLicense' }];

/** Plaka: boşluk/tire atılır, büyük harf; 4–12 harf/rakam ve en az bir rakam (f). */
export function plateNorm(s: string): string | null {
  const a = String(s ?? '').replace(/[\s-]+/g, '').toLocaleUpperCase('en-US');
  return /^(?=.*[0-9])[A-Z0-9]{4,12}$/.test(a) ? a : null;
}
/** Telefon yazarken: (5xx) xxx xx xx (Q). */
export function phoneFormat(s: string): string {
  let a = String(s ?? '').replace(/\D/g, '');
  if (a.startsWith('90') && a.length > 10) a = a.slice(2);
  if (a.startsWith('0')) a = a.slice(1);
  a = a.slice(0, 10); if (!a) return '';
  const p = [a.slice(0, 3), a.slice(3, 6), a.slice(6, 8), a.slice(8, 10)];
  let n = `(${p[0]}`; if (a.length >= 3) n += ')'; if (p[1]) n += ` ${p[1]}`; if (p[2]) n += ` ${p[2]}`; if (p[3]) n += ` ${p[3]}`;
  return n;
}
/** Telefon gönderim: 10 hane, 0 ile başlamaz (N). */
export function phoneDigits(s: string): string | null { const a = String(s ?? '').replace(/\D/g, ''); return a.length === 10 && a[0] !== '0' ? a : null; }
const ctl = /[\u0000-\u001f\u007f<>]/;
export const squash = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim();
const bad = (s: string, min: number, max: number) => { const n = squash(s); return n.length < min || n.length > max || ctl.test(n); };
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

export function plateErrors(f: { plate: string; description: string }, file: any) {
  const e: Record<string, string> = {};
  if (!plateNorm(f.plate)) e.plate = t('veh.code.plate_invalid');
  if (bad(f.description, 5, 250)) e.description = t('veh.code.description_invalid');
  if (!file) e.file = t('veh.v.carLicenseRequired');
  return e;
}
export const plateBody = (f: { plate: string; description: string }, content: string) => ({ plate: plateNorm(f.plate), description: squash(f.description), file: { content } });

export function stickerErrors(f: any, files: Record<string, any>) {
  const e: Record<string, string> = {};
  if (!phoneDigits(f.phone)) e.phone = t('veh.code.phone_invalid');
  const m = squash(f.email); if (m.length < 6 || m.length > 50 || !EMAIL.test(m)) e.email = t('veh.code.email_invalid');
  if (!/^[A-Za-z0-9 -]{2,20}$/.test(squash(f.license_no))) e.license_no = t('veh.code.license_no_invalid');
  if (bad(f.license_place, 2, 50)) e.license_place = t('veh.code.license_place_invalid');
  if (!plateNorm(f.plate)) e.plate = t('veh.code.plate_invalid');
  if (bad(f.brand_model, 2, 50)) e.brand_model = t('veh.code.brand_model_invalid');
  if (bad(f.color, 2, 30)) e.color = t('veh.code.color_invalid');
  if (bad(f.registered_name, 3, 100)) e.registered_name = t('veh.code.registered_name_invalid');
  if (!CLOSENESS.includes(f.closeness)) e.closeness = t('veh.v.closeness');
  if (f.commitment !== true) e.commitment = t('veh.v.commitment');
  for (const d of DOCS) if (!files[d.key]) e[d.key] = t('veh.v.imageRequired', { doc: t(d.label) });
  return e;
}
export const stickerBody = (f: any, files: Record<string, any>) => ({
  phone: phoneDigits(f.phone), email: squash(f.email), license_no: squash(f.license_no).toLocaleUpperCase('en-US'), license_place: squash(f.license_place),
  plate: plateNorm(f.plate), brand_model: squash(f.brand_model), color: squash(f.color), registered_name: squash(f.registered_name), closeness: f.closeness,
  commitment: f.commitment === true, files: Object.fromEntries(DOCS.map(d => [d.key, { content: files[d.key]?.content }])),
});

const CODES = ['sticker_created', 'sticker_exists', 'kvkk_required', 'max_plates', 'plate_created', 'plate_deleted', 'daily_limit', 'sticker_limit', 'plate_invalid', 'description_invalid', 'phone_invalid', 'email_invalid', 'license_no_invalid', 'license_place_invalid', 'brand_model_invalid', 'color_invalid', 'registered_name_invalid', 'file_type', 'file_too_large', 'file_encoding', 'file_empty', 'not_found', 'no_semester', 'no_record', 'body_too_large'];
export function vehError(e: any): string {
  if (typeof e?.detail === 'string' && CODES.includes(e.detail)) return t(`veh.code.${e.detail}`);
  return e?.status === 413 ? t('veh.code.body_too_large') : e?.status === 403 ? t('common.forbidden') : e?.status === 404 ? t('veh.code.not_found') : e?.status === 503 ? t('health.err.unavailable') : e?.status === 422 ? t('hd.err.invalid') : t('dm.err.generic');
}

// Taahhütname ve açıklamalar: resmi metin, Türkçe aslıyla gösterilir (çevrilmez).
export const EXPLANATIONS = ['Öğrenciler ancak kendi adına veya aynı soyadı taşıyan diğer aile fertleri adına kayıtlı arabaları için taşıt pulu alabilirler.', 'Araç şirket adına kayıtlı ise soyadı aynı olan anne, baba, kardeş veya kendisinin ruhsattaki şirket adı bulunmak şartıyla, mevcut olan imza sirkülerinin fotokopisinin ibraz edilmesi şarttır.', 'Taşıt pullarının aracın ön cam sol köşesine yapıştırılarak kullanılması zorunludur.', 'Seyyar kullanılan taşıt pulları geri alınır ve yenisi verilmez.', 'Formla birlikte ruhsat, ehliyet ve kurum kimliğinin ibraz edilmesi şarttır.'];
export const COMMITMENTS = ['Genel Trafik Kurallarına ve Üniversitece belirlenen trafik kurallarına uyacağımı,', 'Üzerimde ve aracımda veya yanımda getirdiğim misafirlerin üzerinde her türlü ateşli silah, havalı tabanca, ses tabancası ve benzeri silahları, bıçakları, yaralayıcı her türlü araç ve gereci, patlayıcı maddeleri, ayrıca alkollü içecekleri, uyuşturucu maddeleri bulundurmamayı,', 'Gerekli görüldüğü takdirde, üniversitenin güvenlik görevlileri tarafından üzerimin ve aracımın aranmasına izin vermeyi,', 'Bu kurallara yanımda getirdiğim misafirlerin de uymasını sağlayacağımı,', 'Üniversite kampusu içinde neden olacağım her türlü trafik kuralı ihlalinden ve kazadan doğacak tüm zararlardan sorumlu olacağımı ve zararın tarafımdan temin edileceğini kabul ve taahhüt ederim.'];
export const COMMIT_TAIL = 'Ayrıca yukarıda belirtilen şartlara uygun davranmadığım takdirde, aracım için verilen taşıt pulunun geri alınacağını, kampusa yönetimimde olan bir araç ile girişimin süreli veya süresiz olarak yasaklanabileceğini ve bu hususlar sebebi ile hakkımda disiplin soruşturması yapılacağını bildiğimi beyan ederim.';
const dash = (s: any) => (s == null ? '—' : String(s).trim() || '—');
export const commitIntro = (faculty: any, dept: any, name: any) => `Çankaya Üniversitesi ${dash(faculty)} / ${dash(dept)} Bölümü öğrencisi olan ben ${dash(name)} Çankaya Üniversitesi Kampusuna yönetimimde olan bir araç ile geldiğim takdirde:`;
