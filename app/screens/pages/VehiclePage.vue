<template>
  <Page actionBarHidden="true" @navigatedTo="onBackHere">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('more.vehicle')" />
      <PullToRefresh row="1" @refresh="onRefresh">
        <ScrollView>
          <StackLayout padding="0 16 24 16">
            <ActivityIndicator v-if="!d && busy" busy="true" marginTop="30" />
            <Label v-else-if="!d" :text="t('common.loadFailed')" class="card muted" textWrap="true" @tap="load" />
            <template v-else>
              <Label v-if="d.on_behalf" :text="t('veh.readOnly')" class="banner" textWrap="true" />
              <Label v-else-if="!d.kvkk_ok" :text="t('veh.kvkkMissing')" class="banner warn" textWrap="true" @tap="goApprovals" />

              <StackLayout class="list soft">
                <GridLayout columns="*, auto" class="row" @tap="addPlate"><StackLayout col="0"><Label :text="t('veh.plateCard')" class="t" /><Label :text="t('veh.plateCardText')" class="s" textWrap="true" /></StackLayout><Icon col="1" name="right" :size="18" class="faint" /></GridLayout>
                <GridLayout columns="*, auto" class="row" @tap="addSticker"><StackLayout col="0"><Label :text="t('veh.stickerCard')" class="t" /><Label :text="t('veh.stickerCardText')" class="s" textWrap="true" /></StackLayout><Icon col="1" name="right" :size="18" class="faint" /></GridLayout>
                <GridLayout columns="*, auto, auto" class="row last" @tap="showPenalties">
                  <StackLayout col="0"><Label :text="t('veh.penaltyCard')" class="t" /><Label :text="t('veh.penaltyCardText')" class="s" textWrap="true" /></StackLayout>
                  <Label v-if="d.penalties?.length" col="1" :text="String(d.penalties.length)" class="count" />
                  <Icon col="2" name="right" :size="18" class="faint" />
                </GridLayout>
              </StackLayout>

              <Label :text="t('veh.myPlates')" class="h2" />
              <StackLayout v-if="d.plates?.length" class="list">
                <StackLayout v-for="(p, i) in d.plates" :key="p.id" class="row" :class="{ last: i === d.plates.length - 1 }">
                  <GridLayout columns="*, auto">
                    <Label col="0" :text="p.plate || '—'" class="t w6 num" />
                    <Label col="1" :text="STATUS[p.status] ? t(STATUS[p.status]) : '—'" class="tag" :class="{ acc: p.status === 'approved' }" />
                  </GridLayout>
                  <Label :text="[p.description, p.added_at && fd(p.added_at)].filter(Boolean).join(' · ')" class="s" textWrap="true" />
                  <Label v-if="p.reject_reason" :text="p.reject_reason" class="s bad" textWrap="true" />
                  <Label v-if="d.can_submit" :text="t('message.delete')" class="link bad" @tap="delPlate(p)" />
                </StackLayout>
              </StackLayout>
              <Label v-else :text="t('veh.noPlates')" class="card muted" textWrap="true" />

              <Label :text="t('veh.myStickers')" class="h2" />
              <StackLayout v-if="d.stickers?.length" class="list">
                <StackLayout v-for="(s, i) in d.stickers" :key="i" class="row" :class="{ last: i === d.stickers.length - 1 }">
                  <GridLayout columns="*, auto">
                    <Label col="0" :text="`${s.plate || '—'} · ${s.year || ''}`" class="t w6 num" />
                    <Label col="1" :text="s.approved ? t('veh.approved') : t('veh.waiting')" class="tag" :class="{ acc: s.approved }" />
                  </GridLayout>
                  <Label :text="[s.brand_model, s.created_at && fd(s.created_at), s.sticker_no && t('veh.stickerNo', { no: s.sticker_no })].filter(Boolean).join(' · ')" class="s" textWrap="true" />
                </StackLayout>
              </StackLayout>
              <Label v-else :text="t('veh.noStickers')" class="card muted" textWrap="true" />
              <Label :text="t('veh.printNote')" class="s" textWrap="true" marginTop="10" />
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, onMounted, $navigateTo } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import Icon from '../../components/Icon.vue';
import PlateForm from './PlateForm.vue';
import StickerForm from './StickerForm.vue';
import InfoPage from './InfoPage.vue';
import { api, post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { dLong } from '../../lib/format';
import { toast } from '../../lib/nav';
import { vehError } from '../../lib/vehicle';

const STATUS: Record<string, string> = { pending: 'veh.status.pending', approved: 'veh.status.approved', rejected: 'veh.status.rejected' };
const d = ref<any>(null), busy = ref(false);
const fd = (s: string) => `${dLong(String(s).slice(0, 10))} ${String(s).slice(0, 4)}`;
let dirty = false;
async function load() { busy.value = true; try { d.value = await api('vehicle', true, false); } catch {} finally { busy.value = false; } }
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
function onBackHere() { if (dirty) { dirty = false; load(); } }
const info = (msg: string) => Dialogs.alert({ title: t('veh.infoTitle'), message: msg, okButtonText: t('common.ok') });
const goApprovals = () => $navigateTo(InfoPage, { props: { title: 'more.approvals' } });
// Ön koşullar portaldakiyle aynı sırada.
function addPlate() {
  if (d.value?.can_submit !== true) return info(t('veh.readOnly'));
  if (!d.value.can_add_plate) return info(t('veh.code.max_plates'));
  $navigateTo(PlateForm, { props: { onDone: () => (dirty = true) } });
}
function addSticker() {
  if (!d.value?.kvkk_ok) return Dialogs.alert({ title: t('veh.stickerNotPossible'), message: t('veh.code.kvkk_required'), okButtonText: t('common.ok') });
  if (d.value.can_submit !== true) return info(t('veh.readOnly'));
  if (!d.value.can_request_sticker) return info(t('veh.code.no_semester'));
  $navigateTo(StickerForm, { props: { status: d.value, onDone: () => (dirty = true) } });
}
function showPenalties() {
  const p = d.value?.penalties || [];
  Dialogs.alert({ title: t('veh.penalties'), message: p.length ? p.map((x: any) => `${x.plate || '—'} · ${x.article || '—'} · ${x.date ? fd(x.date) : '—'} · ${t('veh.points', { n: x.points ?? '—' })}`).join('\n\n') : t('veh.noPenalties'), okButtonText: t('common.ok') });
}
async function delPlate(p: any) {
  if (!(await Dialogs.confirm({ title: t('veh.deleteTitle'), message: `${p.plate} — ${t('veh.deleteText')}`, okButtonText: t('message.delete'), cancelButtonText: t('common.cancel') }))) return;
  try { await post('vehicle/plates/delete', { id: p.id }); toast(t('veh.code.plate_deleted')); }
  catch (e: any) { Dialogs.alert({ title: t('veh.err.delete'), message: vehError(e), okButtonText: t('common.ok') }); }
  finally { await load(); }
}
onMounted(load);
</script>

<style scoped>
.banner { background-color: var(--sunken); color: var(--fg); border-radius: 10; padding: 12 14; margin-bottom: 12; font-size: 14; }
.banner.warn { color: var(--warn); }
.count { background-color: var(--bad); color: #ffffff; border-radius: 10; padding: 1 7; font-size: 12; margin-right: 6; vertical-align: center; }
.bad { color: var(--bad); }
.link { font-size: 14; font-family: "Onest-Medium"; margin-top: 6; }
</style>
