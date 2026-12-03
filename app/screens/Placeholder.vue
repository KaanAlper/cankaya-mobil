<template>
  <StackLayout padding="16">
    <Label :text="title" class="h1" marginTop="12" />
    <Label text="Eklenecek" class="card muted" marginTop="16" />
  </StackLayout>
</template>

<script setup lang="ts">
defineProps<{ title: string }>();
</script>
