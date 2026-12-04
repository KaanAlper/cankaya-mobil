<template>
  <Page actionBarHidden="true" @navigatedTo="onBackHere">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('photo.title')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <ActivityIndicator v-if="!st && busy" busy="true" marginTop="30" />
          <Label v-else-if="!st" :text="t('common.loadFailed')" class="card muted" textWrap="true" @tap="load" />
          <template v-else>
            <GridLayout columns="auto, *" class="card">
              <GridLayout col="0" width="96" height="128" class="ph">
                <Image v-if="latest" :src="latest" stretch="aspectFill" />
                <Label v-else :text="t('photo.none')" class="s" textWrap="true" textAlignment="center" verticalAlignment="center" padding="6" />
              </GridLayout>
              <StackLayout col="1" marginLeft="14" verticalAlignment="center">
                <Label :text="st.latest ? (st.same ? t('photo.yours') : t('photo.latestUploaded')) : t('photo.none')" class="t w6" textWrap="true" />
                <Label v-if="stat" :text="t('photo.status.' + st.latest.status)" class="tag" :class="{ acc: st.latest.status === 'accepted' }" horizontalAlignment="left" marginTop="6" />
                <Label v-if="st.latest?.uploaded_at" :text="t('photo.uploadedAt', { date: fdt(st.latest.uploaded_at) })" class="s" marginTop="6" />
                <Label v-if="st.latest?.decided_at" :text="t('photo.decidedAt', { date: fdt(st.latest.decided_at) })" class="s" />
              </StackLayout>
            </GridLayout>
            <Label v-if="stat" :text="t('photo.note.' + st.latest.status) + (st.latest.reason ? '\n' + t('photo.reason', { r: st.latest.reason }) : '')" class="s" textWrap="true" marginTop="10" />
            <Label :text="t('photo.rulesTitle')" class="h2" />
            <StackLayout class="list">
              <Label v-for="(r, i) in RULES" :key="i" :text="t('photo.rule.' + r)" class="row t" fontFamily="Onest-Regular" :class="{ last: i === RULES.length - 1 }" textWrap="true" />
            </StackLayout>
            <Label v-if="pickErr" :text="pickErr" class="err" textWrap="true" marginTop="10" />
            <GridLayout class="btn" marginTop="16" @tap="choose"><Label :text="st.latest ? t('photo.uploadNew') : t('photo.uploadFirst')" class="btnt" /></GridLayout>
          </template>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki PhotoTab: GET photo → { latest: { status, uploaded_at, decided_at, reason }, accepted, same }; GET photo/latest (görüntü).
import { ref, computed, onMounted, $navigateTo } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import CropPage from './CropPage.vue';
import { api, apiImage } from '../../lib/data';
import { t } from '../../lib/i18n';
import { dLong } from '../../lib/format';
import { pickDocument } from '../../lib/filepick';
import { decode, MIN_SIDE, MAX_MB } from '../../lib/photo';

const RULES = ['recent', 'face', 'background', 'review'];
const st = ref<any>(null), latest = ref<any>(null), busy = ref(false), pickErr = ref('');
const stat = computed(() => ['pending', 'accepted', 'rejected'].includes(st.value?.latest?.status));
const fdt = (s: string) => `${dLong(String(s).slice(0, 10))} ${String(s).slice(0, 4)}${String(s).length > 15 ? ' ' + String(s).slice(11, 16) : ''}`;
let dirty = false;
async function load() {
  busy.value = true;
  try { st.value = await api('photo', true, false); latest.value = st.value?.latest ? await apiImage('photo/latest') : null; } catch {} finally { busy.value = false; }
}
function onBackHere() { if (dirty) { dirty = false; load(); } }
async function choose() {
  pickErr.value = '';
  const f = await pickDocument(['image/jpeg', 'image/png', 'image/webp']); if (!f) return;
  if (f.type && !['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { pickErr.value = t('img.type'); return; }
  if (f.size > MAX_MB * 1024 * 1024) { pickErr.value = t('img.tooLarge', { mb: MAX_MB }); return; }
  const d = decode(f.uri); if (!d) { pickErr.value = t('img.unreadable'); return; }
  if (Math.min(d.bitmap.getWidth(), d.bitmap.getHeight()) * d.scaled < MIN_SIDE) { pickErr.value = t('photo.tooSmall', { n: MIN_SIDE }); return; }
  $navigateTo(CropPage, { props: { bitmap: d.bitmap, onDone: () => (dirty = true) } });
}
onMounted(load);
</script>

<style scoped>
.ph { background-color: var(--sunken); border-radius: 8; }
.err { color: var(--bad); font-size: 13; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
