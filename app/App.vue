<template>
  <Frame>
    <Login />
  </Frame>
</template>

<script setup lang="ts">
import Login from './screens/Login.vue';
import { signOut } from './lib/auth';
import { clearMailCreds } from './lib/mail';
import { settings } from './lib/settings';

// Açılışta her zaman giriş ekranı. Biyometrik açıksa oturum saklı kalır ve giriş ekranı
// parmak izi/yüz penceresini kendisi açar; kapalıysa önceki oturum ve posta şifresi silinir.
if (!settings.biometric) { signOut(); clearMailCreds(); }
</script>
