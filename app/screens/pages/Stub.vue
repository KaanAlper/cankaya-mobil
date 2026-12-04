<template>
  <Page actionBarHidden="true">
    <StackLayout>
      <PageHead :title="title" />
      <Label :text="t('common.comingSoon')" class="card muted" margin="0 16" />
    </StackLayout>
  </Page>
</template>
<script setup lang="ts">
import { t } from '../../lib/i18n';
import PageHead from '../../components/PageHead.vue';
defineProps<{ title: string }>();
</script>
