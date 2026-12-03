<template>
  <GridLayout rows="auto, *">
    <StackLayout row="0" padding="16 16 0 16">
      <Label text="Program" class="h1" marginTop="4" marginBottom="16" />
      <Seg :options="[['ders', 'Ders programı'], ['sinav', 'Sınav takvimi']]" v-model="seg" @change="(v, d) => anim(pane, d)" />
    </StackLayout>

    <GridLayout row="1" ref="pane" @swipe="onSwipe">
      <!-- Ders programı: gün seçici + 09:20–17:20 zaman çizelgesi (ekrana sığar). -->
      <GridLayout :visibility="seg === 'ders' ? 'visible' : 'collapse'" rows="auto, *" padding="0 16">
        <GridLayout row="0" columns="*, *, *, *, *" marginBottom="16">
          <StackLayout v-for="(d, i) in week" :key="d.n" :col="i" class="day" :class="{ on: selDay === d.n }" @tap="pickDay(d.n)" :marginLeft="i ? 3 : 0" :marginRight="i < 4 ? 3 : 0">
            <Label :text="GUNK[d.n]" class="dn" :class="{ today: d.n === todayN && selDay !== d.n }" />
          </StackLayout>
        </GridLayout>
        <AbsoluteLayout row="1" ref="tl" @layoutChanged="measure">
          <template v-for="h in hours" :key="h">
            <StackLayout :top="(h - first) * HH + 10" left="48" :width="W - 48" height="1" class="hr" />
            <Label :top="(h - first) * HH + 2" left="0" :text="slot(h)" class="hl num" />
          </template>
          <StackLayout v-for="b in laid" :key="b.label + b.start" :top="(b.start - first) * HH + 12" :left="b.x" :width="b.w" :height="b.count * HH - 4" class="blk" :style="{ backgroundColor: cc(b.code).bg }" @tap="openCourse(b.code)">
            <Label :text="courseName(b.code)" class="bn" textWrap="true" />
            <Label :text="`${b.code} · ${b.sec} · ${b.places.map(place).join(' · ')}`" class="bm" textWrap="true" :style="{ color: cc(b.code).ink }" />
          </StackLayout>
          <StackLayout v-if="nowTop !== null" :top="nowTop + 10" left="44" :width="W - 44" height="2" class="nowline" />
          <Label v-if="!laid.length" top="40" left="0" :width="W" text="Bu gün ders yok." class="card muted" />
        </AbsoluteLayout>
      </GridLayout>

      <!-- Sınav takvimi: tamamlananlar başta kapalı, yaklaşanlar takvim düzeninde. -->
      <ScrollView :visibility="seg === 'sinav' ? 'visible' : 'collapse'">
        <StackLayout padding="0 16 24 16">
          <StackLayout class="list">
            <GridLayout columns="*, auto" class="row last" @tap="doneOpen = !doneOpen">
              <StackLayout col="0"><Label text="Tamamlanan sınavlar" class="t" /><Label :text="`${done.length} sınav`" class="s" /></StackLayout>
              <Icon col="1" :name="doneOpen ? 'down' : 'right'" :size="18" class="faint" />
            </GridLayout>
            <StackLayout v-if="doneOpen" opacity="0.6">
              <ExamRow v-for="e in done" :key="e.course_code + e.date + e.exam_no" :e="e" />
            </StackLayout>
          </StackLayout>
          <Label text="Yaklaşan" class="h2" />
          <StackLayout class="list">
            <ExamRow v-for="(e, i) in up" :key="e.course_code + e.date + e.exam_no" :e="e" :last="i === up.length - 1" />
          </StackLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { ref, computed } from 'nativescript-vue';
import { Screen } from '@nativescript/core';
import Seg from '../components/Seg.vue';
import Icon from '../components/Icon.vue';
import ExamRow from '../components/ExamRow.vue';
import { state, blocks, courseName } from '../lib/data';
import { GUNK, slot, place, today, courseColors } from '../lib/format';
import { dark } from '../lib/theme';
import { slideIn } from '../lib/slide';
import { openCourse } from '../lib/nav';

const seg = ref('ders');
const pane = ref<any>(null);
const tl = ref<any>(null);
const anim = (r: any, dir: number) => slideIn(r?.nativeView, dir);
const cc = (code: string) => courseColors(code, dark.value);

const now = new Date();
const todayN = now.getDay();
const selDay = ref(todayN >= 1 && todayN <= 5 ? todayN : 1);
const week = (() => {
  const wd = todayN || 7; const mon = new Date(now); mon.setDate(now.getDate() - (wd - 1) + (wd > 5 ? 7 : 0));
  return [1, 2, 3, 4, 5].map(n => { const d = new Date(mon); d.setDate(mon.getDate() + n - 1); return { n, date: d.getDate() }; });
})();
function pickDay(n: number) { if (n === selDay.value) return; const dir = n > selDay.value ? 1 : -1; selDay.value = n; anim(tl, dir); }
function onSwipe(e: any) {
  // direction: 1 sağa, 2 sola
  const dir = e.direction === 2 ? 1 : e.direction === 1 ? -1 : 0; if (!dir) return;
  if (seg.value === 'ders') { const n = selDay.value + dir; if (n >= 1 && n <= 5) pickDay(n); }
  else if ((dir === -1 && seg.value === 'sinav')) { seg.value = 'ders'; anim(pane, -1); }
  if (seg.value === 'ders' && dir === 1 && selDay.value === 5) { seg.value = 'sinav'; anim(pane, 1); }
}

// Zaman çizelgesi: sabit 09:20–17:20, ekranın kalan yüksekliğine sığar.
const W = Screen.mainScreen.widthDIPs - 32;
const dayBlocks = computed(() => blocks(selDay.value));
const first = computed(() => Math.min(9, ...dayBlocks.value.map(b => b.start)));
const last = computed(() => Math.max(17, ...dayBlocks.value.map(b => b.start + b.count)));
const hours = computed(() => Array.from({ length: last.value - first.value + 1 }, (_, i) => first.value + i));
// Çizelgenin gerçekte kalan yüksekliği ölçülür; saatler buna eşit dağıtılır (kaydırma yok).
const availH = ref(Screen.mainScreen.heightDIPs - 340);
function measure(e: any) { const h = e.object.getActualSize().height; if (h > 100 && Math.abs(h - availH.value) > 1) availH.value = h; }
const HH = computed(() => Math.max(36, (availH.value - 26) / (last.value - first.value)));
const laid = computed(() => {
  const bl = dayBlocks.value.map(b => ({ ...b, lane: 0, cols: 1, x: 0, w: 0 }));
  const lanes: number[] = [];
  for (const b of bl) { let k = lanes.findIndex(e => e <= b.start); if (k < 0) { k = lanes.length; lanes.push(0); } lanes[k] = b.start + b.count; b.lane = k; }
  // Zincirle değen dersler tek küme: aynı sütun sayısı.
  let cl: typeof bl = [], end = -1;
  const flush = () => { const n = Math.max(...cl.map(o => o.lane)) + 1; cl.forEach(o => (o.cols = n)); cl = []; };
  for (const b of [...bl].sort((a, c) => a.start - c.start)) { if (cl.length && b.start >= end) flush(); cl.push(b); end = Math.max(end, b.start + b.count); }
  if (cl.length) flush();
  for (const b of bl) { const w = (W - 48 - (b.cols - 1) * 4) / b.cols; b.w = w; b.x = 48 + (w + 4) * b.lane; }
  return bl;
});
const nowTop = computed(() => {
  if (selDay.value !== todayN) return null;
  const m = now.getHours() * 60 + now.getMinutes() - (first.value * 60 + 20);
  return m >= 0 && m <= (last.value - first.value) * 60 ? (m / 60) * HH.value : null;
});

const doneOpen = ref(false);
const sorted = computed(() => [...state.exams].sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time)));
const done = computed(() => sorted.value.filter(e => e.date < today()));
const up = computed(() => sorted.value.filter(e => e.date >= today()));
</script>

<style scoped>
.day { background-color: var(--surface); border-width: 1; border-color: var(--edge); border-radius: 12; padding: 12 0; }
.day.on { background-color: var(--fg); border-color: var(--fg); }
.dn { font-size: 15; font-family: "Onest-SemiBold"; text-align: center; color: var(--fg); }
.dn.today { color: var(--acc-text); }
.day.on .dn { color: var(--bg); }
.hr { background-color: var(--line); }
.hl { font-size: 12; color: var(--muted); }
.blk { border-radius: 8; padding: 5 8; }
.bn { font-size: 13; font-family: "Onest-SemiBold"; color: var(--fg); }
.bm { font-size: 12; margin-top: 1; }
.nowline { background-color: var(--acc); }
</style>
