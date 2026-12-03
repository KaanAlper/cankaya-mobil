<template>
  <ScrollView>
    <StackLayout padding="16 16 24 16">
      <Label text="Diğer" class="h1" marginTop="4" />
      <template v-for="g in GROUPS" :key="g[0]">
        <Label :text="g[0]" class="h2" />
        <StackLayout class="list soft">
          <GridLayout v-for="(it, i) in g[1]" :key="it[0]" columns="*, auto" class="row" :class="{ last: i === g[1].length - 1 }" @tap="go(it)">
            <Label col="0" :text="it[0]" class="t" />
            <Icon col="1" name="right" :size="18" class="faint" />
          </GridLayout>
        </StackLayout>
      </template>
      <StackLayout class="list soft" marginTop="22">
        <Label text="Çıkış yap" class="row last t" color="#c42b31" @tap="logout" />
      </StackLayout>
    </StackLayout>
  </ScrollView>
</template>

<script setup lang="ts">
import { $navigateTo } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import Icon from '../components/Icon.vue';
import Stub from './pages/Stub.vue';
import InfoPage from './pages/InfoPage.vue';
import MenuPage from './pages/MenuPage.vue';
import { PAGES } from '../lib/infopages';
import Calendar from './pages/Calendar.vue';
import Announcements from './pages/Announcements.vue';
import Settings from './pages/Settings.vue';
import CampusMap from './pages/CampusMap.vue';
import Login from './Login.vue';
import { signOut } from '../lib/auth';
import { clearCache } from '../lib/data';
import { clearMailCreds } from '../lib/mail';

type Item = [string, any?];
const GROUPS: [string, Item[]][] = [
  ['Kampüs', [['Kampüs haritası', CampusMap], ['Yemekhane menüsü', MenuPage]]],
  ['Akademik', [['Akademik Takvim', Calendar], ['Duyurular', Announcements], ['Ofis kayıtları'], ['Yeterlilik sonuçları'], ['Danışmanım']]],
  ['Başvurular ve belgeler', [['Sağlık merkezi randevuları'], ['Çift anadal / yandal başvurusu'], ['Etkinlik sistemi'], ['Araç işlemleri'], ['İlişik kesme']]],
  ['Finans', [['Ücret bilgileri']]],
  ['Kişisel ve destek', [['Kişisel bilgiler'], ['Sağlık raporları'], ['Yardım masası'], ['Onaylar']]],
  ['Uygulama', [['Ayarlar', Settings]]],
];
// Henüz yapılmayan sayfalar "Eklenecek" olarak açılır.
const go = (it: Item) => it[1] ? $navigateTo(it[1]) : PAGES[it[0]] ? $navigateTo(InfoPage, { props: { title: it[0] } }) : $navigateTo(Stub, { props: { title: it[0] } });
async function logout() {
  if (!(await Dialogs.confirm({ title: 'Çıkış yap', message: 'Oturumun kapatılsın mı?', okButtonText: 'Çıkış yap', cancelButtonText: 'Vazgeç' }))) return;
  signOut(); clearCache(); clearMailCreds();
  $navigateTo(Login, { clearHistory: true, animated: false });
}
</script>
