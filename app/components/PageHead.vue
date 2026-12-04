<template>
  <!-- İtilen sayfaların başlığı: geri + büyük başlık. -->
  <StackLayout padding="6 16 0 16">
    <StackLayout orientation="horizontal" @tap="$navigateBack()" padding="10 8 10 0" horizontalAlignment="left">
      <Icon name="left" :size="20" class="acct" />
      <Label :text="t('common.back')" class="acct w5" marginLeft="2" />
    </StackLayout>
    <Label :text="title" class="h1" textWrap="true" marginBottom="4" />
    <Label v-if="sub" :text="sub" class="s" marginBottom="12" />
    <StackLayout v-else height="12" />
  </StackLayout>
</template>
<script setup lang="ts">
import { t } from '../lib/i18n';
import Icon from './Icon.vue';
defineProps<{ title: string; sub?: string }>();
</script>
<style scoped>.acct { color: var(--acc-text); }</style>
