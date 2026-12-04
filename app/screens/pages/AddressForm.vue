<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('addr.title')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <Label :text="t('addr.note')" class="s" textWrap="true" marginBottom="14" />
          <Label :text="t('addr.address') + ' *'" class="s w6" marginBottom="6" />
          <TextView v-model="f.address" :maxLength="250" minHeight="90" class="inp" :class="{ bad: err.address }" />
          <Label v-if="err.address" :text="err.address" class="err" textWrap="true" marginTop="4" />
          <StackLayout height="12" />
          <SelectField :label="t('addr.province') + ' *'" :value="nameOf(provinces, f.province)" :hint="t('dm.select')" :error="err.province" @pick="pickProvince" />
          <SelectField :label="t('addr.district') + ' *'" :value="nameOf(districts, f.district)" :hint="t('dm.select')" :error="err.district" :disabled="f.province == null" @pick="pickDistrict" />
          <Label :text="t('addr.postal')" class="s w6" marginBottom="6" />
          <TextField :text="f.postal_code" @textChange="e => (f.postal_code = String(e.value || '').replace(/\D/g, '').slice(0, 5))" keyboardType="number" class="inp" :class="{ bad: err.postal_code }" />
          <Label v-if="err.postal_code" :text="err.postal_code" class="err" marginTop="4" />
          <StackLayout height="12" />
          <Label :text="t('addr.mobile')" class="s w6" marginBottom="6" />
          <TextField :text="f.mobile_phone" @textChange="e => (f.mobile_phone = phoneFmt(e.value))" hint="(5__) ___ __ __" keyboardType="phone" class="inp" :class="{ bad: err.mobile_phone }" />
          <Label v-if="err.mobile_phone" :text="err.mobile_phone" class="err" marginTop="4" />
          <StackLayout height="12" />
          <template v-for="k in ['email1', 'email2']" :key="k">
            <Label :text="t('addr.' + k)" class="s w6" marginBottom="6" />
            <TextField v-model="f[k]" keyboardType="email" autocapitalizationType="none" autocorrect="false" :maxLength="50" class="inp" :class="{ bad: err[k] }" />
            <Label v-if="err[k]" :text="err[k]" class="err" marginTop="4" />
            <StackLayout height="12" />
          </template>
          <Label v-if="loadErr" :text="loadErr" class="err" textWrap="true" />
          <GridLayout class="btn" marginTop="6" :opacity="saving ? 0.6 : 1" @tap="save"><Label :text="saving ? t('iban.saving') : t('common.save')" class="btnt" /></GridLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki ContactAddressForm: GET personal-info/places → { provinces: [{ code, name, districts: [{ code, name }] }] };
// POST personal-info/contact-address { address, province, district, postal_code, mobile_phone, email1, email2 }.
import { ref, reactive, computed, onMounted, $navigateTo, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import SelectField from '../../components/SelectField.vue';
import PickerPage from './PickerPage.vue';
import { api, post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { phoneFmt, districtsOf, addressErrors, addressBody, addressError } from '../../lib/personal';

const props = defineProps<{ onDone?: () => void }>();
const f = reactive<any>({ address: '', province: null, district: null, postal_code: '', mobile_phone: '', email1: '', email2: '' });
const err = reactive<Record<string, string>>({});
const provinces = ref<any[]>([]), saving = ref(false), loadErr = ref('');
const districts = computed(() => districtsOf(provinces.value, f.province));
const nameOf = (list: any[], code: any) => (list || []).find((x: any) => x.code === code)?.name || '';
const toItems = (list: any[]) => list.map((x: any) => ({ id: x.code, name: x.name }));
const pickProvince = () => $navigateTo(PickerPage, { props: { title: t('addr.province'), items: toItems(provinces.value), selected: f.province, onPick: (v: any) => { f.province = v; f.district = null; delete err.province; } } });
const pickDistrict = () => $navigateTo(PickerPage, { props: { title: t('addr.district'), items: toItems(districts.value), selected: f.district, onPick: (v: any) => { f.district = v; delete err.district; } } });
onMounted(async () => { try { provinces.value = (await api('personal-info/places', true, false))?.provinces || []; } catch { loadErr.value = t('addr.placesFailed'); } });
async function save() {
  if (saving.value) return;
  for (const k of Object.keys(err)) delete err[k];
  Object.assign(err, addressErrors(f, provinces.value)); if (Object.keys(err).length) return;
  saving.value = true;
  try { await post('personal-info/contact-address', addressBody(f)); props.onDone?.(); await Dialogs.alert({ title: t('hd.savedTitle'), message: t('addr.saved'), okButtonText: t('common.ok') }); $navigateBack(); }
  catch (e: any) { Dialogs.alert({ title: t('addr.errTitle'), message: addressError(e), okButtonText: t('common.ok') }); }
  finally { saving.value = false; }
}
</script>

<style scoped>
.inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); border-width: 1; border-color: transparent; }
.inp.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
