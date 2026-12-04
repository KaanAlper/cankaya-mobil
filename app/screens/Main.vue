<template>
  <Page actionBarHidden="true" @loaded="applySettings">
    <GridLayout rows="*, auto" @loaded="e => { setPopRoot(e.object); }" @layoutChanged="e => (popRootH = e.object.getActualSize().height)">
      <!-- Sekmeler bir kez oluşur, visibility ile gizlenir (v-show bileşende çalışmıyor): kaydırma konumu korunur. -->
      <Today row="0" :visibility="tab === 'today' ? 'visible' : 'collapse'" />
      <Program row="0" :visibility="tab === 'prog' ? 'visible' : 'collapse'" />
      <Notes row="0" :visibility="tab === 'notes' ? 'visible' : 'collapse'" />
      <Mail row="0" :visibility="tab === 'mail' ? 'visible' : 'collapse'" />
      <More row="0" :visibility="tab === 'more' ? 'visible' : 'collapse'" />

      <GridLayout row="1" columns="*, *, *, *, *" class="tabbar">
        <StackLayout v-for="(tb, i) in TABS" :key="tb.id" :col="i" @tap="tab = tb.id" :accessibilityLabel="t(tb.label)" accessibilityRole="tab">
          <GridLayout class="tabic" :class="{ on: tab === tb.id }">
            <Icon :name="tb.icon" :size="21" :color="tab === tb.id ? accentInk() : dark ? '#a3a3a3' : '#666666'" />
          </GridLayout>
          <Label :text="t(tb.label)" class="tab" :class="{ on: tab === tb.id }" marginTop="3" />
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
      <!-- Satırın altında açılan liste (openPopover): dışına dokununca ya da geri tuşuyla kapanır. -->
      <GridLayout v-if="pop.open" row="0">
        <StackLayout @tap="closePopover" />
        <StackLayout class="pop" :horizontalAlignment="pop.right ? 'right' : 'left'" :verticalAlignment="pop.above ? 'bottom' : 'top'"
          :marginLeft="pop.right ? 16 : pop.x" :marginRight="16" :marginTop="pop.above ? 0 : pop.top" :marginBottom="pop.above ? popRootH - pop.anchorY + 6 : 0" @loaded="popIn">
          <Label :text="pop.title" class="s w6" padding="12 16 6 16" />
          <ScrollView :maxHeight="Math.max(120, pop.maxH - 50)">
            <StackLayout padding="0 0 8 0">
              <template v-for="(it, i) in pop.items" :key="i">
                <Label v-if="typeof it === 'string'" :text="it" class="popi" textWrap="true" />
                <GridLayout v-else columns="32, auto, auto" class="popa" @tap="() => { if (!it.keep) closePopover(); it.run(); }">
                  <Icon v-if="it.icon" col="0" :name="it.icon" :size="18" :color="it.danger ? '#e5484d' : undefined" />
                  <Label col="1" :text="it.text" class="popi" padding="0" :color="it.danger ? '#e5484d' : undefined" />
                  <Label v-if="it.checked" col="2" :text="it.checked() ? '✓' : ''" class="popc" />
                </GridLayout>
              </template>
            </StackLayout>
          </ScrollView>
        </StackLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
import { t } from '../lib/i18n';
import { ui, pop, closePopover, setPopRoot } from '../lib/nav';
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
const popRootH = vref(0);
function popIn(e: any) { const v = e.object; v.opacity = 0; v.scaleX = 0.94; v.scaleY = 0.94; v.originX = pop.right ? 1 : 0; v.originY = pop.above ? 1 : 0; v.animate({ opacity: 1, scale: { x: 1, y: 1 }, duration: 140, curve: 'easeOut' }); }
function fadeIn(e: any) { const v = e.object; v.opacity = 0; v.animate({ opacity: 1, duration: 200 }); }
import Today from './Today.vue';
import Mail from './Mail.vue';
import Icon from '../components/Icon.vue';
import { dark } from '../lib/theme';

const TABS = [
  { id: 'today', label: 'tabs.today', icon: 'today' },
  { id: 'prog', label: 'tabs.program', icon: 'clock' },
  { id: 'notes', label: 'tabs.notes', icon: 'book' },
  { id: 'mail', label: 'tabs.mail', icon: 'mail' },
  { id: 'more', label: 'tabs.more', icon: 'grid' },
];
const tab = computed({ get: () => ui.tab, set: v => (ui.tab = v) });
</script>

<style scoped>
.pop { background-color: var(--surface); border-radius: 12; border-width: 1; border-color: var(--edge); min-width: 160; box-shadow: 0 4 14 rgba(0,0,0,0.3); }
.popi { font-size: 15; padding: 9 16; color: var(--fg); }
.popa { padding: 12 16; }
.popc { font-size: 17; font-family: "Onest-SemiBold"; color: var(--acc-text); width: 24; text-align: right; margin-left: 12; }
</style>
