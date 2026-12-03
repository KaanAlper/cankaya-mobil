<template>
  <Page actionBarHidden="true" @loaded="unlock">
    <GridLayout rows="*, auto, auto, *" class="kovan" borderRadius="0">
      <GridLayout row="1" width="96" height="96" borderRadius="48" backgroundColor="#ffffff" horizontalAlignment="center">
        <Image src="~/images/cankaya_logo.png" width="82" height="82" />
      </GridLayout>
      <StackLayout row="2" padding="24 32">
        <Label text="Kilitli" class="hello" textAlignment="center" />
        <Label text="Devam etmek için parmak izini ya da yüzünü doğrula." class="date" textAlignment="center" textWrap="true" />
        <GridLayout class="btn" marginTop="24" @tap="unlock"><Label text="Kilidi aç" class="btnt" /></GridLayout>
        <Label text="Şifreyle gir" class="date" textAlignment="center" marginTop="18" padding="8" @tap="toLogin" />
      </StackLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { $navigateTo } from 'nativescript-vue';
import { verifyBiometric } from '../lib/biometric';
import { signOut } from '../lib/auth';
import Main from './Main.vue';
import Login from './Login.vue';
let busy = false;
async function unlock() { if (busy) return; busy = true; const ok = await verifyBiometric(); busy = false; if (ok) $navigateTo(Main, { clearHistory: true, animated: false }); }
function toLogin() { signOut(); $navigateTo(Login, { clearHistory: true, animated: false }); }
</script>

<style scoped>
.btn { background-color: var(--acc); border-radius: 14; height: 52; }
.btnt { font-family: "Onest-SemiBold"; font-size: 16; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
