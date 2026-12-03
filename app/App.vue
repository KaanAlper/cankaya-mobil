<template>
  <Frame>
    <Main v-if="start === 'main'" />
    <Login v-else />
  </Frame>
</template>

<script setup lang="ts">
import Main from './screens/Main.vue';
import Login from './screens/Login.vue';
import { hasSession } from './lib/auth';
import { loadCache, refreshAll } from './lib/data';

// Oturum ve cihazda veri varsa doğrudan ana ekran; veriler arkada tazelenir.
const start = hasSession() && loadCache() ? 'main' : 'login';
if (start === 'main') refreshAll().catch(() => {});
</script>
