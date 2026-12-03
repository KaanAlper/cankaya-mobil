#!/usr/bin/env python3
"""Bölüm sitelerinin /bolum-elemanlari/ sayfalarından hoca listesini çıkarır (herkese açık sayfalar).
Çıktı: app/data/staff.json — [{name, title, site, office, phone, email, prog}]. prog = haftalık program sayfası (TR ya da EN).
Kullanım: python3 tools/build_staff.py alt1 alt2 ...   (alt alan adları: bb, eee, ceng ...)"""
import re, sys, json, html, urllib.request, concurrent.futures, pathlib
OUT = pathlib.Path(__file__).parents[1] / 'app/data/staff.json'

def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as r:
            return r.read().decode('utf-8', 'replace')
    except Exception:
        return ''

def parse(sub, s):
    out = []
    for m in re.finditer(r'<div id="[^"]*" class="card card-member', s):
        card = s[m.start(): s.find('card-footer', m.start()) + 900]
        h5 = re.search(r'<h5>\s*(.*?)<a', card, re.S)
        if not h5: continue
        if not re.sub('<[^>]+>', '', h5[1]).strip(): continue  # adı olmayan kart
        name, _, title = html.unescape(re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', h5[1]))).strip().rstrip(',').partition(', ')
        def f(*keys):
            for k in keys:
                r = re.search(rf'<strong>{k}:</strong>\s*([^<]*)', card)
                if r:
                    v = html.unescape(r[1]).strip()
                    return '' if v in ('-', '') else v
            return ''
        prog = re.search(r'href="(https?://www\.cankaya\.edu\.tr/akademik_birimler/(?:HaftaProgram|InstructorWeekProgram)/[^"]+)"', card)
        out.append({'name': name.strip(), 'title': title.strip(), 'site': sub,
                    'office': f('Ofis', 'Office'), 'phone': f('Telefon', 'Phone'),
                    'email': f('E-posta', 'E-mail').replace(' [at] ', '@').replace('[at]', '@').strip(),
                    'prog': html.unescape(prog[1]).replace('http://', 'https://') if prog else ''})
    return out

subs = sys.argv[1:]
with concurrent.futures.ThreadPoolExecutor(8) as ex:
    def page(x):
        p = get(f'https://{x}.cankaya.edu.tr/bolum-elemanlari/')
        return p if 'card-member' in p else get(f'https://{x}.cankaya.edu.tr/akademik/')
    pages = dict(zip(subs, ex.map(page, subs)))
# Aynı adlı farklı kişiler olabilir: kimlik e-posta (yoksa ad + bölüm). Aynı kişi birden çok bölümde
# listelendiyse tek kayıtta birleşir, bölümleri 'sites' alanında toplanır.
staff, by = [], {}
for sub, s in pages.items():
    rows = parse(sub, s)
    if rows: print(f'{sub}: {len(rows)} kişi')
    for r in rows:
        k = r['email'].lower() or f"{r['name']}|{sub}"
        if k in by:
            o = by[k]; o['sites'] = sorted(set(o['sites'] + [sub]))
            for f in ('office', 'phone', 'prog', 'title'):
                if not o[f] and r[f]: o[f] = r[f]
        else:
            r['sites'] = [r.pop('site')]; by[k] = r; staff.append(r)
# İngilizce sayfalardaki program bağlantısı (InstructorWeekProgram) 404 veriyor; Türkçe HaftaProgram'a
# çevrilir ve her biri sunucuda denenir. Çalışmayanın bağlantısı silinir (uygulamada düğme çıkmaz).
EN_TR = [('Assoc.Prof.Dr.', 'Doç.Dr.'), ('Asst.Prof.Dr.', 'Dr.Öğr.Üyesi'), ('Prof.Dr.', 'Prof.Dr.'), ('Dr.', 'Dr.'),
         ('Res.Asst.', 'Arş.Gör.'), ('Lecturer', 'Öğr.Gör.'), ('Instructor', 'Öğr.Gör.')]
def fix(r):
    u = r['prog']
    if '/InstructorWeekProgram/' in u:
        slug = u.split('/InstructorWeekProgram/')[1]
        for en, tr in EN_TR:
            if slug.startswith(en): slug = tr + slug[len(en):]; break
        u = 'https://www.cankaya.edu.tr/akademik_birimler/HaftaProgram/' + slug
    if u:
        try:
            q = urllib.parse.quote(u, safe=':/')
            with urllib.request.urlopen(urllib.request.Request(q, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as resp:
                ok = resp.status == 200 and b'table-ders' in resp.read()
        except Exception:
            ok = False
        r['prog'] = u if ok else ''
    return r
import urllib.parse
with concurrent.futures.ThreadPoolExecutor(8) as ex:
    staff = list(ex.map(fix, staff))
OUT.parent.mkdir(parents=True, exist_ok=True)
json.dump(staff, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(staff), 'kişi →', OUT, OUT.stat().st_size, 'bayt')
