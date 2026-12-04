<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *, auto">
      <PageHead row="0" :title="t('gpa.title')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 24 16">
          <Label :text="t('gpa.intro')" class="s" textWrap="true" marginBottom="10" />
          <StackLayout class="list">
            <StackLayout v-for="(c, i) in courses" :key="c.code" class="row" :class="{ last: i === courses.length - 1 }">
              <GridLayout columns="*, auto">
                <StackLayout col="0">
                  <Label :text="loc(c, 'name')" class="t" textWrap="true" />
                  <Label :text="`${c.code} · ${t('common.credits', { n: c.credit })}${c.old ? ' · ' + t('gpa.retake', { grade: c.old.grade }) : ''}`" class="s" />
                </StackLayout>
                <Label col="1" :text="pick[c.code] || '—'" class="grade" :color="pick[c.code] ? gcol(pick[c.code]) : undefined" verticalAlignment="center" />
              </GridLayout>
              <ScrollView orientation="horizontal" scrollBarIndicatorVisible="false" marginTop="8">
                <StackLayout orientation="horizontal">
                  <Label v-for="g in GRADES" :key="g" :text="g" class="gchip" :class="{ on: pick[c.code] === g }" @tap="set(c.code, g)" />
                </StackLayout>
              </ScrollView>
            </StackLayout>
          </StackLayout>
          <Label v-if="!courses.length" :text="t('gpa.noCourses')" class="card muted" />
          <Label :text="t('gpa.note')" class="s" textWrap="true" marginTop="14" />
        </StackLayout>
      </ScrollView>
      <GridLayout row="2" columns="*, *" class="calcbar">
        <StackLayout col="0">
          <Label :text="t('gpa.term')" class="s" />
          <Label :text="termGpa == null ? '—' : fmt(termGpa)" class="big num" />
        </StackLayout>
        <StackLayout col="1">
          <Label :text="t('gpa.estimatedCgpa')" class="s" />
          <Label :text="cumGpa == null ? '—' : fmt(cumGpa)" class="big num" />
          <Label :text="t('gpa.current', { gpa: fmt(base.gpa) })" class="s" />
        </StackLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t, loc } from '../../lib/i18n';
import { reactive, computed } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import { state } from '../../lib/data';
import { fmt, gradeColor } from '../../lib/format';
import { dark } from '../../lib/theme';
const PAL: Record<string, [string, string]> = { ok: ['#1d7a45', '#5fd08f'], mid: ['#9a7200', '#f5c84a'], warn: ['#c25a00', '#ff9a45'], bad: ['#c42b31', '#ff6b70'], fg: ['#111111', '#f2f2f2'] };
const gcol = (g: string) => PAL[gradeColor(g)][dark.value ? 1 : 0];

// 4'lük sistem katsayıları; transkriptteki puan/kredi oranlarından doğrulandı (DC ve FD aradaki yarım basamaklar).
const POINT: Record<string, number> = { AA: 4, BA: 3.5, BB: 3, CB: 2.5, CC: 2, DC: 1.5, DD: 1, FD: 0.5, FF: 0 };
const GRADES = Object.keys(POINT);

const tr = state.transcripts?.transcripts?.[0];
const base = { credits: tr?.totals?.credits || 0, points: tr?.totals?.points || 0, gpa: tr?.totals?.gpa || 0 };
// Daha önce alınmış (geçersiz sayılmamış) dersler: tekrar alınırsa eski not düşülür.
const earlier = new Map<string, { grade: string; credit: number; points: number }>();
for (const t of tr?.terms || []) for (const c of t.courses || [])
  if (!c.superseded && !c.excluded && c.grade in POINT && c.credit) earlier.set(`${c.code} ${c.number}`, { grade: c.grade, credit: c.credit, points: c.points });

const courses = computed(() => (state.taken?.main || []).filter((c: any) => c.kredi > 0)
  .map((c: any) => ({ code: c.course_code, name: c.ad, name_en: c.ad_en, credit: c.kredi, old: earlier.get(c.course_code) })));
const pick = reactive<Record<string, string>>({});
const set = (code: string, g: string) => { pick[code] = pick[code] === g ? '' : g; };

const chosen = computed(() => courses.value.filter(c => pick[c.code]));
const termGpa = computed(() => {
  const cr = chosen.value.reduce((s, c) => s + c.credit, 0);
  return cr ? chosen.value.reduce((s, c) => s + c.credit * POINT[pick[c.code]], 0) / cr : null;
});
const cumGpa = computed(() => {
  if (!chosen.value.length) return null;
  let cr = base.credits, pt = base.points;
  for (const c of chosen.value) { if (c.old) { cr -= c.old.credit; pt -= c.old.points; } cr += c.credit; pt += c.credit * POINT[pick[c.code]]; }
  return cr ? pt / cr : null;
});
</script>

<style scoped>
.gchip { font-size: 13; font-family: "Onest-SemiBold"; padding: 6 11; margin-right: 6; border-radius: 8; background-color: var(--sunken); color: var(--muted); }
.gchip.on { background-color: var(--acc); color: var(--acc-ink); }
.calcbar { background-color: var(--surface); border-top-width: 1; border-color: var(--line); padding: 12 20; }
.big { font-size: 26; font-family: "Onest-Bold"; color: var(--fg); }
</style>
