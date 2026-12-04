<template>
  <!-- Tarih + saat: Android'in kendi tarih ve saat (24 saat) pencereleri. Değer "YYYY-MM-DDTHH:MM" (portaldaki DateTimeField). -->
  <StackLayout marginBottom="12">
    <Label v-if="label" :text="label" class="s w6" marginBottom="6" />
    <GridLayout columns="*, auto" class="sel" :class="{ bad: !!error }" @tap="open">
      <Label col="0" :text="modelValue ? shown : t('ev.pickDate')" :class="modelValue ? 't num' : 'faint'" verticalAlignment="center" />
      <Icon col="1" name="calclock" :size="18" class="faint" verticalAlignment="center" />
    </GridLayout>
    <Label v-if="error" :text="error" class="err" textWrap="true" marginTop="4" />
  </StackLayout>
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
import { Application } from '@nativescript/core';
import Icon from './Icon.vue';
import { t } from '../lib/i18n';
import { dt } from '../lib/events';
const props = defineProps<{ label?: string; modelValue: string; error?: string }>();
const emit = defineEmits<{ 'update:modelValue': [v: string] }>();
const shown = computed(() => dt(props.modelValue));
const p2 = (n: number) => String(n).padStart(2, '0');
function open() {
  const AN = (globalThis as any).android; const act = Application.android.foregroundActivity || Application.android.startActivity;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(props.modelValue || '');
  const now = new Date();
  const y = m ? +m[1] : now.getFullYear(), mo = m ? +m[2] - 1 : now.getMonth(), d = m ? +m[3] : now.getDate();
  const h = m ? +m[4] : 10, mi = m ? +m[5] : 0;
  const dateCb = new AN.app.DatePickerDialog.OnDateSetListener({ onDateSet(_v: any, yy: number, mm: number, dd: number) {
    const timeCb = new AN.app.TimePickerDialog.OnTimeSetListener({ onTimeSet(_t: any, hh: number, mn: number) {
      const r = Math.min(55, Math.round(mn / 5) * 5); // portaldaki gibi 5 dakikalık adım
      emit('update:modelValue', `${yy}-${p2(mm + 1)}-${p2(dd)}T${p2(hh)}:${p2(r)}`);
    } });
    new AN.app.TimePickerDialog(act, timeCb, h, mi, true).show();
  } });
  new AN.app.DatePickerDialog(act, dateCb, y, mo, d).show();
}
</script>

<style scoped>
.sel { background-color: var(--sunken); border-radius: 10; padding: 12; border-width: 1; border-color: transparent; }
.sel.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
</style>
