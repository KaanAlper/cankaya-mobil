<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="mode === 'ticket' ? t('hd.newTicket') : t('hd.newFeedback')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <ActivityIndicator v-if="!opt && busy" busy="true" marginTop="30" />
          <Label v-else-if="!opt" :text="t('common.loadFailed')" class="card muted" textWrap="true" @tap="loadOpt" />
          <template v-else-if="mode === 'ticket'">
            <SelectField :label="t('hd.f.category') + ' *'" :value="nameOf(opt.categories, f.category_id)" :hint="t('dm.select')" :error="err.category_id" @pick="e => pop(e, 'hd.f.category', opt.categories, 'category_id', () => (f.type_id = null))" />
            <SelectField :label="t('hd.f.type') + ' *'" :value="nameOf(types, f.type_id)" :hint="t('dm.select')" :error="err.type_id" :disabled="!f.category_id" @pick="e => pop(e, 'hd.f.type', types, 'type_id')" />
            <SelectField :label="t('hd.f.building') + ' *'" :value="nameOf(opt.buildings, f.building_id)" :hint="t('dm.select')" :error="err.building_id" @pick="() => page('hd.f.building', opt.buildings, 'building_id', () => (f.room_id = null))" />
            <SelectField :label="t('hd.f.room')" :value="f.room_id == null ? t('hd.f.other') : nameOf(rooms, f.room_id)" :hint="t('hd.f.other')" :error="err.room_id" :disabled="!f.building_id" @pick="() => page('hd.f.room', rooms, 'room_id', undefined, t('hd.f.other'))" />
          </template>
          <template v-else>
            <SelectField :label="t('hd.f.unit') + ' *'" :value="nameOf(opt.units, f.unit_id)" :hint="t('dm.select')" :error="err.unit_id" @pick="e => pop(e, 'hd.f.unit', opt.units, 'unit_id', () => (f.department_id = null))" />
            <SelectField :label="t('hd.f.department') + ' *'" :value="nameOf(depts, f.department_id)" :hint="t('dm.select')" :error="err.department_id" :disabled="!f.unit_id" @pick="e => pop(e, 'hd.f.department', depts, 'department_id')" />
            <SelectField :label="t('hd.f.kind') + ' *'" :value="nameOf(KINDS, f.kind)" :hint="t('dm.select')" :error="err.kind" @pick="e => pop(e, 'hd.f.kind', KINDS, 'kind')" />
          </template>
          <template v-if="opt">
            <Label :text="t('hd.f.subject') + ' *'" class="s w6" marginBottom="6" />
            <TextField v-model="f.subject" :maxLength="200" class="inp" :class="{ bad: err.subject }" />
            <Label v-if="err.subject" :text="err.subject" class="err" marginTop="4" />
            <Label :text="(mode === 'ticket' ? t('hd.f.message') : t('hd.f.feedbackMessage')) + ' *'" class="s w6" marginTop="12" marginBottom="6" />
            <TextView v-model="f.message" :maxLength="4000" class="inp" minHeight="140" :class="{ bad: err.message }" />
            <Label v-if="err.message" :text="err.message" class="err" marginTop="4" />
            <Label v-if="mode === 'ticket'" :text="t('hd.f.note')" class="s" textWrap="true" marginTop="10" />
            <GridLayout class="btn" marginTop="16" :opacity="saving ? 0.6 : 1" @tap="save"><Label :text="saving ? t('iban.saving') : t('common.save')" class="btnt" /></GridLayout>
          </template>
        </StackLayout>
      </ScrollView>
      <PopHost row="0" rowSpan="2" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki HelpDeskView formları (lt / at doğrulamaları birebir):
// POST helpdesk/tickets { category_id, type_id, building_id, room_id, subject, message }
// POST helpdesk/feedback { unit_id, department_id, kind, subject, message }
import { ref, reactive, computed, onMounted, $navigateTo, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import SelectField from '../../components/SelectField.vue';
import PopHost from '../../components/PopHost.vue';
import PickerPage from './PickerPage.vue';
import { api, post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { openPopover } from '../../lib/nav';
import { hdError } from '../../lib/helpdesk';

const props = defineProps<{ mode: 'ticket' | 'feedback'; onDone?: () => void }>();
const KINDS = computed(() => [{ id: 0, name: t('hd.kind.suggestion') }, { id: 1, name: t('hd.kind.request') }, { id: 2, name: t('hd.kind.complaint') }]);
const opt = ref<any>(null), busy = ref(false), saving = ref(false);
const f = reactive<any>({ category_id: null, type_id: null, building_id: null, room_id: null, unit_id: null, department_id: null, kind: 0, subject: '', message: '' });
const err = reactive<Record<string, string>>({});
const types = computed(() => (opt.value?.types || []).filter((x: any) => x.category_id === f.category_id));
const rooms = computed(() => (opt.value?.rooms || []).filter((x: any) => x.building_id === f.building_id));
const depts = computed(() => (opt.value?.departments || []).filter((x: any) => x.unit_id === f.unit_id));
const nameOf = (list: any, id: any) => ((list?.value ?? list) || []).find((x: any) => x.id === id)?.name || '';

async function loadOpt() { busy.value = true; try { opt.value = await api('helpdesk/options', true, false); f.building_id = opt.value?.default_building_id ?? null; } catch {} finally { busy.value = false; } }
function set(key: string, v: any, after?: () => void) { f[key] = v; delete err[key]; after?.(); }
// Kısa liste: açılır kutu; uzun liste (bina, oda): aramalı sayfa.
function pop(e: any, title: string, list: any, key: string, after?: () => void) {
  const items = (list?.value ?? list) || [];
  openPopover(e.object, t(title), items.map((x: any) => ({ text: x.name, checked: () => f[key] === x.id, run: () => set(key, x.id, after) })));
}
const page = (title: string, list: any, key: string, after?: () => void, none?: string) =>
  $navigateTo(PickerPage, { props: { title: t(title), items: (list?.value ?? list) || [], selected: f[key], none, onPick: (id: any) => set(key, id, after) } });

const clean1 = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim();
const cleanN = (s: string) => String(s ?? '').replace(/\r\n?/g, '\n').trim();
function validate() {
  for (const k of Object.keys(err)) delete err[k];
  const o = opt.value || {};
  if (props.mode === 'ticket') {
    if (!(o.categories || []).some((x: any) => x.id === f.category_id)) err.category_id = t('hd.v.category');
    if (!types.value.some((x: any) => x.id === f.type_id)) err.type_id = t('hd.v.type');
    if (!(o.buildings || []).some((x: any) => x.id === f.building_id)) err.building_id = t('hd.v.building');
    if (f.room_id !== null && !rooms.value.some((x: any) => x.id === f.room_id)) err.room_id = t('hd.v.room');
  } else {
    if (!(o.units || []).some((x: any) => x.id === f.unit_id)) err.unit_id = t('hd.v.unit');
    if (!depts.value.some((x: any) => x.id === f.department_id)) err.department_id = t('hd.v.department');
    if (![0, 1, 2].includes(f.kind)) err.kind = t('hd.v.kind');
  }
  const sub = clean1(f.subject), msg = cleanN(f.message);
  if (sub.length < 3) err.subject = t('hd.v.min', { n: 3 }); else if (sub.length > 200) err.subject = t('hd.v.max', { n: 200 });
  if (msg.length < 10) err.message = t('hd.v.min', { n: 10 }); else if (msg.length > 4000) err.message = t('hd.v.max', { n: 4000 });
  return { ok: !Object.keys(err).length, sub, msg };
}
async function save() {
  if (saving.value) return;
  const v = validate(); if (!v.ok) return;
  saving.value = true;
  try {
    if (props.mode === 'ticket') {
      const r = await post('helpdesk/tickets', { category_id: f.category_id, type_id: f.type_id, building_id: f.building_id, room_id: f.room_id, subject: v.sub, message: v.msg });
      await Dialogs.alert({ title: t('hd.savedTitle'), message: t('hd.created') + (r?.trackid ? ' ' + t('hd.trackid', { id: r.trackid }) : ''), okButtonText: t('common.ok') });
    } else {
      await post('helpdesk/feedback', { unit_id: f.unit_id, department_id: f.department_id, kind: f.kind, subject: v.sub, message: v.msg });
      await Dialogs.alert({ title: t('hd.savedTitle'), message: t('hd.feedbackCreated'), okButtonText: t('common.ok') });
    }
    props.onDone?.(); $navigateBack();
  } catch (e: any) {
    Dialogs.alert({ title: props.mode === 'ticket' ? t('hd.err.ticketTitle') : t('hd.err.feedbackTitle'), message: hdError(e), okButtonText: t('common.ok') });
  } finally { saving.value = false; }
}
onMounted(loadOpt);
</script>

<style scoped>
.inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); border-width: 1; border-color: transparent; }
.inp.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
