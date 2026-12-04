<template>
  <Page actionBarHidden="true" @navigatedTo="onBackHere">
    <GridLayout rows="auto, auto, *">
      <PageHead row="0" :title="t('more.events')" />
      <ScrollView row="1" orientation="horizontal" scrollBarIndicatorVisible="false">
        <StackLayout orientation="horizontal" padding="0 16 12 16">
          <Label v-for="k in KINDS" :key="k" :text="`${t('ev.tab.' + k)}  ${count(k)}`" class="chip" :class="{ on: kind === k }" @tap="kind = k" />
        </StackLayout>
      </ScrollView>
      <PullToRefresh row="2" @refresh="onRefresh">
        <ScrollView>
          <StackLayout padding="0 16 24 16">
            <ActivityIndicator v-if="!d && busy" busy="true" marginTop="30" />
            <Label v-else-if="!d" :text="t('common.loadFailed')" class="card muted" textWrap="true" @tap="load" />
            <template v-else>
              <GridLayout class="btn" marginBottom="14" @tap="newItem"><Label :text="t('ev.newItem') + ' · ' + t('ev.form.' + kind)" class="btnt" textWrap="true" /></GridLayout>
              <StackLayout v-if="rows.length" class="list">
                <StackLayout v-for="(r, i) in rows" :key="r.id ?? i" class="row" :class="{ last: i === rows.length - 1 }" @tap="openItem(r)">
                  <GridLayout columns="*, auto">
                    <Label col="0" :text="summary(kind, r).title" class="t" textWrap="true" />
                    <Label v-if="status(kind, r)" col="1" :text="status(kind, r).label" class="tag" :class="{ acc: ['approved', 'active'].includes(status(kind, r).key) }" marginLeft="8" verticalAlignment="top" />
                  </GridLayout>
                  <Label :text="summary(kind, r).sub" class="s" textWrap="true" marginTop="2" />
                </StackLayout>
              </StackLayout>
              <Label v-else :text="t('ev.empty')" class="card muted" textWrap="true" />
              <Label :text="t('ev.documents')" class="h2" />
              <StackLayout class="list soft">
                <GridLayout v-for="(x, i) in DOCS" :key="x.href" columns="*, auto" class="row" :class="{ last: i === DOCS.length - 1 }" @tap="Utils.openUrl(x.href)">
                  <Label col="0" :text="x.title" class="t" textWrap="true" /><Icon col="1" name="right" :size="16" class="faint" />
                </GridLayout>
              </StackLayout>
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki EventsView: GET events → { options, requests, evaluations, cancels, stands, tours, daily_limit }.
import { ref, computed, onMounted, $navigateTo } from 'nativescript-vue';
import { Utils } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import Icon from '../../components/Icon.vue';
import EventForm from './EventForm.vue';
import EventDetail from './EventDetail.vue';
import { api } from '../../lib/data';
import { t } from '../../lib/i18n';
import { KINDS, LIST, DOCS, summary, status, Kind } from '../../lib/events';

const d = ref<any>(null), busy = ref(false), kind = ref<Kind>('request');
const rows = computed(() => (d.value?.[LIST[kind.value]] || []));
const count = (k: Kind) => (d.value?.[LIST[k]] || []).length;
let dirty = false;
async function load() { busy.value = true; try { d.value = await api('events', true, false); } catch {} finally { busy.value = false; } }
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
function onBackHere() { if (dirty) { dirty = false; load(); } }
const newItem = () => $navigateTo(EventForm, { props: { kind: kind.value, options: d.value?.options || {}, onDone: () => (dirty = true) } });
const openItem = (r: any) => $navigateTo(EventDetail, { props: { kind: kind.value, row: r, onDone: () => (dirty = true) } });
onMounted(load);
</script>

<style scoped>
.chip { font-size: 14; padding: 8 12; margin-right: 6; border-radius: 10; background-color: var(--sunken); color: var(--muted); }
.chip.on { background-color: var(--acc); color: var(--acc-ink); font-family: "Onest-SemiBold"; }
.btn { background-color: var(--acc); border-radius: 12; padding: 12 14; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; }
</style>
