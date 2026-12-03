<template>
  <Frame>
    <Lock v-if="start === 'lock'" />
    <Login v-else />
  </Frame>
</template>

<script setup lang="ts">
import Lock from './screens/Lock.vue';
import Login from './screens/Login.vue';
import { hasSession, signOut } from './lib/auth';
import { loadCache, refreshAll } from './lib/data';
import { clearMailCreds } from './lib/mail';
import { settings } from './lib/settings';

// "Beni hatırla" yok: her açılışta şifre istenir. Tek istisna biyometrik giriş (açıksa kilit ekranı).
// Biyometrik kapalıysa önceki oturum ve posta şifresi açılışta silinir.
let start: 'lock' | 'login' = 'login';
if (settings.biometric && hasSession() && loadCache()) { start = 'lock'; refreshAll().catch(() => {}); }
else { signOut(); clearMailCreds(); }
</script>
