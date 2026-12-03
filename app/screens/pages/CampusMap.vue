<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <!-- Arama: bina, derslik ya da hoca. -->
      <GridLayout row="0" columns="auto, *, auto" class="sbar" margin="24 16 8 16">
        <Icon col="0" name="left" :size="20" class="acct" @tap="$navigateBack()" padding="0 10 0 4" />
        <TextField ref="tf" col="1" v-model="q" hint="Bina, derslik ya da hoca ara" class="sin" returnKeyType="search" autocorrect="false" />
        <Icon v-if="q" col="2" name="x" :size="18" class="faint" @tap="clear" padding="0 6" />
      </GridLayout>

      <GridLayout row="1">
        <MapLibreView @mapReady="onReady" />
        <!-- Sonuç listesi -->
        <ScrollView v-if="q.trim() && results.length" verticalAlignment="top" class="results" margin="0 16">
          <StackLayout>
            <GridLayout v-for="(r, i) in results" :key="r.key" columns="auto, *" class="row" :class="{ last: i === results.length - 1 }" @tap="pick(r)">
              <Label col="0" :text="r.kind" class="tag" verticalAlignment="top" marginTop="2" marginRight="10" />
              <StackLayout col="1"><Label :text="r.title" class="t" textWrap="true" /><Label v-if="r.sub" :text="r.sub" class="s" textWrap="true" /></StackLayout>
            </GridLayout>
          </StackLayout>
        </ScrollView>
        <Label v-else-if="q.trim()" text="Eşleşen bina, derslik ya da hoca yok." class="card muted" verticalAlignment="top" margin="0 16" />
        <Label text="© OpenStreetMap katkıcıları" class="attr" verticalAlignment="bottom" horizontalAlignment="left" />

        <!-- Hoca kartı ve haftalık program -->
        <GridLayout v-if="person" rows="*, auto">
          <StackLayout row="0" rowSpan="2" backgroundColor="#59000000" @tap="person = null" />
          <GridLayout row="1" class="sheet" rows="auto, *" @loaded="slideUp">
            <StackLayout row="0" @tap="person = null" padding="10 0 12 0"><StackLayout class="grab" /></StackLayout>
            <ScrollView row="1">
              <StackLayout padding="0 16 24 16">
                <Label :text="person.name" class="h1" fontSize="22" textWrap="true" />
                <Label :text="[person.title, person.sites.map(s => s.toUpperCase()).join(', ')].filter(Boolean).join(' · ')" class="s" marginBottom="12" textWrap="true" />
                <StackLayout class="list">
                  <GridLayout v-if="person.office" columns="80, *" class="row"><Label text="Ofis" class="s" /><Label col="1" :text="person.office + (bcode(person.office) ? ` · ${bcode(person.office)} Blok` : '')" class="t" /></GridLayout>
                  <GridLayout v-if="person.email" columns="80, *" class="row"><Label text="E-posta" class="s" /><Label col="1" :text="person.email" class="t" textWrap="true" /></GridLayout>
                  <GridLayout v-if="person.phone" columns="80, *" class="row last"><Label text="Telefon" class="s" /><Label col="1" :text="person.phone" class="t" /></GridLayout>
                </StackLayout>
                <Label text="Haftalık program" class="h2" />
                <ActivityIndicator v-if="progBusy" busy="true" />
                <Label v-else-if="!person.prog" text="Bu kişinin haftalık programı sitede yok." class="card muted" textWrap="true" />
                <Label v-else-if="progErr" :text="progErr" class="card muted" textWrap="true" />
                <StackLayout v-else-if="!prog.length" class="card"><Label text="Bu hafta programda ders yok." class="muted" /></StackLayout>
                <template v-else>
                  <StackLayout v-for="d in progDays" :key="d.day">
                    <Label :text="d.day" class="pday" />
                    <StackLayout class="list">
                      <GridLayout v-for="(p, i) in d.items" :key="i" columns="64, *" class="row" :class="{ last: i === d.items.length - 1 }">
                        <StackLayout col="0">
                          <Label :text="p.start" class="time num" />
                          <Label :text="p.end" class="s num" />
                        </StackLayout>
                        <StackLayout col="1">
                          <Label textWrap="true">
                            <FormattedString>
                              <Span :text="` ${p.code} `" :backgroundColor="cc(p.code).bg" :color="cc(p.code).ink" fontFamily="Onest-SemiBold" fontSize="13" />
                              <Span :text="`  ${p.type}`" fontFamily="Onest-Medium" fontSize="14" />
                              <Span :text="` · şube ${p.sec}`" fontSize="13" class="muted" />
                            </FormattedString>
                          </Label>
                          <Label :text="p.place" class="s" textWrap="true" marginTop="3" />
                        </StackLayout>
                      </GridLayout>
                    </StackLayout>
                  </StackLayout>
                </template>
              </StackLayout>
            </ScrollView>
          </GridLayout>
        </GridLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'nativescript-vue';
import { Http } from '@nativescript/core';
import { LatLng, LatLngBounds, CameraPosition } from '@nativescript-community/ui-maplibre';
import Icon from '../../components/Icon.vue';
import { state } from '../../lib/data';
import { dark } from '../../lib/theme';
import { courseColors } from '../../lib/format';
import { onBack } from '../../lib/nav';

const campus = require('../../data/campus.json');
const staff: any[] = require('../../data/staff.json');
const q = ref('');
const person = ref<any>(null);
const prog = ref<any[]>([]);
const progBusy = ref(false), progErr = ref('');
let map: any = null, sel = '';

// Ofis kodu → bina kodu (yalnız haritada kodlu bina varsa; yanlış binayı göstermektense hiç gösterme).
const CODES = new Set(campus.buildings.features.map((f: any) => f.properties.code).filter(Boolean));
const bcode = (office: string) => { const m = (office || '').trim().toLocaleUpperCase('tr').match(/^([A-ZÇĞİÖŞÜ])[\s-]?\d/); return m && CODES.has(m[1]) ? m[1] : ''; };

const norm = (s: string) => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
// Derslikler öğrencinin programındaki salonlardan (ör. "B-08 Hukuk-Mimarlık Amfi").
const rooms = computed(() => [...new Set(state.schedule.map(c => c.place).filter(p => p && p !== 'Belirsiz'))]);
const results = computed(() => {
  const t = norm(q.value.trim()); if (!t) return [];
  const out: any[] = [];
  for (const f of campus.buildings.features) {
    const p = f.properties; if (!p.title) continue;
    if (norm(`${p.title} ${p.name}`).includes(t)) out.push({ key: 'b' + p.title + p.name, kind: 'Bina', title: p.title, sub: p.code ? p.name : '', b: p });
  }
  for (const r of rooms.value) if (norm(r).includes(t)) out.push({ key: 'r' + r, kind: 'Derslik', title: r.replace(' (MERKEZ KAMPÜS)', ''), sub: bcode(r) ? `${bcode(r)} Blok` : '', room: r });
  for (const s of staff) if (norm(`${s.name} ${s.office}`).includes(t)) out.push({ key: 's' + s.email + s.name, kind: 'Hoca', title: s.name, sub: [s.title, s.office && `Ofis ${s.office}`, s.sites.map((x: string) => x.toUpperCase()).join(', ')].filter(Boolean).join(' · '), person: s });
  return out.slice(0, 40);
});

function style() {
  const D = dark.value;
  const C = D ? { bg: '#141a22', grass: '#1d2b23', forest: '#1a2a20', parking: '#23272e', pitch: '#1f3328', road: '#3a4250', foot: '#2f3640', bld: '#2b3442', bldLine: '#3c4758', text: '#e6e9ee', halo: '#141a22' }
              : { bg: '#eef0ec', grass: '#d8e8cf', forest: '#c9dfc0', parking: '#e2e2e2', pitch: '#cfe5c6', road: '#ffffff', foot: '#d6d6d6', bld: '#d4d0c8', bldLine: '#b9b4aa', text: '#2b2b2b', halo: '#ffffff' };
  const acc = '#FFC20E';
  return JSON.stringify({
    version: 8, glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: { areas: { type: 'geojson', data: campus.areas }, paths: { type: 'geojson', data: campus.paths }, bld: { type: 'geojson', data: campus.buildings } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': C.bg } },
      { id: 'areas', type: 'fill', source: 'areas', paint: { 'fill-color': ['match', ['get', 'kind'], 'grass', C.grass, 'forest', C.forest, 'parking', C.parking, 'pitch', C.pitch, 'sport', C.pitch, C.grass] } },
      { id: 'foot', type: 'line', source: 'paths', filter: ['==', ['get', 'kind'], 'foot'], paint: { 'line-color': C.foot, 'line-width': 1.5, 'line-dasharray': [2, 1.5] } },
      { id: 'road', type: 'line', source: 'paths', filter: ['==', ['get', 'kind'], 'road'], paint: { 'line-color': C.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 2, 19, 10] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
      { id: 'bld', type: 'fill', source: 'bld', paint: { 'fill-color': C.bld, 'fill-outline-color': C.bldLine } },
      { id: 'sel', type: 'fill', source: 'bld', filter: ['==', ['get', 'title'], sel || '__yok__'], paint: { 'fill-color': acc, 'fill-opacity': 0.85 } },
      { id: 'label', type: 'symbol', source: 'bld', filter: ['!=', ['get', 'title'], ''], layout: { 'text-field': ['get', 'title'], 'text-font': ['Open Sans Semibold'], 'text-size': 12, 'text-max-width': 8 }, paint: { 'text-color': C.text, 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
    ],
  });
}

function fit() {
  const [w, s, e, n] = campus.bounds;
  map?.setVisibleCoordinateBounds(new LatLngBounds(new LatLng(s, w), new LatLng(n, e)), 40, false);
}
function onReady(args: any) { map = args.object.getMap(); map.setStyle(style()); setTimeout(fit, 300); }

function focusBuilding(title: string, cx: number, cy: number) {
  sel = title; map?.setStyle(style());
  setTimeout(() => map?.setCamera(new CameraPosition(new LatLng(cy, cx), 18), true), 250);
}
function buildingByCode(code: string) { return campus.buildings.features.find((f: any) => f.properties.code === code)?.properties; }

let backOff: any = null;
const tf = ref<any>(null);
async function pick(r: any) {
  tf.value?.nativeView?.dismissSoftInput();
  q.value = '';
  if (r.b) return focusBuilding(r.b.title, r.b.cx, r.b.cy);
  if (r.room) { const b = buildingByCode(bcode(r.room)); if (b) focusBuilding(b.title, b.cx, b.cy); return; }
  if (r.person) {
    const b = buildingByCode(bcode(r.person.office)); if (b) focusBuilding(b.title, b.cx, b.cy);
    person.value = r.person; backOff?.(); backOff = onBack(() => (person.value = null));
    loadProgram(r.person.prog);
  }
}
function clear() { q.value = ''; }
onUnmounted(() => backOff?.());

import { Screen } from '@nativescript/core';
function slideUp(e: any) { const v = e.object; v.translateY = Screen.mainScreen.heightDIPs; v.animate({ translate: { x: 0, y: 0 }, duration: 260, curve: 'easeOut' }); }

// Haftalık program: okulun sitesindeki tablo (table-ders) canlı okunur, günlere göre gruplanır.
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const cc = (code: string) => courseColors(code, dark.value);
const progDays = computed(() => DAYS.map((day, di) => ({ day, items: prog.value.filter(p => p.di === di) })).filter(d => d.items.length));
async function loadProgram(url: string) {
  prog.value = []; progErr.value = ''; if (!url) return;
  progBusy.value = true;
  try {
    const r = await Http.request({ url: encodeURI(url), method: 'GET', timeout: 20000 });
    const html = r.content!.toString();
    const t = html.slice(html.indexOf('table-ders'), html.indexOf('</table>', html.indexOf('table-ders')));
    const out: any[] = [];
    for (const row of t.split(/<tr[^>]*>/).slice(2)) {
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());
      const h = parseInt(((cells[0] || '').split('/')[1] || cells[0] || '').slice(0, 2), 10);
      if (isNaN(h)) continue;
      cells.slice(1).forEach((c, di) => {
        if (!c) return;
        // "EE 213 - 1,2,3 (Teorik)B-08 Hukuk-Mimarlık Amfi"; aynı hücrede birden çok ders olabilir.
        for (const m of c.matchAll(/([A-ZÇĞİÖŞÜ]{2,5} \d{3}) - ([\d,]+) \(([^)]+)\)\s*(.*?)(?=(?:[A-ZÇĞİÖŞÜ]{2,5} \d{3} - )|$)/g))
          out.push({ di, h, code: m[1], sec: m[2].replace(/,/g, ', '), type: m[3], place: m[4].replace(' (MERKEZ KAMPÜS)', '').trim() });
      });
    }
    // Aynı dersin ardışık saatleri tek satır: 09:20–12:10 (ders saati 50 dk).
    out.sort((a, b) => a.di - b.di || a.h - b.h);
    const merged: any[] = [];
    for (const p of out) {
      const l = merged.find(x => x.di === p.di && x.code === p.code && x.sec === p.sec && x.type === p.type && x.place === p.place && x.h + x.n === p.h);
      if (l) { l.n++; continue; } merged.push({ ...p, n: 1 });
    }
    prog.value = merged.sort((a, b) => a.di - b.di || a.h - b.h).map(p => ({ ...p, start: `${String(p.h).padStart(2, '0')}:20`, end: `${String(p.h + p.n).padStart(2, '0')}:10` }));
  } catch (e: any) { progErr.value = 'Program okunamadı. İnternet bağlantını kontrol et.'; }
  finally { progBusy.value = false; }
}
</script>

<style scoped>
.sbar { background-color: var(--surface); border-radius: 24; border-width: 1; border-color: var(--edge); padding: 4 8; height: 52; }
.sin { border-width: 0; background-color: transparent; font-size: 16; color: var(--fg); placeholder-color: var(--faint); }
.results { background-color: var(--surface); border-radius: 14; border-width: 1; border-color: var(--edge); padding: 0 14; max-height: 60%; }
.acct { color: var(--acc-text); }
.pday { font-size: 13; font-family: "Onest-SemiBold"; color: var(--muted); margin: 14 2 8 2; }
.attr { font-size: 10; color: #888888; margin: 6; }
</style>
