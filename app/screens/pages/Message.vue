<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *, auto">
      <GridLayout row="0" columns="auto, *, auto, auto, auto, auto" padding="6 8 0 8">
        <StackLayout col="0" orientation="horizontal" @tap="$navigateBack()" padding="10 8"><Icon name="left" :size="20" class="acct" /><Label text="Geri" class="acct w5" marginLeft="2" /></StackLayout>
        <Icon col="2" name="archive" :size="21" padding="10" @tap="move('Archive', 'Arşivlendi')" />
        <Icon col="3" name="trash" :size="21" padding="10" @tap="move('Trash', 'Çöp kutusuna taşındı')" />
        <Icon col="4" name="unread" :size="21" padding="10" @tap="markUnread" />
        <Icon col="5" name="star" :size="21" padding="10" :class="{ acct: flagged }" @tap="toggleStar" />
      </GridLayout>
      <ScrollView row="1">
        <StackLayout padding="4 16 16 16">
          <Label :text="m.subject || '(Konu yok)'" class="h1" fontSize="22" textWrap="true" />
          <Label :text="FOLDER_NAMES[folder] || folder" class="tag" horizontalAlignment="left" marginTop="8" marginBottom="14" />
          <StackLayout class="mailbox">
            <GridLayout columns="44, *, auto">
              <Label col="0" :text="initials(who)" class="av" />
              <StackLayout col="1" marginLeft="10">
                <Label :text="who" class="t w6" textWrap="true" />
                <Label :text="rcptOpen ? 'Alıcıları gizle' : 'Alıcılar ▾'" class="s" @tap="rcptOpen = !rcptOpen" padding="4 0" />
              </StackLayout>
              <Label col="2" :text="when" class="s num" />
            </GridLayout>
            <StackLayout v-if="rcptOpen" class="rl">
              <Label :text="`Kimden  ${m.from?.email || ''}`" class="s" textWrap="true" />
              <Label :text="`Kime  ${(full?.toAll || [m.to?.email]).join(', ')}`" class="s" textWrap="true" />
              <Label v-if="full?.cc?.length" :text="`Bilgi  ${full.cc.join(', ')}`" class="s" textWrap="true" />
            </StackLayout>
            <StackLayout class="mb">
              <ActivityIndicator v-if="!full && !err" busy="true" />
              <Label v-else-if="err" :text="err" class="muted" textWrap="true" />
              <Label v-else :text="full.text || '(İleti boş)'" textWrap="true" class="body" />
            </StackLayout>
          </StackLayout>
        </StackLayout>
      </ScrollView>
      <GridLayout row="2" columns="*, *" class="rbar">
        <GridLayout col="0" columns="auto, auto" class="pill" horizontalAlignment="stretch" marginRight="5" @tap="reply(false)"><Icon col="0" name="reply" :size="18" /><Label col="1" text="Yanıtla" class="w6" marginLeft="8" /></GridLayout>
        <GridLayout col="1" columns="auto, auto" class="pill" marginLeft="5" @tap="forward"><Icon col="0" name="forward" :size="18" /><Label col="1" text="İlet" class="w6" marginLeft="8" /></GridLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, $navigateTo, $navigateBack } from 'nativescript-vue';
import Icon from '../../components/Icon.vue';
import Compose from './Compose.vue';
import { readMessage, setFlag, moveTo, FOLDER_NAMES, loadFolder, mail } from '../../lib/mail';
import { AY } from '../../lib/format';
import { toast } from '../../lib/nav';

const props = defineProps<{ folder: string; uid: number; summary: any }>();
const m = computed(() => full.value || props.summary);
const full = ref<any>(null), err = ref(''), rcptOpen = ref(false), flagged = ref(!!props.summary.flagged);
const out = props.folder === 'Sent' || props.folder === 'Drafts';
const who = computed(() => (out ? m.value.to?.name || m.value.to?.email : m.value.from?.name || m.value.from?.email) || '');
const initials = (n: string) => (n || '?').split(/[\s.@]+/).filter(Boolean).slice(0, 2).map(w => w[0].toLocaleUpperCase('tr')).join('');
const when = computed(() => { const d = new Date(m.value.date); return `${d.getDate()} ${AY[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; });

onMounted(async () => { try { full.value = await readMessage(props.folder, props.uid); } catch (e: any) { err.value = 'İleti açılamadı: ' + (e?.message || e); } });
async function toggleStar() { flagged.value = !flagged.value; try { await setFlag(props.folder, props.uid, 'flagged', flagged.value); props.summary.flagged = flagged.value; toast(flagged.value ? 'Yıldızlandı' : 'Yıldız kaldırıldı'); } catch { flagged.value = !flagged.value; toast('Yapılamadı'); } }
async function markUnread() { try { await setFlag(props.folder, props.uid, 'seen', false); props.summary.unread = true; toast('Okunmadı olarak işaretlendi'); $navigateBack(); } catch { toast('Yapılamadı'); } }
async function move(target: string, msg: string) { try { await moveTo(props.folder, props.uid, target); toast(msg); mail.items = mail.items.filter(x => x.uid !== props.uid); $navigateBack(); } catch { toast('Taşınamadı'); } }
const quote = () => `\n\n${who.value}:\n` + (full.value?.text || '').split('\n').slice(0, 40).map((l: string) => '> ' + l).join('\n');
function reply() { const s = m.value.subject || ''; $navigateTo(Compose, { props: { title: 'Yanıtla', to: m.value.from?.email || '', subject: s.startsWith('Re:') ? s : 'Re: ' + s, body: quote() } }); }
function forward() { const s = m.value.subject || ''; $navigateTo(Compose, { props: { title: 'İlet', subject: s.startsWith('Fwd:') ? s : 'Fwd: ' + s, body: `\n\n---------- İletilen ileti ----------\nKimden: ${who.value}\nKonu: ${s}\n\n${full.value?.text || ''}` } }); }
</script>

<style scoped>
.acct { color: var(--acc-text); }
.mailbox { background-color: var(--surface); border-radius: 20; border-width: 1; border-color: var(--edge); padding: 16; }
.av { width: 44; height: 44; border-radius: 22; background-color: var(--sunken); text-align: center; font-family: "Onest-SemiBold"; color: var(--fg); }
.rl { background-color: var(--sunken); border-radius: 10; padding: 10 12; margin-top: 8; }
.mb { border-top-width: 1; border-color: var(--line); margin-top: 14; padding-top: 14; }
.body { font-size: 15; line-height: 4; color: var(--fg); }
.rbar { padding: 10 16 14 16; background-color: var(--bg); }
.pill { height: 52; border-radius: 26; background-color: var(--sunken); horizontal-align: stretch; padding: 0 0 0 0; }
.pill > * { vertical-align: center; }
</style>
