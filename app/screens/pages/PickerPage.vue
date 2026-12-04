<template>
  <!-- Uzun listeler için aramalı seçim sayfası (ör. 1000+ oda). Kısa listeler açılır kutuyla (openPopover). -->
  <Page actionBarHidden="true">
    <GridLayout rows="auto, auto, *">
      <PageHead row="0" :title="title" />
      <GridLayout row="1" columns="auto, *" class="search" margin="0 16 10 16">
        <Icon col="0" name="search" :size="18" class="faint" marginRight="8" />
        <TextField col="1" v-model="q" :hint="t('picker.search')" class="sin" autocorrect="false" />
      </GridLayout>
      <ListView row="2" :items="shown" separatorColor="transparent" @itemTap="pick" class="lv">
        <template #default="{ item }">
          <GridLayout columns="*, auto" class="prow">
            <Label col="0" :text="item.name" class="t" textWrap="true" />
            <Label v-if="item.id === selected" col="1" text="✓" class="chk" />
          </GridLayout>
        </template>
      </ListView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref, computed, $navigateBack } from 'nativescript-vue';
import PageHead from '../../components/PageHead.vue';
import Icon from '../../components/Icon.vue';
import { t } from '../../lib/i18n';
const props = defineProps<{ title: string; items: { id: any; name: string }[]; selected?: any; onPick: (id: any) => void; none?: string }>();
const q = ref('');
const norm = (s: string) => (s || '').toLocaleLowerCase('tr');
const all = computed(() => (props.none ? [{ id: null, name: props.none }, ...props.items] : props.items));
const shown = computed(() => { const k = norm(q.value.trim()); return k ? all.value.filter(i => norm(i.name).includes(k)) : all.value; });
function pick(e: any) { props.onPick(shown.value[e.index].id); $navigateBack(); }
</script>

<style scoped>
.search { background-color: var(--sunken); border-radius: 12; padding: 0 8 0 12; height: 46; }
.sin { border-width: 0; background-color: transparent; color: var(--fg); placeholder-color: var(--faint); font-size: 15; }
.lv { background-color: transparent; }
.prow { padding: 14 16; border-bottom-width: 1; border-color: var(--line); }
.chk { color: var(--acc-text); font-size: 17; font-family: "Onest-SemiBold"; margin-left: 12; }
</style>
