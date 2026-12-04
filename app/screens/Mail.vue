<template>
  <GridLayout>
    <GridLayout rows="auto, auto, *">
      <GridLayout row="0" columns="auto, *" padding="16 16 0 6">
        <Icon col="0" name="menu" :size="24" @tap="drawer = true" padding="10" />
        <StackLayout col="1" verticalAlignment="center">
          <Label :text="t(FOLDER_NAMES[mail.folder] || mail.folder)" class="h1" />
          <Label v-if="cur && cur.unread" :text="t('mail.unread', { count: cur.unread })" class="s num" />
        </StackLayout>
      </GridLayout>
      <GridLayout row="1" columns="auto, *, auto" class="search" margin="14 16 6 16">
        <Icon col="0" name="search" :size="18" class="faint" marginRight="8" />
        <TextField col="1" v-model="q" :hint="t('mail.search')" class="sin" />
        <Icon col="2" name="filter" :size="18" :class="onlyUnread || onlyFlagged || onlyAtt ? 'acct' : 'faint'" @tap="filterOpen = !filterOpen" padding="6" />
      </GridLayout>
      <PullToRefresh row="2" @refresh="onRefresh">
      <ScrollView @scroll="onScroll">
        <StackLayout padding="0 16 96 16">
          <!-- Filtre: tür -->
          <GridLayout v-if="filterOpen" columns="*, *, *" marginBottom="6">
            <Label v-for="(f, i) in FILTERS" :key="f[0]" :col="i" :text="t(f[1])" class="fchip" :class="{ on: flt[f[0]] }" @tap="flt[f[0]] = !flt[f[0]]" :marginRight="i < 2 ? 6 : 0" />
          </GridLayout>

          <StackLayout v-if="!hasCreds" class="card" marginTop="10">
            <Label :text="t('mail.passwordNeeded')" class="t" />
            <Label :text="t('mail.passwordNote')" class="s" textWrap="true" marginTop="4" />
            <TextField v-model="pass" :hint="t('mail.passwordHint')" secure="true" class="field" marginTop="12" />
            <GridLayout class="btn" marginTop="12" @tap="connect"><Label :text="t('mail.connect')" class="btnt" /></GridLayout>
          </StackLayout>
          <ActivityIndicator v-else-if="mail.loading && !mail.items.length" busy="true" marginTop="40" />
          <Label v-else-if="mail.error" :text="t('mail.loadFailed', { error: mail.error })" class="card muted" textWrap="true" marginTop="10" @tap="loadFolder()" />
          <template v-else>
            <StackLayout v-for="g in groups" :key="g.day">
              <Label :text="g.day" class="h2" margin="16 2 8 2" />
              <StackLayout class="list">
                <GridLayout v-for="(m, i) in g.items" :key="m.uid" columns="*, auto" class="row" :class="{ last: i === g.items.length - 1 }" @tap="open(m)" @longPress="e => rowMenu(e, m)">
                  <StackLayout col="0">
                    <Label :text="outgoing ? t('mail.toName', { name: m.to.name || m.to.email }) : (m.from.name || m.from.email)" :class="m.unread && !outgoing ? 'w7' : 'w5'" class="t" textWrap="false" />
                    <GridLayout columns="auto, *, auto">
                      <Icon v-if="m.att" col="0" name="clip" :size="13" class="faint" marginRight="4" />
                      <Label col="1" :text="m.subject || t('mail.noSubject')" class="s" :class="{ unr: m.unread && !outgoing }" textWrap="false" />
                      <Icon v-if="m.flagged" col="2" name="star" :size="14" class="acct" marginLeft="6" />
                    </GridLayout>
                  </StackLayout>
                  <Label col="1" :text="hhmm(m.date)" class="s num" :class="{ acct: m.unread && !outgoing, w6: m.unread && !outgoing }" verticalAlignment="top" marginLeft="10" />
                </GridLayout>
              </StackLayout>
            </StackLayout>
            <Label v-if="!groups.length" :text="q || anyFilter ? t('mail.noMatch') : t('mail.empty')" class="card muted" marginTop="12" />
            <ActivityIndicator v-if="mail.more" busy="true" marginTop="12" />
          </template>
        </StackLayout>
      </ScrollView>
      </PullToRefresh>
    </GridLayout>

    <GridLayout v-if="hasCreds" class="fab" horizontalAlignment="right" verticalAlignment="bottom" columns="auto, auto" @tap="compose()">
      <Icon col="0" name="pen" :size="18" class="acci" /><Label col="1" :text="t('mail.new')" class="w6 acci" marginLeft="8" />
    </GridLayout>

    <!-- Soldan açılan klasör menüsü -->
    <GridLayout v-if="drawer" columns="*">
      <StackLayout backgroundColor="#73000000" @tap="drawer = false" />
      <GridLayout class="drawer" rows="auto, *" horizontalAlignment="left" @loaded="slideFromLeft">
        <GridLayout row="0" columns="40, *" padding="16 8 6 8">
          <GridLayout col="0" width="36" height="36" borderRadius="18" backgroundColor="#ffffff"><Image src="~/images/cankaya_logo.png" width="32" height="32" /></GridLayout>
          <Label col="1" :text="t('brand.full')" class="w7" fontSize="16" marginLeft="10" verticalAlignment="center" />
        </GridLayout>
        <ScrollView row="1"><StackLayout>
        <StackLayout class="dsep" />
        <GridLayout v-for="f in folderList" :key="f.path" columns="32, *, auto" class="fold" :class="{ on: mail.folder === f.path }" @tap="pickFolder(f.path)">
          <Icon col="0" :name="FICON[f.path] || 'inbox'" :size="19" />
          <Label col="1" :text="t(FOLDER_NAMES[f.path] || f.path)" class="w5" />
          <Label col="2" :text="String(f.unread || f.total)" class="s num" />
        </GridLayout>
        <StackLayout class="dsep" />
        <GridLayout columns="32, *" class="fold" @tap="openSettings"><Icon col="0" name="settings" :size="19" /><Label col="1" :text="t('settings.title')" class="w5" /></GridLayout>
        </StackLayout></ScrollView>
      </GridLayout>
    </GridLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { t } from '../lib/i18n';
import { ref, reactive, computed, onMounted, $navigateTo } from 'nativescript-vue';
import Icon from '../components/Icon.vue';
import { mail, loadFolder, loadMore, FOLDER_NAMES, hasMailCreds, setFlag, moveTo } from '../lib/mail';
import { setCreds } from '../lib/creds';
import { state } from '../lib/data';
import { AY, dm } from '../lib/format';
import { onBack, openPopover, toast } from '../lib/nav';
import Message from './pages/Message.vue';
import Compose from './pages/Compose.vue';
import Settings from './pages/Settings.vue';

const FICON: Record<string, string> = { INBOX: 'inbox', Starred: 'star', Sent: 'send', Drafts: 'draft', Archive: 'archive', Trash: 'trash' };
const FILTERS: [string, string][] = [['unread', 'mail.filter.unread'], ['flagged', 'mail.filter.flagged'], ['att', 'mail.filter.att']];
const q = ref(''), pass = ref(''), drawer = ref(false), filterOpen = ref(false);
const flt = reactive<Record<string, boolean>>({ unread: false, flagged: false, att: false });
const onlyUnread = computed(() => flt.unread), onlyFlagged = computed(() => flt.flagged), onlyAtt = computed(() => flt.att);
const anyFilter = computed(() => flt.unread || flt.flagged || flt.att);
const hasCreds = ref(hasMailCreds());
const cur = computed(() => mail.folders.find(f => f.path === mail.folder));
const outgoing = computed(() => mail.folder === 'Sent' || mail.folder === 'Drafts');
const folderList = computed(() => mail.folders.length ? mail.folders : Object.keys(FOLDER_NAMES).map(p => ({ path: p, total: 0, unread: 0 })));

const hhmm = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const dayLabel = (ms: number) => {
  const d = new Date(ms), n = new Date(); const diff = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5);
  return diff === 0 ? t('date.today') : diff === 1 ? t('date.yesterday') : `${dm(d.getDate(), AY[d.getMonth()])}${d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : ''}`;
};
const norm = (s: string) => (s || '').toLocaleLowerCase('tr');
const groups = computed(() => {
  const qq = norm(q.value.trim()); const out: { day: string; items: any[] }[] = [];
  for (const m of mail.items) {
    if (qq && !norm(`${m.from.name} ${m.from.email} ${m.to.name} ${m.to.email} ${m.subject}`).includes(qq)) continue;
    if (flt.unread && !m.unread) continue; if (flt.flagged && !m.flagged) continue; if (flt.att && !m.att) continue;
    const day = dayLabel(m.date); let g = out[out.length - 1]; if (!g || g.day !== day) out.push((g = { day, items: [] }));
    g.items.push(m);
  }
  return out;
});

async function connect() {
  if (!pass.value) return;
  setCreds({ user: state.summary.profile.ogrenci_no, pass: pass.value }); pass.value = ''; hasCreds.value = true; await loadFolder('INBOX');
}
let backOff: any = null;
function slideFromLeft(e: any) { const v = e.object; v.translateX = -340; v.animate({ translate: { x: 0, y: 0 }, duration: 240, curve: 'easeOut' }); backOff = onBack(() => (drawer.value = false)); }
function pickFolder(p: string) { drawer.value = false; backOff?.(); loadFolder(p); }
function openSettings() { drawer.value = false; backOff?.(); $navigateTo(Settings); }
function open(m: any) { m.unread = false; $navigateTo(Message, { props: { folder: m.folder || mail.folder, uid: m.uid, summary: m } }); }
// Basılı tutunca: satırın altında Arşivle / Sil / Yıldız / Okundu-okunmadı.
function rowMenu(e: any, m: any) {
  const folder = m.folder || mail.folder;
  const fail = () => toast(t('common.failed'));
  const move = (target: string, msg: string) => moveTo(folder, m.uid, target).then(() => { mail.items = mail.items.filter(x => x !== m); toast(msg); }, fail);
  const items: any[] = [];
  if (folder !== 'Archive') items.push({ text: t('message.archive'), icon: 'archive', run: () => move('Archive', t('message.archived')) });
  if (folder !== 'Trash') items.push({ text: t('message.delete'), icon: 'trash', danger: true, run: () => move('Trash', t('message.trashed')) });
  items.push({ text: m.flagged ? t('message.unstar') : t('message.star'), icon: 'star', run: () => { const v = !m.flagged; setFlag(folder, m.uid, 'flagged', v).then(() => { m.flagged = v; toast(v ? t('message.starred') : t('message.unstarred')); }, fail); } });
  items.push({ text: m.unread ? t('message.markRead') : t('message.markUnread'), icon: 'unread', run: () => { const v = !m.unread; setFlag(folder, m.uid, 'seen', !v).then(() => { m.unread = v; }, fail); } });
  openPopover(e.object, m.subject || t('mail.noSubject'), items);
}
function compose(pre: any = {}) { $navigateTo(Compose, { props: pre }); }
onMounted(() => { if (hasCreds.value) loadFolder('INBOX'); });
async function onRefresh(e: any) { await loadFolder(); e.object.refreshing = false; }
// Listenin sonuna 600 dp kala daha eski iletiler yüklenir.
function onScroll(e: any) { const sv = e.object; if (sv.scrollableHeight - e.scrollY < 600) loadMore(); }
</script>

<style scoped>
.search { background-color: var(--sunken); border-radius: 12; padding: 0 8 0 12; height: 46; }
.sin { border-width: 0; background-color: transparent; color: var(--fg); placeholder-color: var(--faint); font-size: 15; }
.unr { color: var(--fg); font-family: "Onest-Medium"; }
.acct { color: var(--acc-text); }
.acci { color: var(--acc-ink); }
.fchip { text-align: center; padding: 8 0; border-radius: 10; border-width: 1; border-color: var(--line); color: var(--muted); font-size: 13; background-color: var(--surface); }
.fchip.on { background-color: var(--acc); border-color: var(--acc); color: var(--acc-ink); font-family: "Onest-SemiBold"; }
.fab { background-color: var(--acc); border-radius: 16; padding: 14 18; margin: 0 16 16 0; box-shadow: 0 2 8 rgba(0,0,0,0.25); }
.drawer { background-color: var(--bg); width: 300; padding: 0 12 16 12; }
.dsep { border-top-width: 1; border-color: var(--line); margin: 12 4; }
.fold { padding: 12; border-radius: 10; }
.fold.on { background-color: var(--sunken); }
.field { font-size: 16; padding: 12 14; border-width: 1; border-color: var(--line); border-radius: 12; background-color: var(--surface); color: var(--fg); }
.btn { background-color: var(--acc); border-radius: 14; height: 50; }
.btnt { font-family: "Onest-SemiBold"; font-size: 16; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
