<template>
  <Page actionBarHidden="true">
    <StackLayout>
      <PageHead :title="title" />
      <Label text="Eklenecek" class="card muted" margin="0 16" />
    </StackLayout>
  </Page>
</template>
<script setup lang="ts">
import PageHead from '../../components/PageHead.vue';
defineProps<{ title: string }>();
</script>
