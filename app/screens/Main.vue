<template>
  <Page actionBarHidden="true" androidOverflowEdge="top" @loaded="onPageLoaded" @navigatedTo="syncBar" @navigatingFrom="resetBar">
    <GridLayout rows="auto, *, auto">
      <StackLayout row="0" :height="sbH" :backgroundColor="tab === 'today' ? '#111111' : 'transparent'" />
      <!-- Sekmeler bir kez oluşur, visibility ile gizlenir (v-show bileşende çalışmıyor): kaydırma konumu korunur. -->
      <Today row="1" :visibility="tab === 'today' ? 'visible' : 'collapse'" />
      <Program row="1" :visibility="tab === 'prog' ? 'visible' : 'collapse'" />
      <Notes row="1" :visibility="tab === 'notes' ? 'visible' : 'collapse'" />
      <Mail row="1" :visibility="tab === 'mail' ? 'visible' : 'collapse'" />
      <More row="1" :visibility="tab === 'more' ? 'visible' : 'collapse'" />

      <GridLayout row="2" columns="*, *, *, *, *" class="tabbar">
        <StackLayout v-for="(tb, i) in TABS" :key="tb.id" :col="i" @tap="tab = tb.id" :accessibilityLabel="t(tb.label)" accessibilityRole="tab">
          <GridLayout class="tabic" :class="{ on: tab === tb.id }">
            <Icon :name="tb.icon" :size="21" :color="tab === tb.id ? accentInk() : dark ? '#a3a3a3' : '#666666'" />
          </GridLayout>
          <Label :text="t(tb.label)" class="tab" :class="{ on: tab === tb.id }" marginTop="3" />
        </StackLayout>
      </GridLayout>
      <!-- Alttan açılan pencere (İstatistik vb.): arka plan karartılır, geri tuşu ya da dokunuş kapatır. -->
      <GridLayout v-if="ui.sheet" rowSpan="3" rows="*, auto">
        <StackLayout ref="scrim" row="0" rowSpan="2" backgroundColor="#73000000" @tap="dismiss" @loaded="fadeIn" />
        <GridLayout ref="sheetV" row="1" class="sheet" rows="auto, *" @loaded="e => sheetIn(e.object)">
          <StackLayout row="0" @pan="e => sheetPan(e, sheetV?.nativeView, scrim?.nativeView, closeSheet)" @tap="dismiss" padding="12 0 14 0"><StackLayout class="grab" /></StackLayout>
          <ScrollView row="1"><StackLayout padding="0 16 24 16"><StatsSheet v-if="ui.sheet.kind === 'stats'" v-bind="ui.sheet.props" /></StackLayout></ScrollView>
        </GridLayout>
      </GridLayout>
      <PopHost row="1" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
import { t } from '../lib/i18n';
import { ui } from '../lib/nav';
import PopHost from '../components/PopHost.vue';
import Program from './Program.vue';
import Notes from './Notes.vue';
import More from './More.vue';
import StatsSheet from '../components/StatsSheet.vue';
import { applySettings, accentInk } from '../lib/settings';
import { closeSheet } from '../lib/nav';
import { onMounted } from 'nativescript-vue';
onMounted(() => setTimeout(applySettings, 0));
// Hatırlatmalar: veri, ayar ya da dil değişince baştan kurulur (kısa gecikmeyle tek sefer).
import { watch } from 'nativescript-vue';
import { state } from '../lib/data';
import { settings } from '../lib/settings';
import { i18n } from '../lib/i18n';
import { rescheduleNotifications } from '../lib/notify';
let rs: any;
const reschedule = () => { clearTimeout(rs); rs = setTimeout(rescheduleNotifications, 1500); };
onMounted(reschedule);
watch([() => state.exams, () => state.schedule, () => settings.notifExam, () => settings.notifClass, () => i18n.lang], reschedule);
// Pencere alttan kayarak açılır, arka plan yavaşça kararır.
import { ref as vref } from 'nativescript-vue';
import { sheetIn, sheetOut, sheetPan } from '../lib/sheet';
const sheetV = vref<any>(null), scrim = vref<any>(null);
const dismiss = () => sheetOut(sheetV.value?.nativeView, scrim.value?.nativeView, closeSheet);
function fadeIn(e: any) { const v = e.object; v.opacity = 0; v.animate({ opacity: 1, duration: 200 }); }
import Today from './Today.vue';
import Mail from './Mail.vue';
import Icon from '../components/Icon.vue';
import { dark, statusBarHeight, setStatusBar } from '../lib/theme';

const TABS = [
  { id: 'today', label: 'tabs.today', icon: 'today' },
  { id: 'prog', label: 'tabs.program', icon: 'clock' },
  { id: 'notes', label: 'tabs.notes', icon: 'book' },
  { id: 'mail', label: 'tabs.mail', icon: 'mail' },
  { id: 'more', label: 'tabs.more', icon: 'grid' },
];
const tab = computed({ get: () => ui.tab, set: v => (ui.tab = v) });
const sbH = vref(statusBarHeight());
function syncBar() {
  sbH.value = statusBarHeight();
  if (tab.value === 'today') setStatusBar(true, '#111111');
  else setStatusBar(dark.value, dark.value ? '#0b0b0b' : '#f4f4f2');
}
function resetBar() { setStatusBar(dark.value, dark.value ? '#0b0b0b' : '#f4f4f2'); }
function onPageLoaded() { applySettings(); syncBar(); }
watch([tab, dark], syncBar);
onMounted(() => setTimeout(syncBar, 0));
</script>

<style scoped>
</style>
