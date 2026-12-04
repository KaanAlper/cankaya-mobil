<template>
  <!-- Görüntü alanı (portaldaki ImageField): JPG/PNG/WEBP seçilir, küçültülüp JPEG'e çevrilir, önizleme gösterilir. -->
  <StackLayout marginBottom="12">
    <Label :text="label + ' *'" class="s w6" marginBottom="6" />
    <GridLayout columns="64, *, auto" class="box" :class="{ bad: !!(error || own) }" @tap="pick">
      <GridLayout col="0" width="56" height="56" class="thumb">
        <Image v-if="preview" :src="preview" stretch="aspectFill" />
        <Icon v-else name="clip" :size="20" class="faint" horizontalAlignment="center" verticalAlignment="center" />
      </GridLayout>
      <StackLayout col="1" verticalAlignment="center" marginLeft="10">
        <Label :text="busy ? t('img.preparing') : modelValue ? modelValue.name : t('img.pick')" :class="modelValue ? 't' : 'faint'" textWrap="true" />
        <Label v-if="modelValue" :text="t('img.change')" class="s" />
      </StackLayout>
      <Label v-if="modelValue" col="2" text="✕" class="faint" padding="8" verticalAlignment="center" @tap="clear" />
    </GridLayout>
    <Label v-if="error || own" :text="own || error" class="err" textWrap="true" marginTop="4" />
  </StackLayout>
</template>

<script setup lang="ts">
import { ref, computed } from 'nativescript-vue';
import { ImageSource } from '@nativescript/core';
import Icon from './Icon.vue';
import { t } from '../lib/i18n';
import { pickDocument, readImageJpeg } from '../lib/filepick';

const props = defineProps<{ label: string; modelValue: { content: string; name: string } | null; error?: string }>();
const emit = defineEmits<{ 'update:modelValue': [v: { content: string; name: string } | null] }>();
const busy = ref(false), own = ref('');
const preview = computed(() => { try { return props.modelValue ? ImageSource.fromBase64Sync(props.modelValue.content) : null; } catch { return null; } });
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
async function pick() {
  if (busy.value) return;
  const f = await pickDocument(TYPES); if (!f) return;
  own.value = '';
  if (f.type && !TYPES.includes(f.type)) { own.value = t('img.type'); return; }
  if (f.size > 15 * 1024 * 1024) { own.value = t('img.tooLarge', { mb: 15 }); return; }
  busy.value = true;
  setTimeout(() => { // küçültme ekranı dondurmasın diye bir sonraki karede
    const content = readImageJpeg(f); busy.value = false;
    if (!content) { own.value = t('img.unreadable'); return; }
    emit('update:modelValue', { content, name: f.name });
  }, 30);
}
function clear() { own.value = ''; emit('update:modelValue', null); }
</script>

<style scoped>
.box { background-color: var(--sunken); border-radius: 10; padding: 8; border-width: 1; border-color: transparent; }
.box.bad { border-color: var(--bad); }
.thumb { background-color: var(--surface); border-radius: 8; }
.err { color: var(--bad); font-size: 13; }
</style>
