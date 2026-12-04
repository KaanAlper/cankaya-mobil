<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="x.subject || t('hd.detail')" />
      <ScrollView row="1" ref="sv">
        <StackLayout padding="0 16 32 16">
          <StackLayout class="list">
            <GridLayout v-for="(r, i) in meta" :key="r[0]" columns="*, auto" class="row" :class="{ last: i === meta.length - 1 }">
              <Label col="0" :text="t(r[0])" class="s" verticalAlignment="center" />
              <Label col="1" :text="r[1]" class="t num" textWrap="true" maxWidth="220" textAlignment="right" marginLeft="12" />
            </GridLayout>
          </StackLayout>

          <Label :text="t('hd.messages')" class="h2" />
          <Label v-if="!x.messages?.length" :text="t('hd.noMessages')" class="card muted" />
          <StackLayout v-for="(m, i) in x.messages || []" :key="i" class="msg" :class="{ me: m.mine }" :horizontalAlignment="m.mine ? 'right' : 'left'">
            <Label :text="`${m.sender || '—'} · ${fdt(m.at)}`" class="s" />
            <Label :text="m.text" class="t" fontFamily="Onest-Regular" textWrap="true" marginTop="2" />
          </StackLayout>

          <TextView v-model="reply" :hint="t('hd.yourMessage')" :maxLength="4000" class="inp" minHeight="90" marginTop="12" />
          <Label v-if="replyErr" :text="replyErr" class="err" marginTop="4" />
          <GridLayout class="btn" marginTop="10" :opacity="sending ? 0.6 : 1" @tap="send"><Label :text="sending ? t('iban.saving') : t('hd.send')" class="btnt" /></GridLayout>

          <Label :text="t('hd.history')" class="h2" />
          <StackLayout class="list">
            <Label v-for="(h, i) in x.history || []" :key="i" :text="h.text" class="row t" fontFamily="Onest-Regular" :class="{ last: i === x.history.length - 1 }" textWrap="true" />
            <Label v-if="!x.history?.length" :text="t('common.noRecords')" class="row last muted" />
          </StackLayout>

          <GridLayout v-if="x.can_delete" class="del" marginTop="20" @tap="remove"><Label :text="t('hd.delete')" class="delt" /></GridLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki ayrıntı penceresi: POST helpdesk/tickets/reply { ticket_id, message }, POST helpdesk/tickets/delete { ticket_id }.
import { ref, computed, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import { api, post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { dLong } from '../../lib/format';
import { hdError } from '../../lib/helpdesk';
import { toast } from '../../lib/nav';

const props = defineProps<{ ticket: any; onDone?: () => void }>();
const x = ref<any>(props.ticket);
const reply = ref(''), replyErr = ref(''), sending = ref(false), sv = ref<any>(null);
const v = (s: any) => (s == null || String(s).trim() === '' ? '—' : String(s));
const fd = (s: string) => (s ? `${dLong(String(s).slice(0, 10))} ${String(s).slice(0, 4)}` : '—');
const fdt = (s: string) => (s ? fd(s) + (String(s).length > 15 ? ' ' + String(s).slice(11, 16) : '') : '—');
const meta = computed(() => [['hd.trackNo', v(x.value.trackid)], ['hd.f.category', [x.value.category, x.value.type].filter(Boolean).join(' / ') || '—'], ['hd.f.building', [x.value.building, x.value.room].filter(Boolean).join(' · ') || '—'], ['hd.priority', v(x.value.priority)], ['hd.due', x.value.due_date ? fd(x.value.due_date) : '—'], ['hd.status', v(x.value.status)]]);

async function refresh() {
  try { const d = await api('helpdesk/tickets', true, false); const n = (d?.tickets || []).find((y: any) => y.id === x.value.id); if (n) x.value = n; } catch {}
}
async function send() {
  if (sending.value) return;
  const msg = String(reply.value || '').replace(/\r\n?/g, '\n').trim();
  replyErr.value = !msg ? t('hd.v.reply') : msg.length > 4000 ? t('hd.v.max', { n: 4000 }) : '';
  if (replyErr.value) return;
  sending.value = true;
  try { await post('helpdesk/tickets/reply', { ticket_id: x.value.id, message: msg }); reply.value = ''; toast(t('hd.replied')); props.onDone?.(); await refresh(); }
  catch (e: any) { Dialogs.alert({ title: t('hd.err.replyTitle'), message: hdError(e), okButtonText: t('common.ok') }); }
  finally { sending.value = false; }
}
async function remove() {
  if (!(await Dialogs.confirm({ title: t('hd.delete'), message: t('hd.deleteConfirm', { id: v(x.value.trackid) }), okButtonText: t('message.delete'), cancelButtonText: t('common.cancel') }))) return;
  try { await post('helpdesk/tickets/delete', { ticket_id: x.value.id }); toast(t('hd.deleted')); props.onDone?.(); $navigateBack(); }
  catch (e: any) { Dialogs.alert({ title: t('hd.err.deleteTitle'), message: hdError(e), okButtonText: t('common.ok') }); }
}
</script>

<style scoped>
.msg { background-color: var(--surface); border-width: 1; border-color: var(--edge); border-radius: 12; padding: 10 12; margin-bottom: 8; max-width: 300; }
.msg.me { background-color: var(--sunken); border-color: var(--sunken); }
.inp { background-color: var(--sunken); border-radius: 10; padding: 12; font-size: 15; color: var(--fg); placeholder-color: var(--faint); }
.err { color: var(--bad); font-size: 13; }
.btn { background-color: var(--acc); border-radius: 12; height: 46; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
.del { border-width: 1; border-color: var(--bad); border-radius: 12; height: 46; }
.delt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--bad); text-align: center; vertical-align: center; }
</style>
