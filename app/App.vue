<template>
  <Frame>
    <Main v-if="start === 'main'" />
    <Lock v-else-if="start === 'lock'" />
    <Login v-else />
  </Frame>
</template>

<script setup lang="ts">
import Main from './screens/Main.vue';
import Lock from './screens/Lock.vue';
import Login from './screens/Login.vue';
import { hasSession } from './lib/auth';
import { loadCache, refreshAll } from './lib/data';
import { settings } from './lib/settings';

// Oturum ve cihazda veri varsa ana ekran (biyometrik açıksa önce kilit); veriler arkada tazelenir.
const ok = hasSession() && loadCache();
const start = !ok ? 'login' : settings.biometric ? 'lock' : 'main';
if (ok) refreshAll().catch(() => {});
</script>
