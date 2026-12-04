<template>
  <!-- Form seçim alanı: etiket, seçili değer (yoksa ipucu), aşağı ok; hata altında kırmızı. -->
  <StackLayout marginBottom="12">
    <Label :text="label" class="s w6" marginBottom="6" />
    <GridLayout columns="*, auto" class="sel" :class="{ bad: !!error }" :opacity="disabled ? 0.45 : 1" @tap="e => !disabled && emit('pick', e)">
      <Label col="0" :text="value || hint" :class="value ? 't' : 'faint'" textWrap="true" verticalAlignment="center" />
      <Icon col="1" name="down" :size="16" class="faint" verticalAlignment="center" marginLeft="8" />
    </GridLayout>
    <Label v-if="error" :text="error" class="err" textWrap="true" marginTop="4" />
  </StackLayout>
</template>
<script setup lang="ts">
import Icon from './Icon.vue';
defineProps<{ label: string; value?: string; hint: string; error?: string; disabled?: boolean }>();
const emit = defineEmits<{ pick: [e: any] }>();
</script>
<style scoped>
.sel { background-color: var(--sunken); border-radius: 10; padding: 12 12; border-width: 1; border-color: transparent; }
.sel.bad { border-color: var(--bad); }
.err { color: var(--bad); font-size: 13; }
</style>
