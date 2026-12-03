<template>
  <Label :text="glyph" class="icon" :style="{ fontSize: size }" />
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
// Lucide (ISC) ikon fontu; yalnız kullanılan ikonlar fonts/lucide.ttf'de var (alt küme).
const MAP: Record<string, number> = {
  today: 0xe2b9, clock: 0xe087, book: 0xe05f, mail: 0xe10f, grid: 0xe0ff,
  right: 0xe06f, left: 0xe06e, down: 0xe06d, menu: 0xe115, search: 0xe151, filter: 0xe29a,
  clip: 0xe12d, star: 0xe176, archive: 0xe041, trash: 0xe18e, unread: 0xe363, more: 0xe0b7,
  reply: 0xe22a, forward: 0xe229, pen: 0xe1f9, send: 0xe152, x: 0xe1b2, refresh: 0xe145,
  cap: 0xe234, settings: 0xe154, inbox: 0xe0f7, draft: 0xe320, calclock: 0xe304,
};
const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 22 });
const glyph = computed(() => String.fromCharCode(MAP[props.name] ?? 0x3f));
</script>

<style scoped>
.icon { font-family: "lucide"; text-align: center; }
</style>
