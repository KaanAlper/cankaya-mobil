<template>
  <Page actionBarHidden="true" @navigatingFrom="autosave">
    <GridLayout rows="auto, *">
      <GridLayout row="0" columns="auto, *, auto" padding="6 8 4 8">
        <Icon col="0" name="x" :size="22" padding="10" @tap="$navigateBack()" />
        <Label col="1" :text="title || t('mail.new')" class="w6" fontSize="17" verticalAlignment="center" marginLeft="4" />
        <Icon col="2" name="send" :size="21" padding="10" class="acct" @tap="send" />
      </GridLayout>
      <ScrollView row="1">
        <StackLayout padding="0 16 16 16">
          <GridLayout columns="58, *" class="fl"><Label :text="t('mail.from')" class="s" verticalAlignment="center" /><Label col="1" :text="fromAddr" class="muted" textWrap="true" /></GridLayout>
          <GridLayout columns="58, *, auto" class="fl"><Label :text="t('mail.to')" class="s" verticalAlignment="center" /><TextField col="1" v-model="to" keyboardType="email" autocapitalizationType="none" autocorrect="false" class="tin" /><Icon col="2" name="down" :size="18" class="faint" @tap="ccOpen = !ccOpen" padding="6" /></GridLayout>
          <template v-if="ccOpen">
            <GridLayout columns="58, *" class="fl"><Label :text="t('mail.cc')" class="s" verticalAlignment="center" /><TextField col="1" v-model="cc" keyboardType="email" autocapitalizationType="none" class="tin" /></GridLayout>
            <GridLayout columns="58, *" class="fl"><Label :text="t('mail.bcc')" class="s" verticalAlignment="center" /><TextField col="1" v-model="bcc" keyboardType="email" autocapitalizationType="none" class="tin" /></GridLayout>
          </template>
          <TextField v-model="subject" :hint="t('mail.subject')" class="tin fl" />
          <TextView v-model="body" :hint="t('compose.bodyHint')" class="tin" minHeight="260" />
        </StackLayout>
      </ScrollView>
      <ActivityIndicator v-if="busy" row="1" busy="true" verticalAlignment="center" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t } from '../../lib/i18n';
import { ref, $navigateBack } from 'nativescript-vue';
import Icon from '../../components/Icon.vue';
import { sendMail, saveDraft, mailUser } from '../../lib/mail';
import { state } from '../../lib/data';
import { toast } from '../../lib/nav';

const props = defineProps<{ title?: string; to?: string; subject?: string; body?: string }>();
const to = ref(props.to || ''), cc = ref(''), bcc = ref(''), subject = ref(props.subject || ''), body = ref(props.body || '');
const ccOpen = ref(false), busy = ref(false);
const fromAddr = `${mailUser(state.summary.profile.ogrenci_no)}@student.cankaya.edu.tr`;
let sent = false;
const valid = (s: string) => s.split(/[,;]/).map(x => x.trim()).filter(Boolean).every(x => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x));

async function send() {
  if (!to.value.trim() || !valid(to.value) || (cc.value && !valid(cc.value)) || (bcc.value && !valid(bcc.value))) { toast(t('compose.checkRecipient')); return; }
  busy.value = true;
  try { await sendMail({ to: to.value, cc: cc.value, bcc: bcc.value, subject: subject.value, body: body.value, fromName: `${state.summary.profile.ad} ${state.summary.profile.soyad}` }); sent = true; toast(t('compose.sent')); $navigateBack(); }
  catch (e: any) { toast(t('compose.sendFailed', { error: e?.message || e })); }
  finally { busy.value = false; }
}
// Kapatırken bir alan doluysa Taslaklar'a kaydedilir (sunucuda, webmail'de de görünür).
function autosave() {
  if (sent || ![to, cc, bcc, subject, body].some(r => r.value.trim()) || (body.value === (props.body || '') && !to.value && subject.value === (props.subject || ''))) return;
  saveDraft({ to: to.value, subject: subject.value, body: body.value }).then(() => toast(t('compose.draftSaved')), () => toast(t('compose.draftFailed')));
}
</script>

<style scoped>
.acct { color: var(--acc-text); }
.fl { border-bottom-width: 1; border-color: var(--line); min-height: 48; }
.tin { border-width: 0; background-color: transparent; color: var(--fg); placeholder-color: var(--faint); font-size: 16; padding: 12 0; }
</style>
