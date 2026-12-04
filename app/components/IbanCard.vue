<template>
  <StackLayout>
    <Label :text="t('iban.title')" class="h2" />
    <StackLayout class="card">
      <Label :text="IBAN_TEXT.info" class="s" textWrap="true" />
      <GridLayout columns="*, auto" marginTop="12">
        <Label col="0" :text="current?.masked || IBAN_TEXT.none" class="t num" textWrap="true" />
        <Label v-if="current?.date" col="1" :text="t('iban.savedOn', { date: date(current.date) })" class="s" verticalAlignment="center" />
      </GridLayout>
      <TextField v-model="iban" hint="TR00 0000 0000 0000 0000 0000 00" class="inp" autocapitalizationType="allCharacters" autocorrect="false" maxLength="32" @textChange="onType" marginTop="14" />
      <GridLayout columns="auto, *" marginTop="12" @tap="confirmed = !confirmed">
        <Label col="0" class="box" :class="{ on: confirmed }" :text="confirmed ? '✓' : ''" />
        <Label col="1" :text="IBAN_TEXT.confirm" class="s" textWrap="true" marginLeft="10" verticalAlignment="center" />
      </GridLayout>
      <Label v-if="msg" :text="msg" :class="ok ? 'okm' : 'err'" textWrap="true" marginTop="10" />
      <GridLayout class="btn" marginTop="14" :opacity="busy ? 0.6 : 1" @tap="save"><Label :text="busy ? t('iban.saving') : t('iban.save')" class="btnt" /></GridLayout>
      <Label v-if="current?.masked" :text="IBAN_TEXT.replaceNote" class="s" textWrap="true" marginTop="8" />
    </StackLayout>
  </StackLayout>
</template>

<script setup lang="ts">
import { t } from '../lib/i18n';
import { ref } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import { IBAN_TEXT, formatIban, ibanError, saveIban } from '../lib/iban';

defineProps<{ current: { masked: string; date?: string } | null }>();
const emit = defineEmits<{ saved: [] }>();
const iban = ref(''), confirmed = ref(false), msg = ref(''), ok = ref(false), busy = ref(false);
const date = (s: string) => `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}`;
function onType(e: any) { const f = formatIban(e.value); if (f !== e.value) { iban.value = f; } msg.value = ''; }
async function save() {
  if (busy.value) return;
  msg.value = ibanError(iban.value, confirmed.value); ok.value = false;
  if (msg.value) return;
  if (!(await Dialogs.confirm({ title: t('iban.save'), message: `${iban.value}\n\n${IBAN_TEXT.replaceNote}`, okButtonText: t('common.save'), cancelButtonText: t('common.cancel') }))) return;
  busy.value = true;
  try { await saveIban(iban.value); iban.value = ''; confirmed.value = false; ok.value = true; msg.value = IBAN_TEXT.saved; emit('saved'); }
  catch (e: any) { msg.value = e.message; }
  finally { busy.value = false; }
}
</script>

<style scoped>
.inp { background-color: var(--sunken); border-radius: 10; padding: 12 14; font-size: 16; color: var(--fg); placeholder-color: var(--faint); }
.box { width: 22; height: 22; border-radius: 5; border-width: 1.5; border-color: var(--faint); text-align: center; font-size: 14; color: var(--acc-ink); }
.box.on { background-color: var(--acc); border-color: var(--acc); }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
.err { color: var(--bad); font-size: 13; }
.okm { color: var(--ok); font-size: 13; }
</style>
