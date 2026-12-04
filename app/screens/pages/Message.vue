<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *, auto">
      <GridLayout row="0" columns="auto, *, auto, auto, auto, auto" padding="6 8 0 8">
        <StackLayout col="0" orientation="horizontal" @tap="$navigateBack()" padding="10 8"><Icon name="left" :size="20" class="acct" /><Label :text="t('common.back')" class="acct w5" marginLeft="2" /></StackLayout>
        <Icon col="2" name="archive" :size="21" padding="10" @tap="move('Archive', t('message.archived'))" />
        <Icon col="3" name="trash" :size="21" padding="10" @tap="move('Trash', t('message.trashed'))" />
        <Icon col="4" name="unread" :size="21" padding="10" @tap="markUnread" />
        <Icon col="5" name="star" :size="21" padding="10" :class="{ acct: flagged }" @tap="toggleStar" />
      </GridLayout>
      <ScrollView row="1">
        <StackLayout padding="4 16 16 16">
          <Label :text="m.subject || t('mail.noSubject')" class="h1" fontSize="22" textWrap="true" />
          <Label :text="t(FOLDER_NAMES[folder] || folder)" class="tag" horizontalAlignment="left" marginTop="8" marginBottom="14" />
          <StackLayout class="mailbox">
            <GridLayout columns="44, *, auto">
              <Label col="0" :text="initials(who)" class="av" />
              <StackLayout col="1" marginLeft="10">
                <Label :text="who" class="t w6" textWrap="true" />
                <Label :text="rcptOpen ? t('message.hideRecipients') : t('message.recipients') + ' ▾'" class="s" @tap="rcptOpen = !rcptOpen" padding="4 0" />
              </StackLayout>
              <Label col="2" :text="when" class="s num" />
            </GridLayout>
            <StackLayout v-if="rcptOpen" class="rl">
              <Label :text="`${t('mail.from')}  ${m.from?.email || ''}`" class="s" textWrap="true" />
              <Label :text="`${t('mail.to')}  ${(full?.toAll || [m.to?.email]).filter(Boolean).join(', ') || t('message.undisclosed')}`" class="s" textWrap="true" />
              <Label v-if="full?.cc?.length" :text="`${t('mail.cc')}  ${full.cc.join(', ')}`" class="s" textWrap="true" />
            </StackLayout>
            <StackLayout class="mb">
              <ActivityIndicator v-if="!full && !err" busy="true" />
              <Label v-else-if="err" :text="err" class="muted" textWrap="true" />
              <Label v-else :text="full.text || t('message.empty')" textWrap="true" class="body" />
            </StackLayout>
          </StackLayout>
        </StackLayout>
      </ScrollView>
      <GridLayout row="2" columns="*, *" class="rbar">
        <GridLayout col="0" class="pill" marginRight="5" @tap="reply(false)">
          <StackLayout orientation="horizontal" horizontalAlignment="center" verticalAlignment="center"><Icon name="reply" :size="18" verticalAlignment="center" /><Label :text="t('message.reply')" class="w6" marginLeft="8" verticalAlignment="center" /></StackLayout>
        </GridLayout>
        <GridLayout col="1" class="pill" marginLeft="5" @tap="forward">
          <StackLayout orientation="horizontal" horizontalAlignment="center" verticalAlignment="center"><Icon name="forward" :size="18" verticalAlignment="center" /><Label :text="t('message.forward')" class="w6" marginLeft="8" verticalAlignment="center" /></StackLayout>
        </GridLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t } from '../../lib/i18n';
import { ref, computed, onMounted, $navigateTo, $navigateBack } from 'nativescript-vue';
import Icon from '../../components/Icon.vue';
import Compose from './Compose.vue';
import { readMessage, setFlag, moveTo, FOLDER_NAMES, loadFolder, mail } from '../../lib/mail';
import { AY, dm } from '../../lib/format';
import { toast } from '../../lib/nav';

const props = defineProps<{ folder: string; uid: number; summary: any }>();
const m = computed(() => full.value || props.summary);
const full = ref<any>(null), err = ref(''), rcptOpen = ref(false), flagged = ref(!!props.summary.flagged);
const out = props.folder === 'Sent' || props.folder === 'Drafts';
const who = computed(() => (out ? m.value.to?.name || m.value.to?.email : m.value.from?.name || m.value.from?.email) || '');
const initials = (n: string) => (n || '?').split(/[\s.@]+/).filter(Boolean).slice(0, 2).map(w => w[0].toLocaleUpperCase('tr')).join('');
const when = computed(() => { const d = new Date(m.value.date); return `${dm(d.getDate(), AY[d.getMonth()])} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; });

onMounted(async () => { try { full.value = await readMessage(props.folder, props.uid); } catch (e: any) { err.value = String(e?.message || e).includes('not_found') ? t('message.notFound') : t('message.openFailed', { error: e?.message || e }); } });
async function toggleStar() { flagged.value = !flagged.value; try { await setFlag(props.folder, props.uid, 'flagged', flagged.value); props.summary.flagged = flagged.value; toast(flagged.value ? t('message.starred') : t('message.unstarred')); } catch { flagged.value = !flagged.value; toast(t('common.failed')); } }
async function markUnread() { try { await setFlag(props.folder, props.uid, 'seen', false); props.summary.unread = true; toast(t('message.markedUnread')); $navigateBack(); } catch { toast(t('common.failed')); } }
async function move(target: string, msg: string) { try { await moveTo(props.folder, props.uid, target); toast(msg); mail.items = mail.items.filter(x => x.uid !== props.uid); $navigateBack(); } catch { toast(t('message.moveFailed')); } }
const quote = () => `\n\n${who.value}:\n` + (full.value?.text || '').split('\n').slice(0, 40).map((l: string) => '> ' + l).join('\n');
function reply() { const s = m.value.subject || ''; $navigateTo(Compose, { props: { title: t('message.reply'), to: m.value.from?.email || '', subject: s.startsWith('Re:') ? s : 'Re: ' + s, body: quote() } }); }
function forward() { const s = m.value.subject || ''; $navigateTo(Compose, { props: { title: t('message.forward'), subject: s.startsWith('Fwd:') ? s : 'Fwd: ' + s, body: `\n\n---------- ${t('message.forwardedHeader')} ----------\n${t('mail.from')}: ${who.value}\n${t('mail.subject')}: ${s}\n\n${full.value?.text || ''}` } }); }
</script>

<style scoped>
.acct { color: var(--acc-text); }
.mailbox { background-color: var(--surface); border-radius: 20; border-width: 1; border-color: var(--edge); padding: 16; }
.av { width: 44; height: 44; border-radius: 22; background-color: var(--sunken); text-align: center; font-family: "Onest-SemiBold"; color: var(--fg); }
.rl { background-color: var(--sunken); border-radius: 10; padding: 10 12; margin-top: 8; }
.mb { border-top-width: 1; border-color: var(--line); margin-top: 14; padding-top: 14; }
.body { font-size: 15; line-height: 4; color: var(--fg); }
.rbar { padding: 10 16 14 16; background-color: var(--bg); }
.pill { height: 52; border-radius: 26; background-color: var(--sunken); }
</style>
