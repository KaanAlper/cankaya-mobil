#!/usr/bin/env python3
"""Kodda t('...') ile kullanılan her anahtar tr.ts'de var mı, tr.ts'deki her anahtar kullanılıyor mu,
ve t() dışında kalmış Türkçe metin var mı? Kullanım: python3 tools/check_i18n.py"""
import re, glob, sys
root = __file__.rsplit('/tools/', 1)[0]
src = open(f'{root}/app/i18n/tr.ts', encoding='utf-8').read()
keys, stack = set(), []
for line in src.splitlines():
    m = re.match(r'\s*("?[\w]+"?): (\{|".*"),?$', line)
    if m:
        k = m.group(1).strip('"')
        if m.group(2) == '{': stack.append(k)
        else: keys.add('.'.join(stack + [k]))
    elif re.match(r'\s*\},?$', line) and stack: stack.pop()
files = glob.glob(f'{root}/app/**/*.vue', recursive=True) + glob.glob(f'{root}/app/lib/*.ts')
used, bad, tr_left = set(), [], []
for f in files:
    s = open(f, encoding='utf-8').read()
    s = re.sub(r'(?<![:\'"])//.*|/\*[\s\S]*?\*/|<!--[\s\S]*?-->', '', s)
    for m in re.finditer(r"""(?<![\w.$])t\(\s*'([^']+)'(\s*\+)?""", s):
        k = m.group(1)
        if m.group(2) or k.endswith('.'):  # t('ev.tab.' + k): önek kullanımı
            used.update(x for x in keys if x.startswith(k)); continue
        used.add(k)
        if k not in keys: bad.append((f, k))
    for m in re.finditer(r'"([a-z]+(?:\.[A-Za-z0-9_]+)+)"', s):  # label="ev.f.name" gibi
        if m.group(1) in keys: used.add(m.group(1))
    # anahtar olarak geçen diğer dizgeler ('mail.folder.inbox' gibi)
    for m in re.finditer(r"'([a-z]+(?:\.[A-Za-z0-9_]+)+)'", s):
        if m.group(1) in keys: used.add(m.group(1))
    for m in re.finditer(r"`(course\.item|accent|date|health\.reason|health\.status|dm\.reason|hd\.code|veh\.code|veh\.rel|ev\.code|ev\.status|ev\.tab|ev\.form|ev\.sem|ev\.reason|addr\.code|photo\.code|dis\.status|dis\.unit)\.\$\{", s): used.update(k for k in keys if k.startswith(m.group(1) + '.'))
    code = re.sub(r'//.*|/\*[\s\S]*?\*/|<!--[\s\S]*?-->|<style[\s\S]*?</style>', '', s)
    for m in re.finditer(r"""(['"`])([^'"`\n]*[çğıöşüÇĞİÖŞÜ][^'"`\n]*)\1""", code):
        tr_left.append((f.split('/app/')[1], m.group(2)[:70]))
unused = sorted(keys - used)
for f, k in bad: print('YOK  ', k, f.split('/app/')[1])
for k in unused: print('KULLANILMIYOR', k)
for f, s in tr_left: print('TÜRKÇE (veri/regex değilse t() içine alınmalı)', f, s)
sys.exit(1 if bad else 0)
