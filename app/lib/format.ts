// Tarih, sayı ve ders yardımcıları. Prototipteki (cankaya-ogrenci.html) fonksiyonların karşılığı.

export const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const AYK = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const GUNK = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

/** Yerel tarih → "YYYY-MM-DD". */
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
/** "YYYY-MM-DD" → yerel gece yarısı. */
export const pd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const dayDiff = (s: string) => Math.round((pd(s).getTime() - pd(today()).getTime()) / 864e5);
export const rel = (s: string) => {
  const n = dayDiff(s);
  return n === 0 ? 'Bugün' : n === 1 ? 'Yarın' : n > 1 ? `${n} gün sonra` : `${-n} gün önce`;
};
export const dLong = (s: string) => { const d = pd(s); return `${d.getDate()} ${AY[d.getMonth()]}`; };
export const dShort = (s: string) => { const d = pd(s); return `${d.getDate()} ${AYK[d.getMonth()]}`; };

/** Türkçe ondalık: 2,90 */
// Telefondaki JS motorunda tr-TR yerel biçimi yok (2.9 çıkıyor); biçim elle yapılır.
function trNum(n: number, minD: number, maxD: number) {
  let [i, f = ''] = Math.abs(n).toFixed(maxD).split('.');
  f = f.replace(/0+$/, '').padEnd(minD, '0');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + i + (f ? ',' + f : '');
}
export const fmt = (n: number | null | undefined, d = 2) => (n == null ? '—' : trNum(Number(n), d, d));
export const fmt0 = (n: number | null | undefined) => (n == null ? '—' : trNum(Number(n), 0, 2));

/** Ders saatleri :20'de başlar (API 'hour' + 20 dk). Bir ders saati 50 dakika. */
export const slot = (h: number) => `${String(h).padStart(2, '0')}:20`;
export const place = (p: string) => (p === 'Belirsiz' ? 'Salon belirsiz' : p.replace(' (MERKEZ KAMPÜS)', ''));

/** Sınav türü: exam_no 1 → 1. Vize, 4 → Final, 8 → açıklama (Mazeret). 2'nin "2. Vize" olduğu varsayım, veride görülmedi. */
export const examType = (no: number, desc: string | null) =>
  no === 1 ? '1. Vize' : no === 2 ? '2. Vize' : no === 4 ? 'Final' : no === 8 ? desc || 'Mazeret' : 'Sınav';

/** Harf notu rengi (CSS değişkeni adı). */
export const gradeColor = (g: string) =>
  /^(AA|BA)$/.test(g) ? 'ok' : /^(BB|CB)$/.test(g) ? 'mid' : /^(CC|DC|DD)$/.test(g) ? 'warn' : /^(FF|FD|DF|NA)$/.test(g) ? 'bad' : 'fg';

/** Her dersin kendi tonu (hue). Bilinmeyen kodlar koddan türetilir, her seferinde aynı çıkar. */
const HUE: Record<string, number> = {
  'EE 301': 32, 'EE 309': 200, 'EE 213': 265, 'EE 315': 150, 'EE 321': 345,
  'HIST 201': 12, 'RUS 101': 95, 'CENG 241': 225, 'EE 200': 55,
};
export const hue = (code: string) => HUE[code] ?? [...code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/** hsl → hex (NativeScript CSS'te hsl() yerine hex daha güvenilir). */
export function hsl(h: number, s: number, l: number) {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
}
/** Ders renkleri: zemin ve yazı, temaya göre. */
export const courseColors = (code: string, dark: boolean) => {
  const h = hue(code);
  return dark
    ? { bg: hsl(h, 26, 21), ink: hsl(h, 62, 82) }
    : { bg: hsl(h, 62, 92), ink: hsl(h, 48, 29) };
};
