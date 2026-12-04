#!/usr/bin/env python3
"""Derslik haftalık programlarını hocaların herkese açık HaftaProgram sayfalarından derler.

Okulun sitesinde derslik bazlı program yok; her hocanın programında dersin dersliği yazıyor.
Bu betik app/data/staff.json'daki bütün program adreslerini okur, dersleri dersliğe göre birleştirir
ve rooms.json yazar. Ayrıştırma CampusMap.vue'daki loadProgram ile aynı kuraldır.

Bağımlılık yok (yalnız Python 3 standart kütüphanesi). Okulun git sunucusunda zamanlanmış bir görev
(GitLab CI schedule, Gitea/Forgejo Actions) ya da sıradan bir sunucuda cron ile çalıştırılır;
çıktı herkese açık bir adrese konur ve uygulamadaki ROOMS_URL (app/lib/rooms.ts) o adrese ayarlanır.

Kullanım: python3 tools/build_rooms.py [çıktı.json]   (varsayılan: app/data/rooms.json)
Not: hocası sitede programı olmayan derslerin dersliği eksik kalır.
"""
import json, re, sys, time, html as H, urllib.request, urllib.parse, datetime, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'app', 'data', 'rooms.json')
UA = 'cankaya-ogrenci-rooms/1.0'
COURSE = re.compile(r'([A-ZÇĞİÖŞÜ]{2,5} \d{3}) - ([\d,]+) \(([^)]+)\)\s*(.*?)(?=(?:[A-ZÇĞİÖŞÜ]{2,5} \d{3} - )|$)')

# Merkez kampüs dışı (Balgat) ve gerçek derslik olmayan (çevrimiçi) yerler alınmaz.
def skip(place):
    return not place or place == 'Belirsiz' or place.upper().startswith('BALGAT') or place.upper().startswith('WEBONLINE')

def fetch(url):
    u = urllib.parse.urlsplit(url)
    url = urllib.parse.urlunsplit((u.scheme, u.netloc, urllib.parse.quote(u.path), u.query, u.fragment))
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode('utf-8', 'replace')

def clean(s):
    return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', s).replace('&nbsp;', ' '))).strip()

def parse(page):
    i = page.find('table-ders')
    if i < 0: return []
    tbl = page[i:page.find('</table>', i)]
    out = []
    for row in re.split(r'<tr[^>]*>', tbl)[2:]:
        cells = [clean(c) for c in re.findall(r'<td[^>]*>([\s\S]*?)</td>', row)]
        if not cells: continue
        first = cells[0]
        part = first.split('/')[1] if '/' in first else first
        try: h = int(part[:2])
        except ValueError: continue
        for di, c in enumerate(cells[1:]):
            if not c: continue
            for m in COURSE.finditer(c):
                out.append({'di': di, 'h': h, 'code': m.group(1), 'sec': m.group(2).replace(',', ', '), 'type': m.group(3),
                            'place': m.group(4).replace(' (MERKEZ KAMPÜS)', '').strip()})
    return out

def main():
    staff = json.load(open(os.path.join(ROOT, 'app', 'data', 'staff.json'), encoding='utf-8'))
    rooms, ok, fail = {}, 0, 0
    for s in staff:
        if not s.get('prog'): continue
        try: items = parse(fetch(s['prog'])); ok += 1
        except Exception as e:
            fail += 1; print('HATA', s['name'], e, file=sys.stderr); continue
        for it in items:
            if skip(it['place']): continue
            rooms.setdefault(it['place'], []).append({k: it[k] for k in ('di', 'h', 'code', 'sec', 'type')} | {'who': s['name']})
        time.sleep(0.3)  # siteye yük bindirmemek için
    # Aynı dersin ardışık saatleri tek satır; aynı ders iki hocada yazıyorsa tek kayıt (hocalar birleşir).
    out = {}
    for room, items in rooms.items():
        items.sort(key=lambda x: (x['di'], x['h'], x['code'], x['sec']))
        merged = []
        for p in items:
            same = next((m for m in merged if m['di'] == p['di'] and m['code'] == p['code'] and m['sec'] == p['sec'] and m['type'] == p['type'] and m['h'] <= p['h'] < m['h'] + m['n']), None)
            if same:
                if p['who'] not in same['who']: same['who'].append(p['who'])
                continue
            nxt = next((m for m in merged if m['di'] == p['di'] and m['code'] == p['code'] and m['sec'] == p['sec'] and m['type'] == p['type'] and m['h'] + m['n'] == p['h']), None)
            if nxt: nxt['n'] += 1; continue
            merged.append({**p, 'n': 1, 'who': [p['who']]})
        out[room] = merged
    doc = {'generated': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
           'source': 'www.cankaya.edu.tr/akademik_birimler/HaftaProgram (hocaların herkese açık programları)',
           'instructors': ok, 'failed': fail, 'rooms': dict(sorted(out.items()))}
    json.dump(doc, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(out)} derslik, {ok} hoca okundu, {fail} hata → {OUT}')
    if ok == 0: sys.exit(1)

if __name__ == '__main__':
    main()
