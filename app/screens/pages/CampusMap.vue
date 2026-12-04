<template>
  <Page actionBarHidden="true">
    <GridLayout>
      <MapLibreView @mapReady="onReady" />
      <!-- Arama: bina, derslik ya da hoca (haritanın üstünde yüzer). -->
      <GridLayout columns="auto, *, auto" class="sbar" margin="10 16 8 16" verticalAlignment="top">
        <Icon col="0" name="left" :size="20" class="acct" @tap="$navigateBack()" padding="0 10 0 4" />
        <TextField ref="tf" col="1" v-model="q" :hint="t('map.search')" class="sin" returnKeyType="search" autocorrect="false" />
        <Icon v-if="q" col="2" name="x" :size="18" class="faint" @tap="clear" padding="0 6" />
      </GridLayout>

      <GridLayout marginTop="72">
        <!-- Sonuç listesi -->
        <ScrollView v-if="q.trim() && results.length" verticalAlignment="top" class="results" margin="0 16">
          <StackLayout>
            <GridLayout v-for="(r, i) in results" :key="r.key" columns="auto, *" class="row" :class="{ last: i === results.length - 1 }" @tap="pick(r)">
              <Label col="0" :text="r.kind" class="tag" verticalAlignment="top" marginTop="2" marginRight="10" />
              <StackLayout col="1"><Label :text="r.title" class="t" textWrap="true" /><Label v-if="r.sub" :text="r.sub" class="s" textWrap="true" /></StackLayout>
            </GridLayout>
          </StackLayout>
        </ScrollView>
        <Label v-else-if="q.trim()" :text="t('map.noMatch')" class="card muted" verticalAlignment="top" margin="0 16" />
        <Label :text="t('map.attribution')" class="attr" verticalAlignment="bottom" horizontalAlignment="left" />

        <!-- Hoca kartı ve haftalık program -->
        <GridLayout v-if="person" rows="*, auto">
          <StackLayout ref="scrim" row="0" rowSpan="2" backgroundColor="#59000000" @tap="dismiss" />
          <GridLayout ref="sheetV" row="1" class="sheet" rows="auto, *" @loaded="e => sheetIn(e.object)">
            <StackLayout row="0" @pan="e => sheetPan(e, sheetV?.nativeView, scrim?.nativeView, closePerson)" @tap="dismiss" padding="12 0 14 0"><StackLayout class="grab" /></StackLayout>
            <ScrollView row="1">
              <StackLayout padding="0 16 24 16">
                <Label :text="person.name" class="h1" fontSize="22" textWrap="true" />
                <Label :text="[person.title, person.sites.map(s => s.toUpperCase()).join(', ')].filter(Boolean).join(' · ')" class="s" marginBottom="12" textWrap="true" />
                <StackLayout class="list">
                  <GridLayout v-if="person.office" columns="80, *" class="row"><Label :text="t('map.office')" class="s" /><Label col="1" :text="person.office + (bcode(person.office) ? ` · ${t('map.block', { code: bcode(person.office) })}` : '')" class="t" /></GridLayout>
                  <GridLayout v-if="person.email" columns="80, *" class="row"><Label :text="t('map.email')" class="s" /><Label col="1" :text="person.email" class="t" textWrap="true" /></GridLayout>
                  <GridLayout v-if="person.phone" columns="80, *" class="row last"><Label :text="t('map.phone')" class="s" /><Label col="1" :text="person.phone" class="t" /></GridLayout>
                </StackLayout>
                <Label :text="t('map.weekly')" class="h2" />
                <ActivityIndicator v-if="progBusy" busy="true" />
                <Label v-else-if="!person.prog" :text="t('map.noProgram')" class="card muted" textWrap="true" />
                <Label v-else-if="progErr" :text="progErr" class="card muted" textWrap="true" />
                <StackLayout v-else-if="!prog.length" class="card"><Label :text="t('map.emptyProgram')" class="muted" /></StackLayout>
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
                              <Span :text="`  ${TYPE[p.type] ? t(TYPE[p.type]) : p.type}`" fontFamily="Onest-Medium" fontSize="14" />
                              <Span :text="` · ${t('map.section', { n: p.sec })}`" fontSize="13" class="muted" />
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

        <!-- Bina: derslikleri; derslik: haftalık programı (hocaların programlarından derlenir) -->
        <GridLayout v-if="bld && !person" rows="*, auto">
          <StackLayout ref="scrim" row="0" rowSpan="2" backgroundColor="#59000000" @tap="dismiss" />
          <GridLayout ref="sheetV" row="1" class="sheet" rows="auto, *" @loaded="e => sheetIn(e.object)">
            <StackLayout row="0" @pan="e => sheetPan(e, sheetV?.nativeView, scrim?.nativeView, closePerson)" @tap="dismiss" padding="12 0 14 0"><StackLayout class="grab" /></StackLayout>
            <ScrollView row="1">
              <StackLayout padding="0 16 24 16">
                <StackLayout v-if="bld.room && bld.title" orientation="horizontal" @tap="bld.room = null" padding="0 0 8 0">
                  <Icon name="left" :size="16" class="acct" /><Label :text="bld.title" class="acct w5" marginLeft="4" />
                </StackLayout>
                <Label :text="bld.room || bld.title" class="h1" fontSize="22" textWrap="true" />
                <Label :text="t('map.roomsNote', { date: roomsDate })" class="s" textWrap="true" marginBottom="12" />
                <!-- Derslik listesi -->
                <template v-if="!bld.room">
                  <StackLayout v-if="bldRooms.length" class="list">
                    <GridLayout v-for="(r, i) in bldRooms" :key="r" columns="*, auto, auto" class="row" :class="{ last: i === bldRooms.length - 1 }" @tap="bld.room = r">
                      <Label col="0" :text="r" class="t" textWrap="true" />
                      <Label col="1" :text="t('map.classCount', { count: roomsDoc().rooms[r].length })" class="s" marginLeft="8" verticalAlignment="center" />
                      <Icon col="2" name="right" :size="16" class="faint" marginLeft="4" verticalAlignment="center" />
                    </GridLayout>
                  </StackLayout>
                  <Label v-else :text="t('map.noRooms')" class="card muted" textWrap="true" />
                </template>
                <!-- Derslik programı -->
                <template v-else>
                  <StackLayout v-for="d in roomDays" :key="d.day">
                    <Label :text="d.day" class="pday" />
                    <StackLayout class="list">
                      <GridLayout v-for="(p, i) in d.items" :key="i" columns="64, *" class="row" :class="{ last: i === d.items.length - 1 }">
                        <StackLayout col="0"><Label :text="p.start" class="time num" /><Label :text="p.end" class="s num" /></StackLayout>
                        <StackLayout col="1">
                          <Label textWrap="true">
                            <FormattedString>
                              <Span :text="` ${p.code} `" :backgroundColor="cc(p.code).bg" :color="cc(p.code).ink" fontFamily="Onest-SemiBold" fontSize="13" />
                              <Span :text="`  ${TYPE[p.type] ? t(TYPE[p.type]) : p.type}`" fontFamily="Onest-Medium" fontSize="14" />
                              <Span :text="` · ${t('map.section', { n: p.sec })}`" fontSize="13" class="muted" />
                            </FormattedString>
                          </Label>
                          <Label :text="p.who.join(', ')" class="s" textWrap="true" marginTop="3" />
                        </StackLayout>
                      </GridLayout>
                    </StackLayout>
                  </StackLayout>
                  <Label v-if="!roomDays.length" :text="t('map.emptyProgram')" class="card muted" />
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
import { t } from '../../lib/i18n';
import { ref, computed, onUnmounted } from 'nativescript-vue';
import { Http } from '@nativescript/core';
import { LatLng, CameraPosition } from '@nativescript-community/ui-maplibre';
import Icon from '../../components/Icon.vue';
import { state } from '../../lib/data';
import { dark } from '../../lib/theme';
import { courseColors, GUN, dLong } from '../../lib/format';
import { onBack } from '../../lib/nav';

const campus = require('../../data/campus.json');
import { rooms as roomsDoc, refreshRooms } from '../../lib/rooms';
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
// Derslikler: öğrencinin programındakiler + derlenmiş derslik programlarındaki bütün derslikler.
const rooms = computed(() => [...new Set([...state.schedule.map(c => c.place).filter(p => p && p !== 'Belirsiz').map(p => p.replace(' (MERKEZ KAMPÜS)', '')), ...Object.keys(roomsDoc().rooms)])]);
const results = computed(() => {
  const qq = norm(q.value.trim()); if (!qq) return [];
  const out: any[] = [];
  for (const f of campus.buildings.features) {
    const p = f.properties; if (!p.title) continue;
    if (norm(`${p.title} ${p.name}`).includes(qq)) out.push({ key: 'b' + p.title + p.name, kind: t('map.building'), title: p.title, sub: p.code ? p.name : '', b: p });
  }
  for (const r of rooms.value) if (norm(r).includes(qq)) out.push({ key: 'r' + r, kind: t('map.room'), title: r.replace(' (MERKEZ KAMPÜS)', ''), sub: (() => { const x = roomBuilding(r); return x?.code ? t('map.block', { code: x.code }) : x?.title || ''; })(), room: r });
  for (const s of staff) if (norm(`${s.name} ${s.office}`).includes(qq)) out.push({ key: 's' + s.email + s.name, kind: t('map.instructor'), title: s.name, sub: [s.title, s.office && t('map.officeOf', { office: s.office }), s.sites.map((x: string) => x.toUpperCase()).join(', ')].filter(Boolean).join(' · '), person: s });
  return out.slice(0, 40);
});

// Bina türü → işaret rengi (adından).
function kind(t: string) {
  return /Kütüphane/.test(t) ? '#2f80ed' : /Spor/.test(t) ? '#d64545' : /Yurd/.test(t) ? '#f07c2a' : /Kongre/.test(t) ? '#e07a2e' : /Ortak Alan/.test(t) ? '#1fa37a' : '#2c3e8f';
}
const points = { type: 'FeatureCollection', features: campus.buildings.features.filter((f: any) => f.properties.title).map((f: any) => ({ type: 'Feature', properties: { title: f.properties.title, color: kind(`${f.properties.title} ${f.properties.name}`) }, geometry: { type: 'Point', coordinates: [f.properties.cx, f.properties.cy] } })) };
function style() {
  const D = dark.value;
  const C = D ? { bg: '#1c2f43', area: '#22384d', urban: '#20344a', grass: '#213d43', water: '#1d4a6b', road: '#5c6168', casing: '#33383e', foot: '#8a95a3', bld: '#7d90a6', out: '#2a4058', text: '#f2f4f7', halo: '#1c2f43' }
              : { bg: '#e8edf2', area: '#dde5ec', urban: '#e1e6ec', grass: '#d3e3d6', water: '#b9d3ec', road: '#ffffff', casing: '#c3cbd3', foot: '#9aa5b1', bld: '#b7c3cf', out: '#d4dbe3', text: '#1d2733', halo: '#e8edf2' };
  return JSON.stringify({
    version: 8, glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: { areas: { type: 'geojson', data: campus.areas }, paths: { type: 'geojson', data: campus.paths }, bld: { type: 'geojson', data: campus.buildings }, pts: { type: 'geojson', data: points } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': C.bg } },
      { id: 'areas', type: 'fill', source: 'areas', paint: { 'fill-color': ['match', ['get', 'kind'], 'grass', C.grass, 'forest', C.grass, 'urban', C.urban, 'water', C.water, C.area] } },
      { id: 'foot', type: 'line', source: 'paths', filter: ['==', ['get', 'kind'], 'foot'], paint: { 'line-color': C.foot, 'line-width': 1, 'line-dasharray': [1.5, 1.5] } },
      { id: 'casing', type: 'line', source: 'paths', filter: ['==', ['get', 'kind'], 'road'], paint: { 'line-color': C.casing, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 4, 19, 16] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
      { id: 'road', type: 'line', source: 'paths', filter: ['==', ['get', 'kind'], 'road'], paint: { 'line-color': C.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 2.5, 19, 12] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
      { id: 'out', type: 'fill', source: 'bld', filter: ['has', 'outside'], paint: { 'fill-color': C.out } },
      { id: 'bld', type: 'fill', source: 'bld', filter: ['!', ['has', 'outside']], paint: { 'fill-color': C.bld, 'fill-opacity': D ? 0.45 : 0.8 } },
      { id: 'sel', type: 'fill', source: 'bld', filter: ['==', ['get', 'title'], sel || '__yok__'], paint: { 'fill-color': '#FFC20E', 'fill-opacity': 0.85 } },
      { id: 'dot', type: 'circle', source: 'pts', paint: { 'circle-radius': 8, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } },
      { id: 'label', type: 'symbol', source: 'pts', layout: { 'text-field': ['get', 'title'], 'text-font': ['Open Sans Semibold'], 'text-size': 13, 'text-anchor': 'left', 'text-offset': [1.1, 0], 'text-max-width': 9, 'text-optional': true }, paint: { 'text-color': C.text, 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
    ],
  });
}

// İlk görünüm: kampüs ekrana sığar (bu aynı zamanda en uzak görünüm); ekranın kalanını çevre haritası doldurur.
// Harita merkezi, ekran çevre verisinin (campus.extent) dışına taşmayacak iç kutuda tutulur.
// Web Mercator: dünya genişliği 512·2^z dp.
let mapView: any = null;
const mx = (lon: number) => (lon + 180) / 360;
const my = (lat: number) => { const r = (lat * Math.PI) / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; };
const unY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
function fit() {
  const nm = map?.native; const size = mapView?.getActualSize(); if (!nm || !size?.width) return;
  const [w, s, e, n] = campus.bounds; const [W, S, E, N] = campus.extent || campus.bounds;
  const pad = 24; // dp, kampüs kenarında boşluk
  const z = Math.log2(Math.min((size.width - 2 * pad) / ((mx(e) - mx(w)) * 512), (size.height - 2 * pad) / ((my(s) - my(n)) * 512)));
  const hw = size.width / (512 * 2 ** z) / 2, hh = size.height / (512 * 2 ** z) / 2; // ekranın yarı açıklığı
  const cx = (mx(w) + mx(e)) / 2, cy = (my(n) + my(s)) / 2;
  const X0 = mx(W) + hw, X1 = mx(E) - hw, Y0 = my(N) + hh, Y1 = my(S) - hh; // iç kutu (y aşağı artar)
  const G = (globalThis as any).org.maplibre.android;
  nm.setMinZoomPreference(z);
  nm.setLatLngBoundsForCameraTarget(G.geometry.LatLngBounds.from(unY(Math.min(Y0, cy)), Math.max(X1, cx) * 360 - 180, unY(Math.max(Y1, cy)), Math.min(X0, cx) * 360 - 180));
  nm.moveCamera(G.camera.CameraUpdateFactory.newLatLngZoom(new G.geometry.LatLng(unY(cy), cx * 360 - 180), z));
}
function onReady(args: any) {
  mapView = args.object; map = args.object.getMap(); map.setStyle(style()); setTimeout(fit, 300);
  // MapLibre logosu ve bilgi düğmesi kapalı (BSD lisansı zorunlu tutmuyor); OSM atfı kendi yazımızla gösteriliyor (ODbL).
  const ui = map.native.getUiSettings(); ui.setLogoEnabled(false); ui.setAttributionEnabled(false);
  // Binaya dokununca: o noktada çizili bina/işaret katmanından binanın adı alınır.
  const N = (globalThis as any).org.maplibre.android.maps.MapLibreMap.OnMapClickListener;
  const layers = (Array as any).create((globalThis as any).java.lang.String, 3); layers[0] = 'bld'; layers[1] = 'dot'; layers[2] = 'label';
  map.native.addOnMapClickListener(new N({ onMapClick(ll: any) {
    const fs = map.native.queryRenderedFeatures(map.native.getProjection().toScreenLocation(ll), layers);
    for (let i = 0; i < fs.size(); i++) { const f = fs.get(i); const ti = f.hasProperty('title') ? String(f.getStringProperty('title')) : ''; if (ti) { openBuilding(ti); return true; } }
    return false;
  } }));
  refreshRooms();
}

function focusBuilding(title: string, cx: number, cy: number) {
  sel = title; map?.setStyle(style());
  setTimeout(() => map?.setCamera(new CameraPosition(new LatLng(cy, cx), 18), true), 250);
}
// Bina penceresi: binanın derslikleri (derslik adının ilk harfi = bina kodu), seçilince dersliğin programı.
const bld = ref<null | { title: string; code: string; room: string | null }>(null);
function openBuilding(title: string, room: string | null = null) {
  const b = campus.buildings.features.find((f: any) => f.properties.title === title)?.properties;
  if (b) focusBuilding(b.title, b.cx, b.cy);
  person.value = null; bld.value = { title: b?.title || '', code: b?.code || '', room };
  backOff?.(); backOff = onBack(() => dismiss());
}
// Derslik → bina: yalnız adın açıkça gösterdiği eşlemeler. "B-08", "MA10", "LB05", "HC-4": ilk harf bina kodu;
// "Hazırlık Okulu 101": Hazırlık Okulu; "Mimarlık …": B Blok (Mimarlık Fakültesi); "Hukuk …": A Blok (Hukuk Fakültesi).
// "Amfi-2": H Blok (Ortak Alan, 1. kat). "Haz. Ek Bina 114": Hazırlık Ek Bina. N Blok şekli tools/n_blok.json (build_campus.py).
function roomBuilding(room: string): { code?: string; title?: string } | null {
  const r = room.trim().toLocaleUpperCase('tr');
  const m = r.match(/^([A-ZÇĞİÖŞÜ])[A-ZÇĞİÖŞÜ]?[\s-]?\d/);
  if (m && CODES.has(m[1])) return { code: m[1] };
  if (/^AMFİ/.test(r)) return { code: 'H' }; // amfiler Ortak Alan (H Blok) 1. katta
  if (/^HAZIRLIK OKULU/.test(r)) return { title: 'Hazırlık Okulu' };
  if (/^HAZ\. EK BİNA/.test(r)) return { title: 'Hazırlık Ek Bina' };
  if (/MİMARLIK/.test(r)) return { code: 'B' };
  if (/HUKUK/.test(r)) return { code: 'A' };
  return null;
}
const inBuilding = (room: string, b: { code: string; title: string }) => { const x = roomBuilding(room); return !!x && (x.code ? x.code === b.code : x.title === b.title); };
const bldRooms = computed(() => (bld.value && (bld.value.code || bld.value.title) ? Object.keys(roomsDoc().rooms).filter(r => inBuilding(r, bld.value!)).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })) : []));
const roomDays = computed(() => {
  const items = bld.value?.room ? roomsDoc().rooms[bld.value.room] || [] : [];
  return DAYS.map((day, di) => ({ day: day(), items: items.filter(p => p.di === di).sort((a, b) => a.h - b.h).map(p => ({ ...p, start: `${String(p.h).padStart(2, '0')}:20`, end: `${String(p.h + p.n).padStart(2, '0')}:10` })) })).filter(d => d.items.length);
});
const roomsDate = computed(() => { const g = roomsDoc().generated; return `${dLong(g.slice(0, 10))} ${g.slice(0, 4)}`; });
function buildingByCode(code: string) { return campus.buildings.features.find((f: any) => f.properties.code === code)?.properties; }

let backOff: any = null;
const tf = ref<any>(null);
async function pick(r: any) {
  tf.value?.nativeView?.dismissSoftInput();
  q.value = '';
  if (r.b) return openBuilding(r.b.title);
  if (r.room) { const x = roomBuilding(r.room); const b = x?.code ? buildingByCode(x.code) : x?.title ? campus.buildings.features.find((f: any) => f.properties.title === x.title)?.properties : null; return openBuilding(b?.title || '', roomsDoc().rooms[r.room] ? r.room : null); }
  if (r.person) {
    const b = buildingByCode(bcode(r.person.office)); if (b) focusBuilding(b.title, b.cx, b.cy);
    person.value = r.person; backOff?.(); backOff = onBack(() => dismiss());
    loadProgram(r.person.prog);
  }
}
function clear() { q.value = ''; }
onUnmounted(() => backOff?.());

import { sheetIn, sheetOut, sheetPan } from '../../lib/sheet';
const sheetV = ref<any>(null), scrim = ref<any>(null);
const closePerson = () => { person.value = null; bld.value = null; backOff?.(); backOff = null; };
const dismiss = () => sheetOut(sheetV.value?.nativeView, scrim.value?.nativeView, closePerson);

// Haftalık program: okulun sitesindeki tablo (table-ders) canlı okunur, günlere göre gruplanır.
const DAYS = [1, 2, 3, 4, 5, 6, 0].map(i => () => GUN[i]); // sitedeki sütun sırası Pazartesi→Pazar
const cc = (code: string) => courseColors(code, dark.value);
// Sitedeki ders türü (Türkçe) → anahtar; bilinmeyen tür olduğu gibi gösterilir.
const TYPE: Record<string, string> = { Teorik: 'map.type.theory', Uygulama: 'map.type.practice', Laboratuvar: 'map.type.lab' };
const progDays = computed(() => DAYS.map((day, di) => ({ day: day(), items: prog.value.filter(p => p.di === di) })).filter(d => d.items.length));
async function loadProgram(url: string) {
  prog.value = []; progErr.value = ''; if (!url) return;
  progBusy.value = true;
  try {
    const r = await Http.request({ url: encodeURI(url), method: 'GET', timeout: 20000 });
    const html = r.content!.toString();
    const tbl = html.slice(html.indexOf('table-ders'), html.indexOf('</table>', html.indexOf('table-ders')));
    const out: any[] = [];
    for (const row of tbl.split(/<tr[^>]*>/).slice(2)) {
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
  } catch (e: any) { progErr.value = t('map.programFailed'); }
  finally { progBusy.value = false; }
}
</script>

<style scoped>
.sbar { background-color: var(--surface); border-radius: 26; padding: 4 8; height: 52; box-shadow: 0 2 8 rgba(0,0,0,0.25); }
.sin { border-width: 0; background-color: transparent; font-size: 16; color: var(--fg); placeholder-color: var(--faint); }
.results { background-color: var(--surface); border-radius: 14; border-width: 1; border-color: var(--edge); padding: 0 14; max-height: 60%; }
.acct { color: var(--acc-text); }
.pday { font-size: 13; font-family: "Onest-SemiBold"; color: var(--muted); margin: 14 2 8 2; }
.attr { font-size: 10; color: #888888; margin: 6; }
</style>
