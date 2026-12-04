<template>
  <Frame>
    <Login />
  </Frame>
</template>

<script setup lang="ts">
import { ApplicationSettings } from '@nativescript/core';
import Login from './screens/Login.vue';
import { signOut } from './lib/auth';
import { vaultClear } from './lib/vault';
import { settings } from './lib/settings';
import { clearCache } from './lib/data';

// Açılışta her zaman giriş ekranı; oturum ve şifre bellekte başlamaz.
// Biyometrik açıksa giriş ekranı kasayı (lib/vault.ts) parmak izi/yüz ile açar; kapalıysa kasa da silinir.
signOut();
if (!settings.biometric) { vaultClear(); clearCache(); } // biyometrik yoksa cihazda öğrenci verisi bırakılmaz
// 1.1 ve öncesi şifreyi Hawk deposunda (secure-storage) tutuyordu: bir kez silinir.
if (!ApplicationSettings.getBoolean('hawkCleared', false)) {
  try { new (require('@nativescript/secure-storage').SecureStorage)().removeAllSync(); } catch {}
  ApplicationSettings.setBoolean('hawkCleared', true);
}
</script>
