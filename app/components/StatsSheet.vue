<template>
  <!-- Web'deki "İstatistik" ekranı: dönem seç, grup/ders görünümü, sınav ortalamaları, not dağılımı. -->
  <StackLayout v-if="c">
    <Label :text="`${loc(c, 'name')} ${view === 'section_view' ? t('stats.group', { n: c.section }) : ''}`" class="h1" fontSize="22" textWrap="true" />
    <Label :text="c.course_code" class="s" marginBottom="14" />
    <GridLayout columns="40, *, 40" marginBottom="12">
      <Label col="0" text="‹" class="arrow" :opacity="si < sems.length - 1 ? 1 : 0.3" @tap="si < sems.length - 1 && si++" />
      <Label col="1" :text="termLabel(sem.label)" class="t" textAlignment="center" verticalAlignment="center" />
      <Label col="2" text="›" class="arrow" :opacity="si > 0 ? 1 : 0.3" @tap="si > 0 && si--" />
    </GridLayout>
    <Seg v-if="sem.section_view" :options="[['section_view', 'stats.bySection'], ['course_view', 'stats.byCourse']]" v-model="view" />
    <template v-if="v">
      <GridLayout columns="*, *, *" class="card" marginBottom="12">
        <StackLayout col="0"><Label :text="String(v.students)" class="big num" /><Label :text="t('stats.students')" class="s" /></StackLayout>
        <StackLayout col="1"><Label :text="fmt(+v.section_gpa)" class="big num" /><Label :text="t('stats.sectionGpa')" class="s" /></StackLayout>
        <StackLayout col="2"><Label :text="fmt(+v.course_gpa)" class="big num" /><Label :text="t('stats.courseGpa')" class="s" /></StackLayout>
      </GridLayout>
      <StackLayout class="list">
        <GridLayout columns="*, 70, 50, 50" class="row">
          <Label col="0" :text="t('exam.exam')" class="s w6" /><Label col="1" :text="t('stats.average')" class="s w6" textAlignment="right" /><Label col="2" :text="t('stats.min')" class="s w6" textAlignment="right" /><Label col="3" :text="t('stats.max')" class="s w6" textAlignment="right" />
        </GridLayout>
        <GridLayout v-for="(x, i) in v.exams" :key="x.key" columns="*, 70, 50, 50" class="row" :class="{ last: i === v.exams.length - 1 }">
          <Label col="0" :text="['md1', 'md2', 'final'].includes(x.key) ? t(`course.item.${x.key}`) : x.key" class="t" />
          <template v-if="x.status === 'ok'">
            <Label col="1" :text="fmt(+x.avg)" class="num" textAlignment="right" /><Label col="2" :text="String(x.min)" class="num" textAlignment="right" /><Label col="3" :text="String(x.max)" class="num" textAlignment="right" />
          </template>
          <Label v-else col="1" colSpan="3" :text="x.status === 'insufficient' ? t('stats.insufficient') : t('stats.notYet')" class="s" textAlignment="right" />
        </GridLayout>
      </StackLayout>
      <Label :text="t('stats.distribution')" class="h2" />
      <StackLayout v-if="v.distribution_status === 'ok' && v.distribution" class="card">
        <GridLayout v-for="d in v.distribution" :key="d.grade" columns="36, *, 40" marginBottom="6">
          <Label col="0" :text="d.grade" class="w7" :style="{ color: gc(d.grade) }" />
          <StackLayout col="1" height="10" borderRadius="5" class="track" verticalAlignment="center">
            <StackLayout height="10" borderRadius="5" horizontalAlignment="left" :width="`${(d.count / maxCount) * 100}%`" :backgroundColor="gc(d.grade)" />
          </StackLayout>
          <Label col="2" :text="String(d.count)" class="s num" textAlignment="right" />
        </GridLayout>
      </StackLayout>
      <Label v-else :text="t('stats.notYet')" class="card muted" />
    </template>
    <Label v-else :text="t('stats.noSection')" class="card muted" />
  </StackLayout>
  <Label v-else :text="t('stats.none')" class="card muted" />
</template>

<script setup lang="ts">
import { t, loc, termLabel } from '../lib/i18n';
import { ref, computed, watch } from 'nativescript-vue';
import Seg from './Seg.vue';
import { state } from '../lib/data';
import { fmt, gradeColor } from '../lib/format';
import { dark } from '../lib/theme';
const props = defineProps<{ code: string }>();
const c = computed(() => state.stats?.courses?.find((x: any) => x.course_code === props.code));
const sems = computed(() => c.value?.semesters || []);
const si = ref(0);
const sem = computed(() => sems.value[si.value] || {});
const view = ref('section_view');
watch(sem, s => { if (!s.section_view) view.value = 'course_view'; }, { immediate: true });
const v = computed(() => sem.value[view.value] || sem.value.course_view);
const maxCount = computed(() => Math.max(1, ...(v.value?.distribution || []).map((d: any) => d.count)));
const PAL: Record<string, [string, string]> = { ok: ['#1d7a45', '#5fd08f'], mid: ['#9a7200', '#f5c84a'], warn: ['#c25a00', '#ff9a45'], bad: ['#c42b31', '#ff6b70'], fg: ['#666666', '#a3a3a3'] };
const gc = (g: string) => PAL[gradeColor(g)][dark.value ? 1 : 0];
</script>

<style scoped>
.arrow { font-size: 28; text-align: center; color: var(--fg); }
.big { font-size: 20; font-family: "Onest-SemiBold"; color: var(--fg); }
.track { background-color: var(--sunken); }
</style>
