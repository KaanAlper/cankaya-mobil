<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('more.healthAppointments')" />
      <PullToRefresh row="1" @refresh="onRefresh">
        <ScrollView>
          <StackLayout padding="0 16 24 16">
            <ActivityIndicator v-if="!info && busy" busy="true" marginTop="30" />
            <Label v-else-if="!info" :text="err || t('common.loadFailed')" class="card muted" textWrap="true" />
            <template v-else>
              <!-- Durum (portaldaki HealthView ile aynı sırada) -->
              <Label v-if="closedMsg" :text="closedMsg" class="banner bad" textWrap="true" />
              <Label v-if="info.partial_leave && info.state !== 'closed'" :text="t('health.reason.partial_leave')" class="banner warn" textWrap="true" />
              <Label v-if="info.state === 'has_today'" :text="t('health.hasToday')" class="banner" textWrap="true" />
              <Label v-if="info.state === 'open' && !info.can_submit" :text="t('health.readOnly')" class="banner" textWrap="true" />
              <Label v-if="canTake && !anyFree" :text="t('health.noSlot')" class="banner" textWrap="true" />

              <!-- Saat seçimi -->
              <template v-if="canTake && anyFree">
                <Label :text="t('health.pickFor', { date: fd(info.today) })" class="h2" marginTop="4" />
                <FlexboxLayout flexWrap="wrap" class="card" padding="10">
                  <Label v-for="s in info.slots" :key="s.time" :text="s.time" class="slot num" :class="{ free: s.available, on: picked === s.time }" @tap="s.available && (picked = s.time)" />
                </FlexboxLayout>
                <GridLayout class="btn" marginTop="12" :opacity="!picked || saving ? 0.5 : 1" @tap="take">
                  <Label :text="saving ? t('iban.saving') : picked ? t('health.takeAt', { time: picked }) : t('health.pickFirst')" class="btnt" />
                </GridLayout>
              </template>

              <Label :text="t('health.mine')" class="h2" />
              <StackLayout v-if="info.appointments?.length" class="list">
                <GridLayout v-for="(a, i) in info.appointments" :key="i" columns="auto, *, auto" class="row" :class="{ last: i === info.appointments.length - 1 }">
                  <Label col="0" :text="a.sira_no != null ? `#${a.sira_no}` : '—'" class="w6 num" marginRight="12" verticalAlignment="center" />
                  <StackLayout col="1"><Label :text="`${fd(a.date)} · ${a.time || '—'}`" class="t num" /><Label v-if="a.created_at" :text="t('health.createdAt', { date: fd(a.created_at) + ' ' + String(a.created_at).slice(11, 16) })" class="s num" /></StackLayout>
                  <Label col="2" :text="STATUS[a.status] ? t(STATUS[a.status]) : '—'" class="tag" verticalAlignment="center" />
                </GridLayout>
              </StackLayout>
              <Label v-else :text="t('health.none')" class="card muted" textWrap="true" />
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki HealthView + logic.js ile aynı akış: GET /me/health/appointments, POST { time }.
import { ref, computed, onMounted } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import { api, post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { dLong } from '../../lib/format';

const STATUS: Record<string, string> = { pending: 'health.status.pending', done: 'health.status.done', cancelled: 'health.status.cancelled', in_progress: 'health.status.in_progress', no_show: 'health.status.no_show' };
const REASONS = ['doctor_off', 'doctor_leave', 'partial_leave', 'already_today', 'slot_full', 'weekend', 'slot_past', 'slot_invalid', 'no_semester', 'closed'];
const reason = (r: any) => (typeof r === 'string' && REASONS.includes(r) ? t(`health.reason.${r}`) : null);

const info = ref<any>(null), busy = ref(false), err = ref(''), picked = ref(''), saving = ref(false);
const fd = (s: string) => (s ? `${dLong(String(s).slice(0, 10))} ${String(s).slice(0, 4)}` : '—');
const anyFree = computed(() => (info.value?.slots || []).some((s: any) => s.available === true));
const canTake = computed(() => info.value?.can_submit === true && info.value?.state === 'open');
const closedMsg = computed(() => { const x = info.value; if (!x || x.state !== 'closed') return null; return x.reason === 'closed' ? (x.closed_note || '').trim() || t('health.reason.closed') : reason(x.reason) || t('health.reason.closed'); });

async function load() {
  busy.value = true; err.value = '';
  try { info.value = await api('health/appointments', true, false); } catch { err.value = t('common.loadFailed'); } finally { busy.value = false; }
}
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
async function take() {
  const time = picked.value;
  if (saving.value || !time || !(info.value?.slots || []).some((s: any) => s.time === time && s.available === true)) return;
  if (!(await Dialogs.confirm({ title: t('health.confirmTitle'), message: t('health.confirmText', { time }), okButtonText: t('health.confirm'), cancelButtonText: t('common.cancel') }))) return;
  saving.value = true;
  try {
    const r = await post('health/appointments', { time });
    const no = r?.sira_no;
    Dialogs.alert({ title: t('health.okTitle'), message: Number.isInteger(no) ? t('health.createdNo', { no }) : t('health.created'), okButtonText: t('common.ok') });
    picked.value = '';
  } catch (e: any) {
    const msg = reason(e?.detail) || (e?.status === 403 ? t('common.forbidden') : e?.status === 503 ? t('health.err.unavailable') : t('health.err.generic'));
    Dialogs.alert({ title: t('health.errTitle'), message: msg, okButtonText: t('common.ok') });
  } finally { saving.value = false; await load(); }
}
onMounted(load);
</script>

<style scoped>
.banner { background-color: var(--sunken); color: var(--fg); border-radius: 10; padding: 12 14; margin-bottom: 10; font-size: 14; }
.banner.bad { color: var(--bad); }
.banner.warn { color: var(--warn); }
.slot { width: 64; text-align: center; padding: 9 0; margin: 4; border-radius: 8; font-size: 14; background-color: var(--sunken); color: var(--faint); }
.slot.free { color: var(--fg); background-color: var(--surface); border-width: 1; border-color: var(--line); }
.slot.on { background-color: var(--acc); color: var(--acc-ink); border-color: var(--acc); font-family: "Onest-SemiBold"; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
