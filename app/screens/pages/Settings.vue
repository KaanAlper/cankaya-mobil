<template>
  <Page actionBarHidden="true">
    <ScrollView>
      <StackLayout padding="0 0 24 0">
        <PageHead title="Ayarlar" />
        <StackLayout padding="0 16">
          <Label text="Tema" class="h2" marginTop="0" />
          <Seg :options="[['system', 'Sistem'], ['light', 'Açık'], ['dark', 'Koyu']]" :modelValue="settings.theme" @update:modelValue="v => setSetting('theme', v)" />
          <Label text="Vurgu rengi" class="h2" marginTop="4" />
          <GridLayout class="card" columns="*, *, *, *, *">
            <StackLayout v-for="(a, i) in ACCENTS" :key="a.id" :col="i" @tap="setSetting('accent', a.id)" :accessibilityLabel="a.name">
              <GridLayout width="44" height="44" borderRadius="22" :borderWidth="settings.accent === a.id ? 3 : 0" borderColor="#888888" padding="4">
                <StackLayout borderRadius="16" :backgroundColor="a.acc" />
              </GridLayout>
              <Label :text="a.name" class="s" textAlignment="center" marginTop="6" :class="{ w6: settings.accent === a.id }" />
            </StackLayout>
          </GridLayout>
          <Label text="Güvenlik" class="h2" />
          <StackLayout class="list">
            <GridLayout columns="*, auto" class="row last">
              <StackLayout col="0"><Label text="Biyometrik giriş" class="t" /><Label :text="bioOk ? 'Uygulama açılırken parmak izi ya da yüz doğrulaması' : 'Bu cihazda parmak izi ya da yüz tanıma ayarlı değil'" class="s" textWrap="true" /></StackLayout>
              <Switch col="1" :checked="settings.biometric" :isEnabled="bioOk" @checkedChange="toggleBio" />
            </GridLayout>
          </StackLayout>
          <Label text="Bildirimler" class="h2" />
          <StackLayout class="list">
            <GridLayout v-for="(n, i) in NOTIFS" :key="n[0]" columns="*, auto" class="row" :class="{ last: i === NOTIFS.length - 1 }">
              <StackLayout col="0"><Label :text="n[1]" class="t" /><Label :text="n[2]" class="s" textWrap="true" /></StackLayout>
              <Switch col="1" :checked="(settings as any)[n[0]]" @checkedChange="e => setSetting(n[0] as any, e.value)" />
            </GridLayout>
          </StackLayout>
          <Label text="Dil" class="h2" />
          <Label text="Türkçe · İngilizce eklenecek" class="card muted" />
          <Label text="Çankaya Öğrenci · geliştirme sürümü" class="s" textAlignment="center" marginTop="28" />
        </StackLayout>
      </StackLayout>
    </ScrollView>
  </Page>
</template>
<script setup lang="ts">
import PageHead from '../../components/PageHead.vue';
import Seg from '../../components/Seg.vue';
import { settings, setSetting, ACCENTS } from '../../lib/settings';
import { ref } from 'nativescript-vue';
import { biometricAvailable, verifyBiometric } from '../../lib/biometric';
const bioOk = ref(false); biometricAvailable().then(v => (bioOk.value = v));
// Açarken bir kez doğrulanır (yanlışlıkla açılıp kilitlenmesin).
async function toggleBio(e: any) { if (e.value === settings.biometric) return; if (e.value && !(await verifyBiometric())) { e.object.checked = false; return; } setSetting('biometric', e.value); }
const NOTIFS = [['notifExam', 'Sınav hatırlatması', 'Sınavdan 1 gün ve 1 saat önce'], ['notifClass', 'Ders hatırlatması', 'Ders başlamadan 10 dakika önce'], ['notifMail', 'Yeni posta', 'Gelen kutusuna ileti düşünce']];
</script>
