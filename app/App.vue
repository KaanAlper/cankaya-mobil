<template>
  <Frame>
    <Login />
  </Frame>
</template>

<script setup lang="ts">
import { ApplicationSettings, Utils } from '@nativescript/core';
import Login from './screens/Login.vue';
import { signOut } from './lib/auth';
import { vaultClear } from './lib/vault';
import { settings } from './lib/settings';
import { clearCache, dropStaleCache } from './lib/data';

// Açılışta her zaman giriş ekranı; oturum ve şifre bellekte başlamaz.
// Biyometrik açıksa giriş ekranı kasayı (lib/vault.ts) parmak izi/yüz ile açar; kapalıysa kasa da silinir.
signOut();
if (!settings.biometric) { vaultClear(); clearCache(); } // biyometrik yoksa cihazda öğrenci verisi bırakılmaz
// 1.1 ve öncesi şifreyi Hawk deposunda tutuyordu; Hawk'ın anahtarı da düz bir dosyadaydı (crypto.KEY_256).
// İkisi de boşaltılır. Önceki sürümlerin hassas sayfa önbellekleri (ücret, araç…) de silinir.
const ctx = Utils.android.getApplicationContext();
for (const name of ['Hawk2', 'crypto.KEY_256']) ctx.getSharedPreferences(name, 0).edit().clear().commit();
ApplicationSettings.remove('hawkCleared');
dropStaleCache();
</script>
