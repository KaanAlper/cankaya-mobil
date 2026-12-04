#!/usr/bin/env python3
"""OSM kampüs verisini (osm_merkez_kampus.json) ve çevresini (osm_cevre.json; ikisi de Overpass `out geom`)
MapLibre'nin çizeceği GeoJSON'a çevirir. Çevre, haritanın ekranı gerçek haritayla doldurması içindir:
çevre binaları adsız ve tıklanamaz (outside=1); kampüs binaları adlı.
Çıktı: app/data/campus.json — {bounds, buildings, paths, areas}. Veri © OpenStreetMap katkıcıları, ODbL.
Bina adları cankovan/tools/build_campus_map.py'deki kuralla: 'L Blok (Mühendislik Fakültesi)' → kod L."""
import json, re, pathlib
SRC = pathlib.Path(__file__).with_name('osm_merkez_kampus.json')
DST = pathlib.Path(__file__).parents[1] / 'app/data/campus.json'
d = json.load(open(SRC)); els = d['elements']
ENV = pathlib.Path(__file__).with_name('osm_cevre.json')
env = json.load(open(ENV)) if ENV.exists() else {'elements': [], 'bbox': None}
campus_ids = {e['id'] for e in els if e['type'] == 'way'}
rel = next(e for e in els if e['type'] == 'relation'); b = rel['bounds']

def label(name):
    if not name: return '', None
    m = re.match(r'^([A-Z]) Blok \((.+)\)$', name)
    if m: return m[1], m[2].replace('Fakütlesi', 'Fakültesi')
    return '', re.sub(r'^Çankaya Üniversitesi\s+', '', name).replace('Rektörlüğü', 'Rektörlük').replace('Kütüphanesi', 'Kütüphane')

AREA = {('landuse', 'residential'): 'urban', ('landuse', 'commercial'): 'urban', ('landuse', 'retail'): 'urban', ('landuse', 'industrial'): 'urban',
        ('leisure', 'park'): 'grass', ('landuse', 'recreation_ground'): 'grass', ('natural', 'scrub'): 'grass', ('natural', 'wood'): 'forest', ('natural', 'water'): 'water',
        ('landuse', 'grass'): 'grass', ('natural', 'grassland'): 'grass', ('landuse', 'meadow'): 'grass',
        ('landuse', 'forest'): 'forest', ('amenity', 'parking'): 'parking', ('leisure', 'pitch'): 'pitch', ('leisure', 'sports_centre'): 'sport'}
ll = lambda g: [[round(p['lon'], 6), round(p['lat'], 6)] for p in g]
fc = lambda feats: {'type': 'FeatureCollection', 'features': feats}
bld, paths, areas = [], [], []
for e in els + [x for x in env['elements'] if x['id'] not in campus_ids]:
    if e['type'] != 'way' or not e.get('geometry'): continue
    t = e.get('tags', {}); c = ll(e['geometry']); outside = e['id'] not in campus_ids
    if 'building' in t and outside:
        if c[0] != c[-1]: c.append(c[0])
        bld.append({'type': 'Feature', 'properties': {'outside': 1}, 'geometry': {'type': 'Polygon', 'coordinates': [c]}})
    elif 'building' in t:
        code, name = label(t.get('name'))
        if c[0] != c[-1]: c.append(c[0])
        cx = sum(p[0] for p in c[:-1]) / (len(c) - 1); cy = sum(p[1] for p in c[:-1]) / (len(c) - 1)
        title = f'{code} Blok' if code else (name or '')
        bld.append({'type': 'Feature', 'properties': {'code': code, 'name': name or '', 'title': title, 'cx': round(cx, 6), 'cy': round(cy, 6)}, 'geometry': {'type': 'Polygon', 'coordinates': [c]}})
    elif 'highway' in t:
        kind = {'footway': 'foot', 'steps': 'foot', 'path': 'foot'}.get(t['highway'], 'road')
        paths.append({'type': 'Feature', 'properties': {'kind': kind}, 'geometry': {'type': 'LineString', 'coordinates': c}})
    else:
        kind = next((v for (k, val), v in AREA.items() if t.get(k) == val), None)
        if kind and len(c) > 2:
            if c[0] != c[-1]: c.append(c[0])
            areas.append({'type': 'Feature', 'properties': {'kind': kind}, 'geometry': {'type': 'Polygon', 'coordinates': [c]}})
# OSM'de eksik olanlar (OSM'ye girilene kadar; önce OSM'ye bakılır):
# N Blok (Mühendislik, EE): OSM'de çizilmemiş; şekli n_blok.json'da (kullanıcının kampüs haritası görüntüsünden
#   konumlandırılarak çıkarıldı, kaynağı dosyanın içinde).
# Hazırlık Ek Bina: OSM'de Hazırlık Okulu ile tek şekil (way 422791192); kuzeybatı kolunun (köşe 4,5,6,9) ortasına işaret.
by_code = {f['properties'].get('code'): f for f in bld if f['properties'].get('code')}
NB = pathlib.Path(__file__).with_name('n_blok.json')
if 'N' not in by_code and NB.exists():
    n = json.load(open(NB)); r = n['ring']
    bld.append({'type': 'Feature', 'properties': {'code': 'N', 'name': n['name'], 'title': 'N Blok', 'cx': round(sum(p[0] for p in r[:-1]) / (len(r) - 1), 6), 'cy': round(sum(p[1] for p in r[:-1]) / (len(r) - 1), 6)}, 'geometry': {'type': 'Polygon', 'coordinates': [r]}})
haz = next((e for e in els if e.get('id') == 422791192), None)
if haz:
    g = haz['geometry']; k = [g[i] for i in (4, 5, 6, 9)]
    bld.append({'type': 'Feature', 'properties': {'code': '', 'name': 'Hazırlık Ek Bina', 'title': 'Hazırlık Ek Bina', 'cx': round(sum(p['lon'] for p in k) / 4, 6), 'cy': round(sum(p['lat'] for p in k) / 4, 6)},
                'geometry': {'type': 'Point', 'coordinates': [round(sum(p['lon'] for p in k) / 4, 6), round(sum(p['lat'] for p in k) / 4, 6)]}})
named = [p for f in bld if f['properties'].get('title') and f['geometry']['type'] == 'Polygon' for p in f['geometry']['coordinates'][0]]
out = {'attribution': '© OpenStreetMap katkıcıları (ODbL)',
       'bounds': [min(p[0] for p in named), min(p[1] for p in named), max(p[0] for p in named), max(p[1] for p in named)],
       'extent': env['bbox'],  # çevre verisinin kutusu: kaydırma bunun dışına taşmaz
       'buildings': fc(bld), 'paths': fc(paths), 'areas': fc(areas)}
json.dump(out, open(DST, 'w'), ensure_ascii=False, separators=(',', ':'))
print(DST, DST.stat().st_size, 'bayt;', len(bld), 'bina', len(paths), 'yol', len(areas), 'alan; sınır', out['bounds'])
