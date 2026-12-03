#!/usr/bin/env python3
"""OSM kampüs verisini (osm_merkez_kampus.json, Overpass `out geom`) MapLibre'nin çizeceği GeoJSON'a çevirir.
Çıktı: app/data/campus.json — {bounds, buildings, paths, areas}. Veri © OpenStreetMap katkıcıları, ODbL.
Bina adları cankovan/tools/build_campus_map.py'deki kuralla: 'L Blok (Mühendislik Fakültesi)' → kod L."""
import json, re, pathlib
SRC = pathlib.Path(__file__).with_name('osm_merkez_kampus.json')
DST = pathlib.Path(__file__).parents[1] / 'app/data/campus.json'
d = json.load(open(SRC)); els = d['elements']
rel = next(e for e in els if e['type'] == 'relation'); b = rel['bounds']

def label(name):
    if not name: return '', None
    m = re.match(r'^([A-Z]) Blok \((.+)\)$', name)
    if m: return m[1], m[2].replace('Fakütlesi', 'Fakültesi')
    return '', re.sub(r'^Çankaya Üniversitesi\s+', '', name).replace('Rektörlüğü', 'Rektörlük').replace('Kütüphanesi', 'Kütüphane')

AREA = {('landuse', 'grass'): 'grass', ('natural', 'grassland'): 'grass', ('landuse', 'meadow'): 'grass',
        ('landuse', 'forest'): 'forest', ('amenity', 'parking'): 'parking', ('leisure', 'pitch'): 'pitch', ('leisure', 'sports_centre'): 'sport'}
ll = lambda g: [[round(p['lon'], 6), round(p['lat'], 6)] for p in g]
fc = lambda feats: {'type': 'FeatureCollection', 'features': feats}
bld, paths, areas = [], [], []
for e in els:
    if e['type'] != 'way' or not e.get('geometry'): continue
    t = e.get('tags', {}); c = ll(e['geometry'])
    if 'building' in t:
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
named = [p for f in bld if f['properties']['title'] for p in f['geometry']['coordinates'][0]]
out = {'attribution': '© OpenStreetMap katkıcıları (ODbL)',
       'bounds': [min(p[0] for p in named), min(p[1] for p in named), max(p[0] for p in named), max(p[1] for p in named)],
       'buildings': fc(bld), 'paths': fc(paths), 'areas': fc(areas)}
json.dump(out, open(DST, 'w'), ensure_ascii=False, separators=(',', ':'))
print(DST, DST.stat().st_size, 'bayt;', len(bld), 'bina', len(paths), 'yol', len(areas), 'alan; sınır', out['bounds'])
