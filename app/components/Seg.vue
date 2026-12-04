<template>
  <!-- Segment: seçili kutu yeni seçeneğe kayar (200 ms). -->
  <GridLayout class="seg" :columns="options.map(() => '*').join(',')" @layoutChanged="place(false)">
    <StackLayout ref="thumb" class="thumb" col="0" />
    <!-- Dokunma alanı hücrenin tamamı (yalnız yazı değil). -->
    <GridLayout v-for="(o, i) in options" :key="o[0]" :col="i" @tap="pick(o[0])" accessibilityRole="tab" :accessibilityLabel="t(o[1])">
      <Label :text="t(o[1])" class="segl" :class="{ on: modelValue === o[0] }" />
    </GridLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'nativescript-vue';
import { t } from '../lib/i18n';
const props = defineProps<{ options: [string, string][]; modelValue: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void; (e: 'change', v: string, dir: number): void }>();
const thumb = ref<any>(null);

function place(animate = true) {
  const t = thumb.value?.nativeView; if (!t) return;
  const grid = t.parent; const n = props.options.length; const i = props.options.findIndex(o => o[0] === props.modelValue);
  const w = (grid.getActualSize().width - 6) / n;
  t.width = w;
  t.__a?.cancel?.();
  if (animate) { t.__a = t.createAnimation({ translate: { x: i * w, y: 0 }, duration: 180, curve: 'easeOut' }); t.__a.play().catch(() => {}); } else t.translateX = i * w;
}
function pick(v: string) {
  if (v === props.modelValue) return;
  const dir = props.options.findIndex(o => o[0] === v) > props.options.findIndex(o => o[0] === props.modelValue) ? 1 : -1;
  emit('update:modelValue', v); emit('change', v, dir);
}
watch(() => props.modelValue, () => nextTick(() => place(true)));
</script>

<style scoped>
.seg { background-color: var(--sunken); border-radius: 12; padding: 3; margin-bottom: 16; height: 46; }
.thumb { background-color: var(--thumb); border-radius: 9; horizontal-align: left; box-shadow: 0 1 3 rgba(0,0,0,0.15); }
.segl { text-align: center; vertical-align: center; font-family: "Onest-Medium"; font-size: 14; color: var(--muted); }
.segl.on { color: var(--fg); }
</style>
