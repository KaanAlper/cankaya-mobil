<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="title" />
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
                <Label v-else :text="sec.empty || 'Kayıt yok.'" class="card muted" textWrap="true" />
              </StackLayout>
              <IbanCard v-if="title === 'Ücret bilgileri'" :current="raw?.iban || null" @saved="load" />
              <Label v-if="page.note" :text="page.note" class="s" textWrap="true" marginTop="14" />
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import IbanCard from '../../components/IbanCard.vue';
import { api } from '../../lib/data';
import { PAGES, Section } from '../../lib/infopages';
import { ApplicationSettings } from '@nativescript/core';

const props = defineProps<{ title: string }>();
const page = PAGES[props.title];
const raw = ref<any>(null);
const sections = ref<Section[] | null>(null), busy = ref(false), err = ref('');
// Önce cihazdaki son yanıt (varsa), sonra sunucudan tazelenir.
const cached = ApplicationSettings.getString('c:' + page.endpoint);
if (cached) try { raw.value = JSON.parse(cached); sections.value = page.build(raw.value); } catch {}
async function load() {
  busy.value = true; err.value = '';
  try { raw.value = await api(page.endpoint); sections.value = page.build(raw.value); }
  catch (e: any) { if (!sections.value) err.value = 'Yüklenemedi. İnternet bağlantını kontrol et.'; }
  finally { busy.value = false; }
}
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
onMounted(load);
</script>
