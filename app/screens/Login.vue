<template>
  <Page actionBarHidden="true" androidOverflowEdge="top" @loaded="onLoginLoaded">
    <GridLayout rows="auto, *">
      <StackLayout row="0" :height="sbH" backgroundColor="#111111" />
      <ScrollView row="1">
      <StackLayout>
        <StackLayout class="kovan-wrap">
          <StackLayout class="kovan" padding="20 20 28 20">
            <GridLayout columns="64, *">
              <GridLayout col="0" width="64" height="64" borderRadius="32" backgroundColor="#ffffff">
                <Image src="~/images/cankaya_logo.png" width="54" height="54" />
              </GridLayout>
              <StackLayout col="1" marginLeft="14" verticalAlignment="center">
                <Label :text="t('brand.line1')" class="brand" fontSize="20" />
                <Label :text="t('brand.line2')" class="brand2" fontSize="20" />
              </StackLayout>
            </GridLayout>
            <Label :text="t('login.title')" class="hello" marginTop="28" />
            <Label :text="t('login.subtitle')" class="date" textWrap="true" />
          </StackLayout>
        </StackLayout>

        <StackLayout padding="24 16">
          <Label :text="t('login.username')" class="s w6" marginBottom="6" />
          <TextField v-model="username" :hint="t('login.usernameHint')" keyboardType="number" autocorrect="false" autocapitalizationType="none" returnKeyType="next" class="field" @returnPress="focusPass" />
          <Label :text="t('login.password')" class="s w6" marginTop="16" marginBottom="6" />
          <TextField ref="pass" v-model="password" :hint="t('login.passwordHint')" secure="true" returnKeyType="go" class="field" @returnPress="go" />
          <Label v-if="error" :text="error" class="err" textWrap="true" marginTop="14" />
          <GridLayout marginTop="22" class="btn" @tap="go" :isEnabled="!busy">
            <Label v-if="!busy" :text="t('login.submit')" class="btnt" />
            <ActivityIndicator v-else busy="true" color="#111111" height="24" />
          </GridLayout>
          <GridLayout v-if="bioReady" marginTop="12" class="btn2" @tap="bioUnlock"><Label :text="t('login.biometric')" class="btnt2" /></GridLayout>
          <Label :text="i18n.lang === 'en' ? t('lang.tr') : t('lang.en')" class="lang" horizontalAlignment="center" marginTop="16" @tap="setLang(i18n.lang === 'en' ? 'tr' : 'en')" />
          <Label :text="t('login.note')" class="s" textWrap="true" marginTop="18" textAlignment="center" />
        </StackLayout>
      </StackLayout>
    </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t, i18n, setLang } from '../lib/i18n';
import { statusBarHeight, setStatusBar } from '../lib/theme';
import { ref, $navigateTo } from 'nativescript-vue';
const sbH = ref(statusBarHeight());
function onLoginLoaded() { sbH.value = statusBarHeight(); setStatusBar(true, '#111111'); tryBiometric(); }
import { passwordLogin, accessToken } from '../lib/auth';
import { setCreds } from '../lib/creds';
import { biometricAvailable, hasVault, vaultOpen, vaultSave, VaultError } from '../lib/vault';
import { refreshAll, loadCache, clearCache, resetState } from '../lib/data';
import Main from './Main.vue';
import { Dialogs } from '@nativescript/core';
import { settings, setSetting } from '../lib/settings';

const username = ref('');
const password = ref('');
const busy = ref(false);
const error = ref('');
const pass = ref<any>(null);

function focusPass() { pass.value?.nativeView?.focus(); }

// Biyometrik açıksa ve kasa doluysa: sistem penceresi kasayı açar; iptal/geri → bu form kalır.
const bioReady = ref(false);
let bioTried = false;
function tryBiometric() {
  bioReady.value = settings.biometric && hasVault() && loadCache();
  if (!bioReady.value || bioTried) return;
  bioTried = true;
  setTimeout(bioUnlock, 400); // ekran tam yüklenmeden çağrılırsa pencere sessizce açılmıyor
}
async function bioUnlock() {
  error.value = '';
  let login;
  try { login = await vaultOpen(); }
  catch (e: any) {
    if (e instanceof VaultError && e.kind === 'invalidated') { bioReady.value = false; error.value = t('bio.invalidated'); }
    else if (!(e instanceof VaultError && e.kind === 'cancel')) error.value = t('auth.failed');
    return;
  }
  setCreds(login);
  busy.value = true;
  try { await accessToken(); } // kasadaki bilgiyle giriş
  catch (e: any) { busy.value = false; error.value = e?.message || t('auth.failed'); return; } // ör. şifre değişmiş: formla girilir
  busy.value = false;
  refreshAll().catch(() => {});
  $navigateTo(Main, { clearHistory: true, animated: false });
}

async function go() {
  if (busy.value) return;
  error.value = '';
  if (!username.value.trim() || !password.value) { error.value = t('login.empty'); return; }
  busy.value = true;
  try {
    const login = { user: username.value.trim(), pass: password.value };
    await passwordLogin(login.user, login.pass);
    // Posta (IMAP/SMTP) ve 30 dk'da biten oturumun yenilenmesi için: yalnız bellekte.
    setCreds(login);
    password.value = '';
    clearCache(); resetState(); // şifreyle giriş: her şey sunucudan taze
    await refreshAll().catch(() => {});
    // İlk girişten sonra bir kez sorulur; cevap Ayarlar > Güvenlik'ten değiştirilebilir.
    // Biyometrik zaten açıksa (kasa silinmiş ya da şifre değişmiş) kasa yeniden doldurulur.
    let save = settings.biometric;
    if (!save && !settings.biometricAsked && biometricAvailable()) {
      save = await Dialogs.confirm({ title: t('bio.title'), message: t('bio.offer'), okButtonText: t('bio.enable'), cancelButtonText: t('common.notNow') });
      setSetting('biometricAsked', true);
    }
    if (save) {
      try { await vaultSave(login); setSetting('biometric', true); }
      catch { setSetting('biometric', false); }
    }
    $navigateTo(Main, { clearHistory: true, animated: false });
  } catch (e: any) {
    error.value = e?.message || t('auth.failed');
  } finally { busy.value = false; }
}
</script>

<style scoped>
.field { font-size: 16; padding: 12 14; border-width: 1; border-color: var(--line); border-radius: 12; background-color: var(--surface); color: var(--fg); placeholder-color: var(--faint); }
.btn { background-color: var(--acc); border-radius: 14; height: 52; }
.btnt { font-family: "Onest-SemiBold"; font-size: 16; color: var(--acc-ink); text-align: center; vertical-align: center; }
.err { color: var(--bad); font-size: 14; }
.btn2 { border-width: 1; border-color: var(--line); border-radius: 14; height: 50; background-color: var(--surface); }
.btnt2 { font-family: "Onest-SemiBold"; font-size: 15; color: var(--fg); text-align: center; vertical-align: center; }
.lang { font-size: 14; font-family: "Onest-Medium"; color: var(--acc-text); padding: 6 12; }
</style>
