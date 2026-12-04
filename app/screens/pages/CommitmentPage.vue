<template>
  <!-- Taşıt pulu taahhütnamesi: resmi metin Türkçe aslıyla; sonuna kadar okunmadan kabul edilemez (portaldaki gibi). -->
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *, auto">
      <PageHead row="0" :title="t('veh.commitTitle')" />
      <ScrollView row="1" @scroll="onScroll" @loaded="onScroll">
        <StackLayout padding="0 16 24 16">
          <Label v-if="i18n.lang !== 'tr'" :text="t('veh.officialTurkish')" class="s" textWrap="true" marginBottom="10" />
          <Label text="AÇIKLAMALAR" class="w7" marginBottom="6" />
          <Label v-for="(x, i) in EXPLANATIONS" :key="'a' + i" :text="`${i + 1}. ${x}`" class="p" textWrap="true" />
          <Label text="TAAHHÜTNAME" class="w7" marginTop="14" marginBottom="6" />
          <Label :text="intro" class="p" textWrap="true" />
          <Label v-for="(x, i) in COMMITMENTS" :key="'t' + i" :text="`${i + 1}. ${x}`" class="p" textWrap="true" />
          <Label :text="COMMIT_TAIL" class="p" textWrap="true" />
        </StackLayout>
      </ScrollView>
      <StackLayout row="2" class="bar">
        <Label v-if="!read" :text="t('veh.readToEnd')" class="s" textAlignment="center" marginBottom="8" />
        <GridLayout columns="*, *">
          <GridLayout col="0" class="no" marginRight="5" @tap="done(false)"><Label :text="t('veh.reject')" class="bt bad" /></GridLayout>
          <GridLayout col="1" class="yes" marginLeft="5" :opacity="read ? 1 : 0.4" @tap="read && done(true)"><Label :text="t('veh.accept')" class="bt ink" /></GridLayout>
        </GridLayout>
      </StackLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, $navigateBack } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import { t, i18n } from '../../lib/i18n';
import { EXPLANATIONS, COMMITMENTS, COMMIT_TAIL } from '../../lib/vehicle';
const props = defineProps<{ intro: string; onResult: (ok: boolean) => void }>();
const read = ref(false);
function onScroll(e: any) { const sv = e.object; if (sv.scrollableHeight - (e.scrollY ?? sv.verticalOffset) <= 8) read.value = true; }
function done(ok: boolean) { props.onResult(ok); $navigateBack(); }
</script>

<style scoped>
.p { font-size: 14; color: var(--fg); margin-bottom: 8; line-height: 3; }
.bar { padding: 10 16 14 16; border-top-width: 1; border-color: var(--line); background-color: var(--bg); }
.no { border-width: 1; border-color: var(--bad); border-radius: 12; height: 46; }
.yes { background-color: var(--acc); border-radius: 12; height: 46; }
.bt { font-family: "Onest-SemiBold"; font-size: 15; text-align: center; vertical-align: center; }
.bad { color: var(--bad); }
.ink { color: var(--acc-ink); }
</style>
