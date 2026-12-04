<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, auto, *, auto">
      <PageHead row="0" :title="t('photo.cropTitle')" />
      <Label row="1" :text="t('photo.cropHint')" class="s" textWrap="true" margin="0 16 12 16" />
      <!-- Çerçeve: dışına taşan görüntü kırpılır (Android üst görünüme göre keser). -->
      <AbsoluteLayout row="2" :width="W" :height="H" class="frame" horizontalAlignment="center" verticalAlignment="top" @pan="onPan" @pinch="onPinch">
        <Image v-if="src" :src="src" :left="c.x" :top="c.y" :width="iw * c.scale" :height="ih * c.scale" stretch="fill" />
      </AbsoluteLayout>
      <StackLayout row="3" class="bar">
        <GridLayout columns="*, *" marginBottom="10">
          <GridLayout col="0" class="out" marginRight="5" @tap="zoom(-0.25)"><Label text="−" class="outt" /></GridLayout>
          <GridLayout col="1" class="out" marginLeft="5" @tap="zoom(0.25)"><Label text="+" class="outt" /></GridLayout>
        </GridLayout>
        <GridLayout class="btn" :opacity="busy ? 0.6 : 1" @tap="upload"><Label :text="busy ? t('photo.uploading') : t('photo.upload')" class="btnt" /></GridLayout>
      </StackLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, $navigateBack } from 'nativescript-vue';
import { Dialogs, ImageSource, Screen } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import { post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { initCrop, clampPos, zoomTo, sourceRect, render, Crop } from '../../lib/photo';
import { photoError } from '../../lib/personal';

const props = defineProps<{ bitmap: any; onDone?: () => void }>();
// Çerçeve 3:4, ekran genişliğine göre (portaldaki 300×400 ile aynı oran).
const W = Math.min(300, Screen.mainScreen.widthDIPs - 64), H = Math.round(W * 4 / 3);
const iw = props.bitmap.getWidth(), ih = props.bitmap.getHeight();
const src = ref<any>(new ImageSource(props.bitmap));
const c = ref<Crop>(initCrop(iw, ih, W, H));
const busy = ref(false);
let start = { x: 0, y: 0 }, startScale = 1;
function onPan(e: any) {
  if (e.state === 1) start = { x: c.value.x, y: c.value.y };
  c.value = { ...c.value, ...clampPos(start.x + e.deltaX, start.y + e.deltaY, iw, ih, c.value.scale, W, H) };
}
function onPinch(e: any) {
  if (e.state === 1) startScale = c.value.scale;
  c.value = zoomTo(c.value, startScale * e.scale, iw, ih, W, H);
}
// Kaydırıcı yerine −/+ (portalda ±0.25, 1×–4× arası).
const zoom = (d: number) => { const k = c.value.scale / c.value.min; c.value = zoomTo(c.value, c.value.min * Math.min(4, Math.max(1, k + d)), iw, ih, W, H); };
async function upload() {
  if (busy.value) return; busy.value = true;
  try {
    const content = render(props.bitmap, sourceRect(c.value, iw, ih, W, H));
    await post('photo', { content });
    props.onDone?.();
    await Dialogs.alert({ title: t('photo.uploadedTitle'), message: t('photo.code.created'), okButtonText: t('common.ok') });
    $navigateBack();
  } catch (e: any) { Dialogs.alert({ title: t('photo.errTitle'), message: photoError(e), okButtonText: t('common.ok') }); }
  finally { busy.value = false; }
}
</script>

<style scoped>
.frame { background-color: #ffffff; border-width: 2; border-color: var(--acc); }
.bar { padding: 12 16 16 16; }
.out { border-width: 1; border-color: var(--line); border-radius: 12; height: 44; }
.outt { font-family: "Onest-SemiBold"; font-size: 20; color: var(--fg); text-align: center; vertical-align: center; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
