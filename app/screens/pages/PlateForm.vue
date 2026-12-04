<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('veh.plateTitle')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <Label :text="t('veh.plateWarn') + ' ' + t('veh.imageHint')" class="banner" textWrap="true" />
          <Label :text="t('veh.plate') + ' *'" class="s w6" marginBottom="6" />
          <TextField :text="f.plate" @textChange="e => (f.plate = String(e.value || '').toLocaleUpperCase('en-US'))" hint="06ABC123" :maxLength="20" autocapitalizationType="allCharacters" autocorrect="false" class="inp" :class="{ bad: err.plate }" />
          <Label v-if="err.plate" :text="err.plate" class="err" marginTop="4" />
          <StackLayout height="12" />
          <ImagePick :label="t('veh.carLicense')" v-model="file" :error="err.file" />
          <Label :text="t('veh.description') + ' *'" class="s w6" marginBottom="6" />
          <TextField v-model="f.description" :maxLength="250" class="inp" :class="{ bad: err.description }" />
          <Label :text="t('veh.descriptionHint')" class="s" textWrap="true" marginTop="4" />
          <Label v-if="err.description" :text="err.description" class="err" marginTop="4" />
          <GridLayout class="btn" marginTop="16" :opacity="saving ? 0.6 : 1" @tap="save"><Label :text="saving ? t('iban.saving') : t('common.save')" class="btnt" /></GridLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, reactive, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import ImagePick from '../../components/ImagePick.vue';
import { post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { plateErrors, plateBody, vehError } from '../../lib/vehicle';

const props = defineProps<{ onDone?: () => void }>();
const f = reactive({ plate: '', description: '' });
const file = ref<any>(null), saving = ref(false);
const err = reactive<Record<string, string>>({});
async function save() {
  if (saving.value) return;
  for (const k of Object.keys(err)) delete err[k];
  Object.assign(err, plateErrors(f, file.value)); if (Object.keys(err).length) return;
  saving.value = true;
  try {
    await post('vehicle/plates', plateBody(f, file.value.content));
    props.onDone?.();
    await Dialogs.alert({ title: t('hd.savedTitle'), message: t('veh.code.plate_created'), okButtonText: t('common.ok') });
    $navigateBack();
  } catch (e: any) { Dialogs.alert({ title: t('veh.err.plate'), message: vehError(e), okButtonText: t('common.ok') }); props.onDone?.(); }
  finally { saving.value = false; }
}
</script>

<style scoped>
.banner { background-color: var(--sunken); color: var(--warn); border-radius: 10; padding: 12 14; margin-bottom: 14; font-size: 14; }
.inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); border-width: 1; border-color: transparent; }
.inp.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
