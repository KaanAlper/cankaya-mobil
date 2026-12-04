<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('veh.stickerTitle')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <Label :text="t('veh.personal')" class="h2" marginTop="0" />
          <StackLayout class="list">
            <GridLayout v-for="(r, i) in personal" :key="r[0]" columns="*, auto" class="row" :class="{ last: i === personal.length - 1 }">
              <Label col="0" :text="t(r[0])" class="s" verticalAlignment="center" /><Label col="1" :text="r[1]" class="t num" textWrap="true" maxWidth="220" textAlignment="right" marginLeft="12" />
            </GridLayout>
          </StackLayout>
          <StackLayout height="12" />
          <template v-for="fl in FIELDS1" :key="fl[0]">
            <Label :text="t(fl[1]) + ' *'" class="s w6" marginBottom="6" />
            <TextField v-if="fl[0] === 'phone'" :text="f.phone" @textChange="e => (f.phone = phoneFormat(e.value))" hint="(5__) ___ __ __" keyboardType="phone" :maxLength="15" class="inp" :class="{ bad: err.phone }" />
            <TextField v-else v-model="f[fl[0]]" :maxLength="fl[2]" :keyboardType="fl[0] === 'email' ? 'email' : undefined" autocorrect="false" class="inp" :class="{ bad: err[fl[0]] }" />
            <Label v-if="err[fl[0]]" :text="err[fl[0]]" class="err" textWrap="true" marginTop="4" />
            <StackLayout height="12" />
          </template>

          <Label :text="t('veh.vehicle')" class="h2" marginTop="0" />
          <Label :text="t('veh.plate') + ' *'" class="s w6" marginBottom="6" />
          <TextField :text="f.plate" @textChange="e => (f.plate = String(e.value || '').toLocaleUpperCase('en-US'))" hint="06ABC123" :maxLength="20" autocapitalizationType="allCharacters" autocorrect="false" class="inp" :class="{ bad: err.plate }" />
          <Label v-if="err.plate" :text="err.plate" class="err" marginTop="4" />
          <StackLayout height="12" />
          <template v-for="fl in FIELDS2" :key="fl[0]">
            <Label :text="t(fl[1]) + ' *'" class="s w6" marginBottom="6" />
            <TextField v-model="f[fl[0]]" :maxLength="fl[2]" class="inp" :class="{ bad: err[fl[0]] }" />
            <Label v-if="err[fl[0]]" :text="err[fl[0]]" class="err" textWrap="true" marginTop="4" />
            <StackLayout height="12" />
          </template>
          <SelectField :label="t('veh.closeness') + ' *'" :value="t(`veh.rel.${REL[f.closeness]}`)" :hint="t('dm.select')" :error="err.closeness" @pick="pickRel" />

          <Label :text="t('veh.documents')" class="h2" marginTop="0" />
          <Label :text="t('veh.imageHint')" class="s" textWrap="true" marginBottom="10" />
          <ImagePick v-for="dc in DOCS" :key="dc.key" :label="t(dc.label)" v-model="files[dc.key]" :error="err[dc.key]" />

          <Label :text="t('veh.kvkkInfo')" class="s" textWrap="true" />
          <GridLayout columns="auto, *, auto" marginTop="12" class="commit" :class="{ bad: err.commitment }" @tap="openCommit">
            <Label col="0" class="box" :class="{ on: f.commitment }" :text="f.commitment ? '✓' : ''" />
            <Label col="1" :text="t('veh.commitment') + ' *'" class="t" marginLeft="10" verticalAlignment="center" />
            <Label col="2" :text="t('veh.read')" class="link" verticalAlignment="center" />
          </GridLayout>
          <Label v-if="err.commitment" :text="err.commitment" class="err" textWrap="true" marginTop="4" />

          <GridLayout class="btn" marginTop="18" :opacity="saving ? 0.6 : 1" @tap="save"><Label :text="saving ? t('iban.saving') : t('common.save')" class="btnt" /></GridLayout>
        </StackLayout>
      </ScrollView>
      <PopHost row="0" rowSpan="2" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, $navigateTo, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import SelectField from '../../components/SelectField.vue';
import ImagePick from '../../components/ImagePick.vue';
import PopHost from '../../components/PopHost.vue';
import CommitmentPage from './CommitmentPage.vue';
import { post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { openPopover } from '../../lib/nav';
import { CLOSENESS, DOCS, phoneFormat, stickerErrors, stickerBody, vehError, commitIntro } from '../../lib/vehicle';

const props = defineProps<{ status: any; onDone?: () => void }>();
const st = props.status?.student || {};
const REL: Record<string, string> = { Kendisi: 'self', Anne: 'mother', Baba: 'father', Kardeş: 'sibling', Eş: 'spouse' };
const FIELDS1: [string, string, number][] = [['phone', 'veh.phone', 15], ['email', 'veh.email', 50], ['license_no', 'veh.licenseNo', 20], ['license_place', 'veh.licensePlace', 50]];
const FIELDS2: [string, string, number][] = [['brand_model', 'veh.brandModel', 50], ['color', 'veh.color', 30], ['registered_name', 'veh.registeredName', 100]];
// Başlangıç değerleri portaldaki Oe ile aynı.
const f = reactive<any>({ phone: phoneFormat(st.mobile || ''), email: st.email || '', license_no: '', license_place: '', plate: props.status?.approved_plate || '', brand_model: '', color: '', registered_name: st.name || '', closeness: 'Kendisi', commitment: false });
const files = reactive<Record<string, any>>({ driving_license: null, identity: null, car_license: null });
const err = reactive<Record<string, string>>({});
const saving = ref(false);
const personal = computed(() => [['dm.studentNo', st.no], ['dm.name', st.name], ['veh.faculty', st.faculty], ['dm.department', st.department], ['veh.className', st.class_name], ['veh.tc', st.tc_masked]].map(([k, v]) => [k, v == null || String(v).trim() === '' ? '—' : String(v)]));
const pickRel = (e: any) => openPopover(e.object, t('veh.closeness'), CLOSENESS.map(c => ({ text: t(`veh.rel.${REL[c]}`), checked: () => f.closeness === c, run: () => { f.closeness = c; delete err.closeness; } })));
const openCommit = () => $navigateTo(CommitmentPage, { props: { intro: commitIntro(st.faculty, st.department, st.name), onResult: (ok: boolean) => { f.commitment = ok; if (ok) delete err.commitment; else err.commitment = t('veh.v.commitmentRejected'); } } });
async function save() {
  if (saving.value) return;
  for (const k of Object.keys(err)) delete err[k];
  const e = stickerErrors(f, files); Object.assign(err, e);
  const keys = Object.keys(e);
  if (keys.length === 1 && keys[0] === 'commitment') return openCommit(); // portaldaki gibi: yalnız taahhüt eksikse metni aç
  if (keys.length) return Dialogs.alert({ title: t('dm.invalidTitle'), message: t('hd.err.invalid'), okButtonText: t('common.ok') });
  saving.value = true;
  try {
    await post('vehicle/stickers', stickerBody(f, files));
    props.onDone?.();
    await Dialogs.alert({ title: t('veh.stickerOkTitle'), message: t('veh.code.sticker_created') + '\n\n' + t('veh.printNote'), okButtonText: t('common.ok') });
    $navigateBack();
  } catch (x: any) { props.onDone?.(); Dialogs.alert({ title: t('veh.err.sticker'), message: vehError(x), okButtonText: t('common.ok') }); }
  finally { saving.value = false; }
}
</script>

<style scoped>
.inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); border-width: 1; border-color: transparent; }
.inp.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
.commit { background-color: var(--sunken); border-radius: 10; padding: 12; border-width: 1; border-color: transparent; }
.commit.bad { border-color: var(--bad); }
.box { width: 22; height: 22; border-radius: 5; border-width: 1.5; border-color: var(--faint); text-align: center; font-size: 14; color: var(--acc-ink); }
.box.on { background-color: var(--acc); border-color: var(--acc); }
.link { color: var(--acc-text); font-family: "Onest-Medium"; font-size: 14; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
