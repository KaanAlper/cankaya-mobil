<template>
  <Page actionBarHidden="true">
    <ScrollView>
      <StackLayout padding="0 0 24 0">
        <PageHead :title="t('settings.title')" />
        <StackLayout padding="0 16">
          <Label :text="t('settings.theme')" class="h2" marginTop="0" />
          <Seg :options="[['system', 'settings.themeSystem'], ['light', 'settings.themeLight'], ['dark', 'settings.themeDark']]" :modelValue="settings.theme" @update:modelValue="v => setSetting('theme', v)" />
          <Label :text="t('settings.accent')" class="h2" marginTop="4" />
          <GridLayout class="card" columns="*, *, *, *, *">
            <StackLayout v-for="(a, i) in ACCENTS" :key="a.id" :col="i" @tap="setSetting('accent', a.id)" :accessibilityLabel="t(`accent.${a.id}`)">
              <GridLayout width="44" height="44" borderRadius="22" :borderWidth="settings.accent === a.id ? 3 : 0" borderColor="#888888" padding="4">
                <StackLayout borderRadius="16" :backgroundColor="a.acc" />
              </GridLayout>
              <Label :text="t(`accent.${a.id}`)" class="s" textAlignment="center" marginTop="6" :class="{ w6: settings.accent === a.id }" />
            </StackLayout>
          </GridLayout>
          <Label :text="t('settings.security')" class="h2" />
          <StackLayout class="list">
            <GridLayout columns="*, auto" class="row last">
              <StackLayout col="0"><Label :text="t('bio.title')" class="t" /><Label :text="bioOk ? t('settings.bioOn') : t('settings.bioUnavailable')" class="s" textWrap="true" /></StackLayout>
              <Switch col="1" :checked="settings.biometric" :isEnabled="bioOk" @checkedChange="toggleBio" />
            </GridLayout>
          </StackLayout>
          <Label :text="t('settings.notifications')" class="h2" />
          <StackLayout class="list">
            <GridLayout v-for="(n, i) in NOTIFS" :key="n[0]" columns="*, auto" class="row" :class="{ last: i === NOTIFS.length - 1 }">
              <StackLayout col="0"><Label :text="t(n[1])" class="t" /><Label :text="t(n[2])" class="s" textWrap="true" /></StackLayout>
              <Switch col="1" :checked="(settings as any)[n[0]]" @checkedChange="e => setSetting(n[0] as any, e.value)" />
            </GridLayout>
          </StackLayout>
          <Label :text="t('settings.language')" class="h2" />
          <Seg :options="[['tr', 'lang.tr'], ['en', 'lang.en']]" :modelValue="i18n.lang" @update:modelValue="v => setLang(v)" />
          <Label :text="t('settings.version')" class="s" textAlignment="center" marginTop="28" />
        </StackLayout>
      </StackLayout>
    </ScrollView>
  </Page>
</template>
<script setup lang="ts">
import { t, i18n, setLang } from '../../lib/i18n';
import PageHead from '../../components/PageHead.vue';
import Seg from '../../components/Seg.vue';
import { settings, setSetting, ACCENTS } from '../../lib/settings';
import { ref } from 'nativescript-vue';
import { biometricAvailable, vaultSave, vaultClear } from '../../lib/vault';
import { getCreds } from '../../lib/creds';
const bioOk = ref(biometricAvailable());
// Açarken giriş bilgisi parmak izi/yüz doğrulamasıyla kasaya şifrelenir; kapatınca kasa ve anahtar silinir.
async function toggleBio(e: any) {
  if (e.value === settings.biometric) return;
  if (!e.value) { vaultClear(); setSetting('biometric', false); return; }
  const c = getCreds();
  try { if (!c) throw 0; await vaultSave(c); setSetting('biometric', true); }
  catch { e.object.checked = false; }
}
const NOTIFS = [['notifExam', 'settings.notif.exam', 'settings.notif.examDesc'], ['notifClass', 'settings.notif.class', 'settings.notif.classDesc'], ['notifMail', 'settings.notif.mail', 'settings.notif.mailDesc']];
</script>
