<template>
  <Page actionBarHidden="true" @loaded="applySettings">
    <GridLayout rows="*, auto">
      <!-- Sekmeler bir kez oluşur, visibility ile gizlenir (v-show bileşende çalışmıyor): kaydırma konumu korunur. -->
      <Today row="0" :visibility="tab === 'today' ? 'visible' : 'collapse'" />
      <Program row="0" :visibility="tab === 'prog' ? 'visible' : 'collapse'" />
      <Notes row="0" :visibility="tab === 'notes' ? 'visible' : 'collapse'" />
      <Mail row="0" :visibility="tab === 'mail' ? 'visible' : 'collapse'" />
      <More row="0" :visibility="tab === 'more' ? 'visible' : 'collapse'" />

      <GridLayout row="1" columns="*, *, *, *, *" class="tabbar">
        <StackLayout v-for="(t, i) in TABS" :key="t.id" :col="i" @tap="tab = t.id" :accessibilityLabel="t.label" accessibilityRole="tab">
          <GridLayout class="tabic" :class="{ on: tab === t.id }">
            <Icon :name="t.icon" :size="21" :color="tab === t.id ? '#111111' : dark ? '#a3a3a3' : '#666666'" />
          </GridLayout>
          <Label :text="t.label" class="tab" :class="{ on: tab === t.id }" marginTop="3" />
        </StackLayout>
      </GridLayout>
      <!-- Alttan açılan pencere (İstatistik vb.): arka plan karartılır, geri tuşu ya da dokunuş kapatır. -->
      <GridLayout v-if="ui.sheet" rowSpan="2" rows="*, auto">
        <StackLayout ref="scrim" row="0" rowSpan="2" backgroundColor="#73000000" @tap="dismiss" @loaded="fadeIn" />
        <GridLayout ref="sheetV" row="1" class="sheet" rows="auto, *" @loaded="e => sheetIn(e.object)">
          <StackLayout row="0" @pan="e => sheetPan(e, sheetV?.nativeView, scrim?.nativeView, closeSheet)" @tap="dismiss" padding="12 0 14 0"><StackLayout class="grab" /></StackLayout>
          <ScrollView row="1"><StackLayout padding="0 16 24 16"><StatsSheet v-if="ui.sheet.kind === 'stats'" v-bind="ui.sheet.props" /></StackLayout></ScrollView>
        </GridLayout>
      </GridLayout>
      <Label v-if="ui.toast" row="0" :text="ui.toast" class="toast" verticalAlignment="bottom" horizontalAlignment="center" textWrap="true" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
import { ui } from '../lib/nav';
import Program from './Program.vue';
import Notes from './Notes.vue';
import More from './More.vue';
import StatsSheet from '../components/StatsSheet.vue';
import { applySettings } from '../lib/settings';
import { closeSheet } from '../lib/nav';
import { onMounted } from 'nativescript-vue';
onMounted(() => setTimeout(applySettings, 0));
// Pencere alttan kayarak açılır, arka plan yavaşça kararır.
import { ref as vref } from 'nativescript-vue';
import { sheetIn, sheetOut, sheetPan } from '../lib/sheet';
const sheetV = vref<any>(null), scrim = vref<any>(null);
const dismiss = () => sheetOut(sheetV.value?.nativeView, scrim.value?.nativeView, closeSheet);
function fadeIn(e: any) { const v = e.object; v.opacity = 0; v.animate({ opacity: 1, duration: 200 }); }
import Today from './Today.vue';
import Mail from './Mail.vue';
import Icon from '../components/Icon.vue';
import { dark } from '../lib/theme';

const TABS = [
  { id: 'today', label: 'Bugün', icon: 'today' },
  { id: 'prog', label: 'Program', icon: 'clock' },
  { id: 'notes', label: 'Notlar', icon: 'book' },
  { id: 'mail', label: 'Posta', icon: 'mail' },
  { id: 'more', label: 'Diğer', icon: 'grid' },
];
const tab = computed({ get: () => ui.tab, set: v => (ui.tab = v) });
</script>
