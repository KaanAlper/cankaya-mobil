<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, auto, *">
      <PageHead row="0" :title="t('calendar.title')" />
      <StackLayout row="1" padding="0 16"><Seg :options="state.calendar.semesters.map((s: any, i: number) => [String(i), termLabel(s.label).replace(' Dönemi', '').replace(' Semester', '')])" v-model="si" @change="(v, d) => { slideIn(list?.nativeView, d); scrollNearest(); }" /></StackLayout>
      <ScrollView row="2" ref="sv">
        <StackLayout ref="list" padding="0 16 24 16">
          <StackLayout class="list">
            <GridLayout v-for="(it, i) in items" :key="it.name + it.start" :ref="el => it._near && (near = el)" columns="60, *" class="row" :class="{ last: i === items.length - 1 }" :opacity="(it.end || it.start) < t ? 0.5 : 1">
              <Label col="0" :text="dShort(it.start)" class="time num" />
              <StackLayout col="1">
                <Label :text="it.name" class="t" textWrap="true" />
                <Label :text="(it.end && it.end !== it.start ? `${dLong(it.start)} – ${dLong(it.end)}` : dLong(it.start)) + ((it.end || it.start) >= td ? ' · ' + rel(it.start) : '')" class="s num" />
              </StackLayout>
            </GridLayout>
          </StackLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t, termLabel } from '../../lib/i18n';
import { ref, computed, onMounted } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import Seg from '../../components/Seg.vue';
import { state } from '../../lib/data';
import { dShort, dLong, rel, today } from '../../lib/format';
import { slideIn } from '../../lib/slide';

const td = today();
const si = ref(String(Math.max(0, state.calendar.semesters.findIndex((s: any) => s.current))));
const sv = ref<any>(null), list = ref<any>(null);
let near: any = null;
const items = computed(() => {
  near = null; let marked = false;
  return (state.calendar.semesters[+si.value]?.items || []).map((i: any) => {
    const up = (i.end || i.start) >= td; const m = up && !marked; if (m) marked = true;
    return { ...i, _near: m };
  });
});
// En yakın tarih ekranın ortasına yumuşakça kayar.
function scrollNearest() {
  setTimeout(() => {
    const s = sv.value?.nativeView, n = near?.nativeView || near; if (!s || !n?.getLocationRelativeTo) return;
    const y = n.getLocationRelativeTo(list.value.nativeView).y - (s.getActualSize().height / 2) + n.getActualSize().height / 2;
    s.scrollToVerticalOffset(Math.max(0, y), true);
  }, 350);
}
onMounted(scrollNearest);
</script>
