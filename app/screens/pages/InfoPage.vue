<template>
  <Page actionBarHidden="true" @navigatedTo="onNav">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t(title)" />
      <PullToRefresh row="1" @refresh="onRefresh">
        <ScrollView>
          <StackLayout padding="0 16 24 16">
            <ActivityIndicator v-if="busy && !sections" busy="true" marginTop="30" />
            <Label v-else-if="err" :text="err" class="card muted" textWrap="true" />
            <template v-else-if="sections">
              <StackLayout v-for="(sec, si) in sections" :key="si">
                <Label v-if="sec.h" :text="sec.h" class="h2" :marginTop="si ? 22 : 0" />
                <StackLayout v-if="sec.rows.length" class="list">
                  <GridLayout v-for="(r, i) in sec.rows" :key="i" columns="*, auto" class="row" :class="{ last: i === sec.rows.length - 1 }">
                    <StackLayout col="0"><Label :text="r.t" class="t" textWrap="true" /><Label v-if="r.s" :text="r.s" class="s" textWrap="true" /></StackLayout>
                    <Label v-if="r.v" col="1" :text="r.v" class="w6 num" textWrap="true" marginLeft="12" verticalAlignment="center" maxWidth="180" textAlignment="right" />
                  </GridLayout>
                </StackLayout>
                <Label v-else :text="sec.empty || t('common.noRecords')" class="card muted" textWrap="true" />
                <Label v-if="sec.note" :text="sec.note" class="s" textWrap="true" marginTop="6" />
              </StackLayout>
              <!-- Kişisel bilgiler: adres ekleme ve fotoğraf -->
              <StackLayout v-if="title === 'more.personalInfo'" class="list soft" marginTop="16">
                <GridLayout columns="*, auto" class="row" @tap="openAddress"><Label col="0" :text="t('addr.add')" class="t" /><Icon col="1" name="right" :size="16" class="faint" /></GridLayout>
                <GridLayout columns="*, auto" class="row last" @tap="openPhoto"><Label col="0" :text="t('photo.title')" class="t" /><Icon col="1" name="right" :size="16" class="faint" /></GridLayout>
              </StackLayout>
              <IbanCard v-if="title === 'more.fees'" :current="raw?.iban || null" @saved="load" />
              <Label v-if="page.note" :text="t(page.note)" class="s" textWrap="true" marginTop="14" />
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, $navigateTo } from 'nativescript-vue';
import { t } from '../../lib/i18n';
import PageHead from '../../components/PageHead.vue';
import IbanCard from '../../components/IbanCard.vue';
import Icon from '../../components/Icon.vue';
import AddressForm from './AddressForm.vue';
import PhotoPage from './PhotoPage.vue';
import { api } from '../../lib/data';
import { PAGES, Section } from '../../lib/infopages';

const props = defineProps<{ title: string }>();
const page = PAGES[props.title];
const raw = ref<any>(null);
const busy = ref(false), err = ref('');
let dirty = false;
const onNav = () => { if (dirty) { dirty = false; load(); } };
const openAddress = () => $navigateTo(AddressForm, { props: { onDone: () => (dirty = true) } });
const openPhoto = () => $navigateTo(PhotoPage);
// Bölümler yanıttan her çizimde kurulur: dil değişince metinler de değişir.
const sections = computed<Section[] | null>(() => { try { return raw.value ? page.build(raw.value) : null; } catch { return null; } });
async function load() {
  busy.value = true; err.value = '';
  try { raw.value = await api(page.endpoint, true, false); } // hassas sayfalar cihaza yazılmaz
  catch (e: any) { if (!raw.value) err.value = t('common.loadFailed'); }
  finally { busy.value = false; }
}
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
onMounted(load);
</script>
