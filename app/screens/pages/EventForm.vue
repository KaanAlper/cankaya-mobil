<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('ev.form.' + kind)" />
      <ScrollView row="1" ref="sv">
        <StackLayout padding="0 16 32 16">
          <!-- Topluluk(lar) -->
          <SelectField v-if="has('clubs')" :label="t(kind === 'evaluation' ? 'ev.f.evalClubs' : kind === 'tour' ? 'ev.f.club' : 'ev.f.requestClubs') + ' *'" :value="f.clubs.join(', ')" :hint="t('ev.searchClub')" :error="err.clubs" @pick="pickClubs" />
          <SelectField v-if="kind === 'stand'" :label="t('ev.f.club') + ' *'" :value="f.club" :hint="t('dm.select')" :error="err.club" @pick="pickClub" />

          <!-- Online mı? -->
          <template v-if="kind === 'request' || kind === 'evaluation'">
            <Label :text="t('ev.f.isOnline') + ' *'" class="s w6" marginBottom="6" />
            <GridLayout columns="*, *" marginBottom="12">
              <Label col="0" :text="t('dm.yes')" class="evf-choice" :class="{ 'evf-on': f.is_online }" marginRight="5" @tap="setOnline(true)" />
              <Label col="1" :text="t('dm.no')" class="evf-choice" :class="{ 'evf-on': !f.is_online }" marginLeft="5" @tap="setOnline(false)" />
            </GridLayout>
          </template>

          <SelectField v-if="kind === 'request'" :label="t('ev.f.place') + ' *'" :value="placeName" :hint="t('dm.select')" :error="err.place_id" @pick="pickPlace" />
          <template v-if="kind === 'request' || kind === 'evaluation'">
            <SelectField :label="t('ev.f.quality') + ' *'" :value="nameOf(o.qualities, f.quality_id)" :hint="t('dm.select')" :error="err.quality_id" @pick="e => popList(e, 'ev.f.quality', o.qualities, 'quality_id')" />
            <Field v-if="f.quality_id === OQ" k="other_quality" label="ev.f.otherQuality" />
            <SelectField :label="t('ev.f.type') + ' *'" :value="nameOf(o.types, f.type_id)" :hint="t('dm.select')" :error="err.type_id" @pick="e => popList(e, 'ev.f.type', o.types, 'type_id')" />
            <template v-if="kind === 'request' && f.type_id === LT">
              <SelectField :label="t('ev.f.lectureSemester') + ' *'" :value="f.lecture_semester ? t('ev.sem.' + f.lecture_semester) : ''" :hint="t('dm.select')" :error="err.lecture_semester" @pick="pickSemester" />
              <Field k="lecture_name" label="ev.f.lectureName" req />
              <Field k="lecture_time" label="ev.f.lectureTime" />
            </template>
            <Field v-if="f.type_id === OT" k="other_type" label="ev.f.otherType" />
          </template>

          <!-- Tarihler -->
          <template v-if="kind === 'request' || kind === 'stand'">
            <DateTimeField :label="t('ev.f.start') + ' *'" v-model="f.start" :error="err.start" />
            <DateTimeField :label="t('ev.f.end') + ' *'" v-model="f.end" :error="err.end" />
          </template>

          <template v-if="kind === 'request' || kind === 'evaluation'">
            <Field k="name" label="ev.f.name" req />
            <Field k="subject" label="ev.f.subject" req />
          </template>
          <template v-if="kind === 'evaluation'">
            <DateTimeField :label="t('ev.f.eventDate') + ' *'" v-model="f.event_date" :error="err.event_date" />
            <Field k="speakers" label="ev.f.speakers" req />
            <Field k="aim" label="ev.f.aim" req />
            <Field k="info" label="ev.f.info" req multi />
            <Field k="participant_count" label="ev.f.participantCount" req number />
          </template>

          <template v-if="kind === 'request'">
            <Field k="speakers" label="ev.f.speakers" />
            <Label :text="t('ev.f.participants') + ' *'" class="s w6" marginBottom="6" />
            <GridLayout columns="*, *">
              <Field col="0" k="participants_university" label="ev.f.inUni" number marginRight="5" />
              <Field col="1" k="participants_other" label="ev.f.outUni" number marginLeft="5" />
            </GridLayout>
            <Field k="note" label="ev.f.note" multi />
            <SelectField :label="t('ev.f.equipments')" :value="f.equipments.join(', ')" :hint="t('dm.select')" @pick="() => pickMulti('ev.f.equipments', o.equipments, 'equipments')" />
            <Field k="other_equipment" label="ev.f.otherEquipment" />
            <Label :text="t('ev.otherServices')" class="h2" marginTop="4" />
            <Field k="plate_count" label="ev.f.plateCount" number />
            <Field k="plate_persons" label="ev.f.platePersons" />
            <Field k="banner_count" label="ev.f.banner" number />
            <Check k="cancel_info_approval" label="ev.approve.cancel" />
            <Check k="end_info_approval" label="ev.approve.end" />
          </template>
          <Check v-if="kind === 'evaluation'" k="realized_info_approval" label="ev.approve.realized" />

          <template v-if="kind === 'cancel'">
            <Field k="event_name" label="ev.f.name" req />
            <DateTimeField :label="t('ev.f.eventDate') + ' *'" v-model="f.event_date" :error="err.event_date" />
            <Field k="organizer" label="ev.f.organizer" req />
            <Field k="notice" label="ev.f.notice" req multi />
          </template>

          <template v-if="kind === 'stand'">
            <Field k="place" label="ev.f.standPlace" req />
            <SelectField :label="t('ev.f.reason') + ' *'" :value="f.reason ? t('ev.reason.' + REASON_KEY[f.reason]) : ''" :hint="t('dm.select')" :error="err.reason" @pick="pickReason" />
            <Field v-if="f.reason === 'Diğer'" k="other_reason" label="ev.f.otherReason" />
            <Field k="explanation" label="ev.f.explanation" req multi />
            <SelectField :label="t('ev.f.standEquipments')" :value="f.equipments.join(', ')" :hint="t('dm.select')" @pick="() => pickMulti('ev.f.standEquipments', o.stand_equipments, 'equipments')" />
            <Field k="other_equipment" label="ev.f.otherEquipment" />
            <Field k="officials" label="ev.f.officials" req />
            <Field k="contact" label="ev.f.contact" req />
          </template>

          <template v-if="kind === 'tour'">
            <Field k="place" label="ev.f.tourPlace" req />
            <DateTimeField :label="t('ev.f.tourDate') + ' *'" v-model="f.tour_date" :error="err.tour_date" />
            <Field k="transportation" label="ev.f.transportation" req multi />
            <Field k="requests" label="ev.f.requests" req multi />
            <Field k="staff" label="ev.f.staff" req />
          </template>

          <GridLayout class="evf-btn" marginTop="16" :opacity="saving ? 0.6 : 1" @tap="save"><Label :text="saving ? t('iban.saving') : t('common.save')" class="evf-btnt" /></GridLayout>
        </StackLayout>
      </ScrollView>
      <PopHost row="0" rowSpan="2" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, h, defineComponent, $navigateTo, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import SelectField from '../../components/SelectField.vue';
import DateTimeField from '../../components/DateTimeField.vue';
import PopHost from '../../components/PopHost.vue';
import PickerPage from './PickerPage.vue';
import { post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { openPopover } from '../../lib/nav';
import { initial, body, errors, evError, EP, Kind, STAND_REASONS, SEMESTERS } from '../../lib/events';

const props = defineProps<{ kind: Kind; options: any; onDone?: () => void }>();
const o = props.options || {};
const OQ = o.other_quality_id ?? 6, LT = o.lecture_type_id ?? 11, OT = o.other_type_id ?? 12, ONLINE = o.online_place_id ?? 0;
const REASON_KEY: Record<string, string> = { 'Tanıtım': 'promo', 'Üye Kaydı': 'members', 'Diğer': 'other' };
const f = reactive<any>(initial(props.kind));
const err = reactive<Record<string, string>>({});
const saving = ref(false), sv = ref<any>(null);
const has = (k: string) => k in f && Array.isArray(f[k]) && k === 'clubs';
const nameOf = (list: any[], id: any) => (list || []).find((x: any) => x.id === id)?.name || '';
// Salonlar: çevrimiçi değilse "Online" salonu listede yok (portaldaki Xn).
const places = computed(() => (o.places || []).filter((p: any) => f.is_online || p.id !== ONLINE));
const placeName = computed(() => { const p = (o.places || []).find((x: any) => x.id === f.place_id); return p ? p.name + (p.capacity ? ` (${p.capacity})` : '') : ''; });
const set = (k: string, v: any) => { f[k] = v; delete err[k]; };
function setOnline(v: boolean) { set('is_online', v); if (!v && f.place_id === ONLINE) f.place_id = null; }
function popList(e: any, title: string, list: any[], key: string) { openPopover(e.object, t(title), (list || []).map((x: any) => ({ text: x.name, checked: () => f[key] === x.id, run: () => set(key, x.id) }))); }
const pickPlace = () => $navigateTo(PickerPage, { props: { title: t('ev.f.place'), items: places.value.map((p: any) => ({ id: p.id, name: p.name + (p.capacity ? ` (${p.capacity})` : '') })), selected: f.place_id, onPick: (id: any) => set('place_id', id) } });
const pickSemester = (e: any) => openPopover(e.object, t('ev.f.lectureSemester'), SEMESTERS.map(s => ({ text: t('ev.sem.' + s), checked: () => f.lecture_semester === s, run: () => set('lecture_semester', s) })));
const pickReason = (e: any) => openPopover(e.object, t('ev.f.reason'), STAND_REASONS.map(r => ({ text: t('ev.reason.' + REASON_KEY[r]), checked: () => f.reason === r, run: () => set('reason', r) })));
const clubItems = () => (o.clubs || []).map((c: string) => ({ id: c, name: c }));
const pickClubs = () => $navigateTo(PickerPage, { props: { title: t('ev.f.requestClubs'), items: clubItems(), selected: f.clubs, multi: true, onPick: (v: string[]) => set('clubs', v) } });
const pickClub = () => $navigateTo(PickerPage, { props: { title: t('ev.f.club'), items: clubItems(), selected: f.club, onPick: (v: string) => set('club', v) } });
const pickMulti = (title: string, list: any[], key: string) => $navigateTo(PickerPage, { props: { title: t(title), items: (list || []).map((x: any) => ({ id: String(x.name).trim(), name: String(x.name).trim() })), selected: f[key], multi: true, onPick: (v: string[]) => set(key, v) } });

// Küçük yardımcı bileşenler: metin alanı ve onay kutusu (hata satırıyla).
const Field = defineComponent({ props: { k: String, label: String, req: Boolean, multi: Boolean, number: Boolean }, setup(p) {
  return () => h('StackLayout', { marginBottom: 12 }, [
    h('Label', { text: t(p.label!) + (p.req ? ' *' : ''), class: 's w6', marginBottom: 6, textWrap: true }),
    h(p.multi ? 'TextView' : 'TextField', { text: f[p.k!], class: ['evf-inp', err[p.k!] ? 'evf-bad' : ''], keyboardType: p.number ? 'number' : undefined, minHeight: p.multi ? 100 : undefined, onTextChange: (e: any) => set(p.k!, e.value) }),
    err[p.k!] ? h('Label', { text: err[p.k!], class: 'evf-err', textWrap: true, marginTop: 4 }) : null,
  ]);
} });
const Check = defineComponent({ props: { k: String, label: String }, setup(p) {
  return () => h('StackLayout', { marginBottom: 10 }, [
    h('GridLayout', { columns: 'auto, *', class: ['evf-commit', err[p.k!] ? 'evf-bad' : ''], onTap: () => set(p.k!, !f[p.k!]) }, [
      h('Label', { col: 0, class: ['evf-box', f[p.k!] ? 'evf-on' : ''], text: f[p.k!] ? '✓' : '' }),
      h('Label', { col: 1, text: t(p.label!) + ' *', class: 't', fontFamily: 'Onest-Regular', textWrap: true, marginLeft: 10 }),
    ]),
    err[p.k!] ? h('Label', { text: err[p.k!], class: 'evf-err', marginTop: 4 }) : null,
  ]);
} });

async function save() {
  if (saving.value) return;
  for (const k of Object.keys(err)) delete err[k];
  const b = body(props.kind, f, o)!;
  const e = errors(props.kind, b, o); Object.assign(err, e);
  if (Object.keys(e).length) { Dialogs.alert({ title: t('dm.invalidTitle'), message: t('ev.checkFields'), okButtonText: t('common.ok') }); sv.value?.nativeView?.scrollToVerticalOffset(0, true); return; }
  saving.value = true;
  try { await post(EP[props.kind].create, b); props.onDone?.(); await Dialogs.alert({ title: t('hd.savedTitle'), message: t('ev.saved'), okButtonText: t('common.ok') }); $navigateBack(); }
  catch (x: any) { Dialogs.alert({ title: t('dm.errTitle'), message: evError(x), okButtonText: t('common.ok') }); }
  finally { saving.value = false; }
}
</script>

<style>
/* Render fonksiyonlu yardımcı bileşenler kapsamlı stili almaz: genel ve evf- önekli. */
.evf-inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); border-width: 1; border-color: transparent; }
.evf-inp.evf-bad, .evf-commit.evf-bad { border-color: var(--bad); }
.evf-err { color: var(--bad); font-size: 13; }
.evf-choice { text-align: center; padding: 12 0; border-radius: 10; border-width: 1; border-color: var(--line); background-color: var(--surface); color: var(--fg); font-size: 15; }
.evf-choice.evf-on { background-color: var(--acc); border-color: var(--acc); color: var(--acc-ink); font-family: "Onest-SemiBold"; }
.evf-commit { background-color: var(--sunken); border-radius: 10; padding: 12; border-width: 1; border-color: transparent; }
.evf-box { width: 22; height: 22; border-radius: 5; border-width: 1.5; border-color: var(--faint); text-align: center; font-size: 14; color: var(--acc-ink); }
.evf-box.evf-on { background-color: var(--acc); border-color: var(--acc); }
.evf-btn { background-color: var(--acc); border-radius: 12; height: 48; }
.evf-btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
