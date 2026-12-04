<template>
  <GridLayout>
  <PullToRefresh @refresh="onRefresh">
  <ScrollView>
    <StackLayout class="pb">
      <!-- Petekli başlık: cankovan HomeHeader.kt'den, selamlama "Hoş geldiniz, <ad>". -->
      <GridLayout class="kovan" rows="auto, auto">
        <StackLayout row="0" padding="14 12 22 20">
          <GridLayout columns="52, *, 48" verticalAlignment="center">
            <GridLayout col="0" width="52" height="52" borderRadius="26" backgroundColor="#ffffff">
              <Image src="~/images/cankaya_logo.png" width="44" height="44" />
            </GridLayout>
            <StackLayout col="1" marginLeft="12" verticalAlignment="center">
              <Label :text="t('brand.line1')" class="brand" />
              <Label :text="t('brand.line2')" class="brand2" />
            </StackLayout>
            <Label col="2" :text="initials" class="mono" verticalAlignment="center" @tap="accountMenu" :accessibilityLabel="t('account.menu')" />
          </GridLayout>
          <Label class="hello" textWrap="false">
            <FormattedString>
              <Span :text="t('today.welcome') + ', '" />
              <Span :text="s.ad" fontFamily="Onest-Medium" />
            </FormattedString>
          </Label>
          <GridLayout columns="*, auto" marginTop="6">
            <Label col="0" :text="dateLine" class="date" marginTop="0" />
            <Label col="1" class="stat num">
              <FormattedString>
                <Span :text="fmt(s.cum_gpa)" fontFamily="Onest-SemiBold" color="#f2f2f2" fontSize="15" />
                <Span :text="` ${t('notes.cgpaShort')}   `" />
                <Span :text="`${rank.sira}/${rank.mevcut}`" fontFamily="Onest-SemiBold" color="#f2f2f2" fontSize="15" />
                <Span :text="` ${t('today.rank')}`" />
              </FormattedString>
            </Label>
          </GridLayout>
        </StackLayout>
        <StackLayout row="1" class="stripe" />
      </GridLayout>

      <StackLayout class="gutter">
        <!-- Şimdi / sıradaki / bitti -->
        <StackLayout v-if="cur" class="now" :style="{ backgroundColor: cc(cur.code).bg }">
          <Label :text="t('today.nowLabel', { count: cur.count })" class="lbl" :style="{ color: cc(cur.code).ink }" />
          <Label :text="courseName(cur.code)" class="name" textWrap="true" />
          <Label :text="cur.places.map(place).join(' · ')" class="place" textWrap="true" />
          <Label :text="`${cur.code} · ${t('today.section', { n: cur.sec })} · ${t('today.startedAt', { time: slot(cur.start) })}`" class="meta" :style="{ color: cc(cur.code).ink }" />
        </StackLayout>
        <StackLayout v-else-if="upNext" class="now" :style="{ backgroundColor: cc(upNext.code).bg }">
          <Label :text="`${t('today.nextLabel')} · ${slot(upNext.start)}`" class="lbl" :style="{ color: cc(upNext.code).ink }" />
          <Label :text="courseName(upNext.code)" class="name" textWrap="true" />
          <Label :text="upNext.places.map(place).join(' · ')" class="place" textWrap="true" />
          <Label :text="`${upNext.code} · ${t('today.section', { n: upNext.sec })} · ${t('today.classHours', { count: upNext.count })}`" class="meta" :style="{ color: cc(upNext.code).ink }" />
        </StackLayout>
        <Label v-else :text="todayBlocks.length ? t('today.doneToday') : t('today.noClasses')" class="card muted" />

        <template v-if="later.length">
          <Label :text="laterLabel" class="h2" />
          <StackLayout class="list">
            <GridLayout v-for="(b, i) in later" :key="b.label + b.start" columns="52, *" class="row" :class="{ last: i === later.length - 1 }">
              <Label col="0" :text="slot(b.start)" class="time num" />
              <StackLayout col="1">
                <Label :text="courseName(b.code)" class="t" textWrap="true" />
                <Label textWrap="true" class="s">
                  <FormattedString>
                    <Span :text="` ${b.code} `" :backgroundColor="cc(b.code).bg" :color="cc(b.code).ink" fontFamily="Onest-SemiBold" fontSize="12" />
                    <Span :text="`  ${b.places.map(place).join(' · ')} · ${t('today.hours', { count: b.count })}${b.with.length ? ' · ' + t('today.sameTime', { codes: b.with.join(', ') }) : ''}`" />
                  </FormattedString>
                </Label>
              </StackLayout>
            </GridLayout>
          </StackLayout>
        </template>

        <template v-if="nextExam">
          <GridLayout columns="*, auto" class="h2"><Label col="0" :text="t('today.nextExam')" class="h2" margin="0" /><Label col="1" :text="t('common.all')" class="more" @tap="toExams" /></GridLayout>
          <GridLayout class="card" columns="*, auto">
            <StackLayout col="0">
              <Label :text="courseName(nextExam.course_code)" class="t" textWrap="true" />
              <Label textWrap="true" class="s">
                <FormattedString>
                  <Span :text="` ${nextExam.course_code} `" :backgroundColor="cc(nextExam.course_code).bg" :color="cc(nextExam.course_code).ink" fontFamily="Onest-SemiBold" fontSize="12" />
                  <Span :text="`  ${examType(nextExam.exam_no, nextExam.description)}`" fontFamily="Onest-SemiBold" />
                </FormattedString>
              </Label>
              <GridLayout v-if="nextExam.places.length > 2" columns="*, auto" @tap="ev => openPopover(ev.object, t('exam.allRooms', { count: nextExam.places.length }), nextExam.places.map(place))">
                <Label col="0" :text="examPlaces(nextExam.places)" class="s" textWrap="true" />
                <Icon col="1" name="down" :size="16" class="faint" verticalAlignment="top" marginLeft="4" />
              </GridLayout>
              <Label v-else :text="examPlaces(nextExam.places)" class="s" textWrap="true" />
            </StackLayout>
            <StackLayout col="1" marginLeft="12">
              <Label :text="rel(nextExam.date)" class="t" textAlignment="right" />
              <Label :text="`${nextExam.start_time}–${nextExam.end_time}`" class="s num" textAlignment="right" />
            </StackLayout>
          </GridLayout>
        </template>

        <GridLayout columns="auto, *, auto" class="h2">
          <Label col="0" :text="t('today.menu')" class="h2" margin="0" />
          <Label col="1" :text="t('menu.sample')" class="tag" horizontalAlignment="left" marginLeft="8" />
          <Label col="2" :text="t('common.all')" class="more" @tap="go(MenuPage)" />
        </GridLayout>
        <StackLayout class="list">
          <template v-for="(m, i) in MENU" :key="i">
            <GridLayout v-if="m[0] === null" columns="*, auto" class="sub-h">
              <Label col="0" :text="t(String(m[1])).toLocaleUpperCase(i18n.lang)" />
              <Label col="1" v-if="i === 0" :text="t('menu.calories')" />
            </GridLayout>
            <GridLayout v-else columns="*, auto" class="row" :class="{ last: i === MENU.length - 1 }" padding="9 0">
              <Label col="0" :text="m[0]" />
              <Label col="1" :text="String(m[1])" class="muted num" />
            </GridLayout>
          </template>
        </StackLayout>

        <GridLayout columns="*, auto" class="h2"><Label col="0" :text="t('calendar.title')" class="h2" margin="0" /><Label col="1" :text="t('common.all')" class="more" @tap="go(Calendar)" /></GridLayout>
        <StackLayout class="list">
          <GridLayout v-for="(it, i) in cal" :key="it.name + it.start" columns="56, *" class="row" :class="{ last: i === cal.length - 1 }">
            <Label col="0" :text="dShort(it.start)" class="time num" />
            <StackLayout col="1">
              <Label :text="it.name" class="t" textWrap="true" />
              <Label :text="it.end && it.end !== it.start ? `${dLong(it.start)} – ${dLong(it.end)}` : rel(it.start)" class="s" />
            </StackLayout>
          </GridLayout>
        </StackLayout>

        <GridLayout columns="*, auto" class="h2"><Label col="0" :text="t('announcements.title')" class="h2" margin="0" /><Label col="1" :text="t('common.all')" class="more" @tap="go(Announcements)" /></GridLayout>
        <StackLayout class="list">
          <StackLayout v-for="(a, i) in state.announcements.slice(0, 3)" :key="i" class="row" :class="{ last: i === 2 }">
            <Label :text="a.subject" class="t" textWrap="true" />
            <Label :text="dLong(a.date)" class="s num" />
          </StackLayout>
        </StackLayout>
      </StackLayout>
    </StackLayout>
  </ScrollView>
  </PullToRefresh>
  <!-- Hesap menüsü: KA'nın hemen altında -->
  <GridLayout v-if="menuOpen">
    <StackLayout @tap="closeMenu" />
    <StackLayout class="amenu" horizontalAlignment="right" verticalAlignment="top" @loaded="popIn">
      <Label :text="`${state.summary.profile.ad} ${state.summary.profile.soyad}`" class="s" padding="12 16 8 16" />
      <Label :text="t('settings.title')" class="ami" @tap="menuSettings" />
      <Label :text="t('account.signOut')" class="ami" color="#e5484d" @tap="menuLogout" />
    </StackLayout>
  </GridLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { t, i18n } from '../lib/i18n';
import { computed } from 'nativescript-vue';
import { state, blocks, bStart, bEnd, courseName } from '../lib/data';
import { GUN, AY, dm, fmt, slot, place, rel, dLong, dShort, today, examType, courseColors } from '../lib/format';
import { dark } from '../lib/theme';
import { $navigateTo, ref } from 'nativescript-vue';
import { ui, onBack, openPopover } from '../lib/nav';
import Stub from './pages/Stub.vue';
import Settings from './pages/Settings.vue';
import Login from './Login.vue';
import { Dialogs } from '@nativescript/core';
import { signOut } from '../lib/auth';
import { clearCache, refreshAll } from '../lib/data';
import { clearCreds } from '../lib/creds';
import { vaultClear } from '../lib/vault';
import { cancelNotifications } from '../lib/notify';
import Calendar from './pages/Calendar.vue';
import Announcements from './pages/Announcements.vue';
const go = (c: any, props?: any) => $navigateTo(c, { props });
const initials = computed(() => `${state.summary.profile.ad[0] || ''}${state.summary.profile.soyad[0] || ''}`.toLocaleUpperCase('tr'));
// Hesap menüsü: ad, Ayarlar, Çıkış yap (cankovan'daki gibi).
const menuOpen = ref(false);
let menuBack: any = null;
function accountMenu() { menuOpen.value = true; menuBack = onBack(closeMenu); }
function closeMenu() { menuOpen.value = false; menuBack?.(); menuBack = null; }
function menuSettings() { closeMenu(); $navigateTo(Settings); }
async function menuLogout() {
  closeMenu();
  if (await Dialogs.confirm({ title: t('account.signOut'), message: t('account.signOutQuestion'), okButtonText: t('account.signOut'), cancelButtonText: t('common.cancel') })) {
    signOut(); clearCache(); clearCreds(); vaultClear(); cancelNotifications(); $navigateTo(Login, { clearHistory: true, animated: false });
  }
}
function popIn(e: any) { const v = e.object; v.opacity = 0; v.scaleX = 0.92; v.scaleY = 0.92; v.originX = 1; v.originY = 0; v.animate({ opacity: 1, scale: { x: 1, y: 1 }, duration: 140, curve: 'easeOut' }); }
async function onRefresh(e: any) { await refreshAll().catch(() => {}); e.object.refreshing = false; }
const toExams = () => { ui.progSeg = 'sinav'; ui.tab = 'prog'; };

import { MENU } from '../lib/menu';
import MenuPage from './pages/MenuPage.vue';
import Icon from '../components/Icon.vue';

const now = new Date();
const minsNow = now.getHours() * 60 + now.getMinutes();
const day = now.getDay();
const s = computed(() => state.summary.profile);
const rank = computed(() => state.summary.rank);
// TR: "4 Aralık Cuma", EN: "Friday, December 4"
const dateLine = computed(() => (i18n.lang === 'en' ? `${GUN[day]}, ${dm(now.getDate(), AY[now.getMonth()])}` : `${dm(now.getDate(), AY[now.getMonth()])} ${GUN[day]}`));
const cc = (code: string) => courseColors(code, dark.value);

const todayBlocks = computed(() => (day >= 1 && day <= 5 ? blocks(day) : []));
const cur = computed(() => todayBlocks.value.find(b => bStart(b) <= minsNow && minsNow < bEnd(b)));
const nextToday = computed(() => todayBlocks.value.filter(b => bStart(b) > minsNow));
const upNext = computed(() => (!cur.value && nextToday.value.length ? nextToday.value[0] : null));
// Bugünün dersi kalmadıysa bir sonraki okul günü gösterilir.
const later = computed(() => {
  if (cur.value) return nextToday.value;
  if (upNext.value) return nextToday.value.slice(1);
  const nd = day >= 5 || day === 0 ? 1 : day + 1;
  return blocks(nd);
});
const laterLabel = computed(() => (cur.value || upNext.value ? t('today.later') : day >= 5 || day === 0 ? GUN[1] : t('date.tomorrow')));

const nextExam = computed(() => [...state.exams].filter(e => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0]);
const examPlaces = (p: string[]) => (p.length === 0 ? t('exam.roomTbd') : p.length <= 2 ? p.map(place).join(', ') : t('exam.moreRooms', { first: place(p[0]), count: p.length - 1 }));
const cal = computed(() => (state.calendar.semesters.find((x: any) => x.current)?.items || []).filter((i: any) => (i.end || i.start) >= today()).slice(0, 3));
</script>

<style scoped>
.gutter { padding: 16 16 0 16; }
.pb { padding-bottom: 24; }
.amenu { background-color: var(--surface); border-radius: 12; border-width: 1; border-color: var(--edge); margin: 64 12 0 0; min-width: 210; padding-bottom: 6; box-shadow: 0 4 14 rgba(0,0,0,0.3); }
.ami { font-size: 15; padding: 12 16; color: var(--fg); }
.more { font-size: 14; font-family: "Onest-Medium"; color: var(--acc-text); padding: 6 0 6 12; }
</style>
