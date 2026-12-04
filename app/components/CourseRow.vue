<template>
  <!-- Bu dönemki ders: dokununca listenin içinde açılır (cankovan'daki gibi). Ağırlıklar sistemde yok: toplam puan ve yüzde gösterilmez. -->
  <StackLayout ref="root" class="cr" :class="{ last }">
    <GridLayout columns="auto, *, auto, 28" @tap="toggle" paddingTop="12" paddingBottom="12">
      <Label col="0" :text="` ${c.course_code} · ${c.section} `" class="chip" :style="{ backgroundColor: cc.bg, color: cc.ink }" verticalAlignment="top" marginTop="2" />
      <Label col="1" :text="loc(c, 'ad')" class="t" textWrap="true" marginLeft="10" />
      <!-- Harf notu yalnız girildiğinde; ağırlıklar sistemde olmadığından ara ortalama gösterilmez. -->
      <Label v-if="c.letter_grade" col="2" :text="c.letter_grade" class="grade" marginLeft="8" />
      <Icon col="3" :name="open ? 'down' : 'right'" :size="18" class="faint" />
    </GridLayout>
    <StackLayout v-if="open" paddingBottom="12">
      <GridLayout v-for="it in items" :key="it.key" columns="*, auto" class="it">
        <StackLayout col="0">
          <Label :text="it.label" class="t" fontFamily="Onest-Regular" />
          <Label v-if="it.avg != null" :text="t('course.classAvg', { avg: fmt0(it.avg) })" class="s num" />
        </StackLayout>
        <Label col="1" :text="it.score != null ? fmt0(it.score) : t('course.notAnnounced')" :class="it.score != null ? 'w6 num' : 'faint'" verticalAlignment="center" />
      </GridLayout>
      <GridLayout v-if="att" columns="*, auto" class="it">
        <Label col="0" :text="t('course.absence')" class="t" fontFamily="Onest-Regular" />
        <Label col="1" :text="t('course.absenceCount', { missed: att.not_attended, total: att.total })" class="w6 num" />
      </GridLayout>
      <StackLayout orientation="horizontal" class="ghost" marginTop="12" horizontalAlignment="left" @tap="openSheet('stats', { code: c.course_code })">
        <Label :text="t('course.stats')" class="w5" fontSize="14" />
      </StackLayout>
    </StackLayout>
  </StackLayout>
</template>

<script setup lang="ts">
import { t, loc } from '../lib/i18n';
import { computed, ref, watch } from 'nativescript-vue';
import Icon from './Icon.vue';
import { state } from '../lib/data';
import { fmt0, courseColors } from '../lib/format';
import { dark } from '../lib/theme';
import { ui, openSheet } from '../lib/nav';
const props = defineProps<{ c: any; last?: boolean }>();
const cc = computed(() => courseColors(props.c.course_code, dark.value));
const open = computed(() => ui.openCourse === props.c.course_code);
// Program'dan gelinince (ui.scrollCourse) bu satır ekranın üstüne yakın gelecek şekilde kaydırılır.
const root = ref<any>(null);
watch(() => ui.scrollCourse, code => {
  if (code !== props.c.course_code) return;
  setTimeout(() => {
    ui.scrollCourse = '';
    const v = root.value?.nativeView; let sv = v?.parent;
    while (sv && sv.constructor?.name !== 'ScrollView' && !sv.scrollToVerticalOffset) sv = sv.parent;
    if (!v || !sv) return;
    const y = v.getLocationRelativeTo(sv.content).y;
    sv.scrollToVerticalOffset(Math.max(0, Math.min(y - 12, sv.scrollableHeight)), true);
  }, 250); // sekme görünür olup satır açıldıktan sonra ölçülür
});
const toggle = () => (ui.openCourse = open.value ? '' : props.c.course_code);
// Web'deki sütunlar: Vize 1, Vize 2, Laboratuvar, Ödev, Ekstra, Final (API: md1, md2, lab, hw, ekstra, final).
const KEYS = ['md1', 'md2', 'lab', 'hw', 'ekstra', 'final'];
const items = computed(() => KEYS.map(k => ({ key: k, label: props.c[k]?.name || t(`course.item.${k}`), score: props.c[k]?.score, avg: props.c[k]?.class_avg })));
const att = computed(() => state.attendance?.courses?.find((a: any) => a.course_code === props.c.course_code && a.counts)?.counts);
</script>

<style scoped>
.cr { border-bottom-width: 1; border-color: var(--line); }
.cr.last { border-bottom-width: 0; }
.it { padding: 9 0 9 2; border-top-width: 1; border-color: var(--line); }
.ghost { border-width: 1; border-color: var(--line); border-radius: 10; padding: 9 14; background-color: var(--surface); }
</style>
