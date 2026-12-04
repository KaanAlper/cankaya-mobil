<template>
  <Page actionBarHidden="true" @navigatedTo="onBackHere">
    <GridLayout rows="auto, auto, *">
      <PageHead row="0" :title="t('more.helpdesk')" />
      <StackLayout row="1" padding="0 16"><Seg :options="[['tickets', 'hd.tab.tickets'], ['faults', 'hd.tab.faults'], ['feedback', 'hd.tab.feedback']]" v-model="tab" @change="v => load(v)" /></StackLayout>
      <PullToRefresh row="2" @refresh="onRefresh">
        <ScrollView>
          <StackLayout padding="0 16 24 16">
            <ActivityIndicator v-if="busy[tab] && !data[tab]" busy="true" marginTop="30" />
            <Label v-else-if="!data[tab]" :text="t('common.loadFailed')" class="card muted" textWrap="true" @tap="load(tab, true)" />

            <!-- Bildirimlerim -->
            <template v-else-if="tab === 'tickets'">
              <GridLayout class="btn" marginBottom="14" @tap="newTicket"><Label :text="t('hd.newTicket')" class="btnt" /></GridLayout>
              <StackLayout v-if="tickets.length" class="list">
                <StackLayout v-for="(x, i) in tickets" :key="x.id" class="row" :class="{ last: i === tickets.length - 1 }" @tap="openTicket(x)">
                  <GridLayout columns="*, auto">
                    <Label col="0" :text="x.subject || '—'" class="t" textWrap="true" />
                    <Label col="1" :text="x.status || '—'" class="tag" marginLeft="8" verticalAlignment="top" />
                  </GridLayout>
                  <Label :text="[x.trackid, [x.category, x.type].filter(Boolean).join(' / '), [x.building, x.room].filter(Boolean).join(' · ')].filter(Boolean).join(' · ')" class="s" textWrap="true" marginTop="2" />
                </StackLayout>
              </StackLayout>
              <Label v-else :text="t('info.helpdesk.none')" class="card muted" textWrap="true" />
            </template>

            <!-- Genel arızalar -->
            <template v-else-if="tab === 'faults'">
              <StackLayout v-if="faults.length" class="list">
                <GridLayout v-for="(f, i) in faults" :key="i" columns="*, auto" class="row" :class="{ last: i === faults.length - 1 }">
                  <StackLayout col="0"><Label :text="f.description" class="t" textWrap="true" /><Label v-if="f.estimated_completion" :text="t('hd.eta', { date: f.estimated_completion })" class="s" /></StackLayout>
                  <Label col="1" :text="f.active ? t('hd.active') : t('hd.passive')" class="tag" marginLeft="8" verticalAlignment="top" />
                </GridLayout>
              </StackLayout>
              <Label v-else :text="t('hd.noFaults')" class="card muted" textWrap="true" />
            </template>

            <!-- Geri bildirimler -->
            <template v-else>
              <Label :text="t('hd.feedbackHint')" class="s" textWrap="true" marginBottom="10" />
              <GridLayout class="btn" marginBottom="14" @tap="newFeedback"><Label :text="t('hd.newFeedback')" class="btnt" /></GridLayout>
              <StackLayout v-if="feedback.length" class="list">
                <StackLayout v-for="(f, i) in feedback" :key="i" class="row" :class="{ last: i === feedback.length - 1 }">
                  <GridLayout columns="*, auto">
                    <Label col="0" :text="f.subject || '—'" class="t" textWrap="true" />
                    <Label col="1" :text="f.state || '—'" class="tag" marginLeft="8" verticalAlignment="top" />
                  </GridLayout>
                  <Label :text="[f.kind, [f.unit, f.department].filter(Boolean).join(' / '), f.date && fd(f.date)].filter(Boolean).join(' · ')" class="s" textWrap="true" marginTop="2" />
                  <Label v-if="f.answer" :text="f.answer" class="answer" textWrap="true" />
                </StackLayout>
              </StackLayout>
              <Label v-else :text="t('hd.noFeedback')" class="card muted" textWrap="true" />
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki HelpDeskView: GET helpdesk/tickets | general-faults | feedback; formlar ayrı sayfada (HelpdeskForm), ayrıntı TicketPage.
import { ref, reactive, computed, onMounted, $navigateTo } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import Seg from '../../components/Seg.vue';
import HelpdeskForm from './HelpdeskForm.vue';
import TicketPage from './TicketPage.vue';
import { api } from '../../lib/data';
import { t } from '../../lib/i18n';
import { dLong } from '../../lib/format';

const PATH: Record<string, string> = { tickets: 'helpdesk/tickets', faults: 'helpdesk/general-faults', feedback: 'helpdesk/feedback' };
const tab = ref('tickets');
const data = reactive<Record<string, any>>({ tickets: null, faults: null, feedback: null });
const busy = reactive<Record<string, boolean>>({});
const tickets = computed(() => data.tickets?.tickets || []);
const faults = computed(() => data.faults?.faults || []);
const feedback = computed(() => data.feedback?.items || []);
const fd = (s: string) => `${dLong(String(s).slice(0, 10))} ${String(s).slice(0, 4)}`;
let dirty = false;

async function load(k: string, force = false) {
  if (!force && data[k]) return;
  busy[k] = true;
  try { data[k] = await api(PATH[k], true, false); } catch {} finally { busy[k] = false; }
}
async function onRefresh(e: any) { await load(tab.value, true); e.object.refreshing = false; }
// Form ya da ayrıntıdan dönünce (kayıt/silme/yanıt olduysa) liste tazelenir.
function onBackHere() { if (dirty) { dirty = false; load('tickets', true); load('feedback', true); } }
const changed = () => { dirty = true; };
const newTicket = () => $navigateTo(HelpdeskForm, { props: { mode: 'ticket', onDone: changed } });
const newFeedback = () => $navigateTo(HelpdeskForm, { props: { mode: 'feedback', onDone: changed } });
const openTicket = (x: any) => $navigateTo(TicketPage, { props: { ticket: x, onDone: changed } });
onMounted(() => load('tickets'));
</script>

<style scoped>
.btn { background-color: var(--acc); border-radius: 12; height: 46; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
.answer { background-color: var(--sunken); border-radius: 8; padding: 8 10; margin-top: 8; font-size: 14; color: var(--fg); }
</style>
