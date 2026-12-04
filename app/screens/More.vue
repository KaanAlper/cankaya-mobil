<template>
  <ScrollView>
    <StackLayout padding="16 16 24 16">
      <Label :text="t('more.title')" class="h1" marginTop="4" />
      <template v-for="g in GROUPS" :key="g[0]">
        <Label :text="t(g[0])" class="h2" />
        <StackLayout class="list soft">
          <GridLayout v-for="(it, i) in g[1]" :key="it[0]" columns="*, auto" class="row" :class="{ last: i === g[1].length - 1 }" @tap="go(it)">
            <Label col="0" :text="t(it[0])" class="t" />
            <Icon col="1" name="right" :size="18" class="faint" />
          </GridLayout>
        </StackLayout>
      </template>
      <StackLayout class="list soft" marginTop="22">
        <Label :text="t('account.signOut')" class="row last t" color="#c42b31" @tap="logout" />
      </StackLayout>
    </StackLayout>
  </ScrollView>
</template>

<script setup lang="ts">
import { t } from '../lib/i18n';
import { $navigateTo } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import Icon from '../components/Icon.vue';
import Stub from './pages/Stub.vue';
import InfoPage from './pages/InfoPage.vue';
import MenuPage from './pages/MenuPage.vue';
import HealthPage from './pages/HealthPage.vue';
import DoubleMajorPage from './pages/DoubleMajorPage.vue';
import HelpdeskPage from './pages/HelpdeskPage.vue';
import VehiclePage from './pages/VehiclePage.vue';
import EventsPage from './pages/EventsPage.vue';
import { PAGES } from '../lib/infopages';
import Calendar from './pages/Calendar.vue';
import Announcements from './pages/Announcements.vue';
import Settings from './pages/Settings.vue';
import CampusMap from './pages/CampusMap.vue';
import Login from './Login.vue';
import { signOut } from '../lib/auth';
import { clearCache } from '../lib/data';
import { clearCreds } from '../lib/creds';
import { vaultClear } from '../lib/vault';
import { cancelNotifications } from '../lib/notify';

type Item = [string, any?];
const GROUPS: [string, Item[]][] = [
  ['more.group.campus', [['more.campusMap', CampusMap], ['menu.title', MenuPage]]],
  ['more.group.academic', [['calendar.title', Calendar], ['announcements.title', Announcements], ['more.officeRecords'], ['more.prepResults'], ['more.advisor']]],
  ['more.group.applications', [['more.healthAppointments', HealthPage], ['more.doubleMajor', DoubleMajorPage], ['more.events', EventsPage], ['more.vehicle', VehiclePage], ['more.discharge']]],
  ['more.group.finance', [['more.fees']]],
  ['more.group.personal', [['more.personalInfo'], ['more.healthReports'], ['more.helpdesk', HelpdeskPage], ['more.approvals']]],
  ['more.group.app', [['settings.title', Settings]]],
];
// Henüz yapılmayan sayfalar "Eklenecek" olarak açılır.
const go = (it: Item) => it[1] ? $navigateTo(it[1]) : PAGES[it[0]] ? $navigateTo(InfoPage, { props: { title: it[0] } }) : $navigateTo(Stub, { props: { title: it[0] } });
async function logout() {
  if (!(await Dialogs.confirm({ title: t('account.signOut'), message: t('account.signOutQuestion'), okButtonText: t('account.signOut'), cancelButtonText: t('common.cancel') }))) return;
  signOut(); clearCache(); clearCreds(); vaultClear(); cancelNotifications();
  $navigateTo(Login, { clearHistory: true, animated: false });
}
</script>
