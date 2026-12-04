<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('ev.form.' + kind)" />
      <ScrollView row="1">
        <StackLayout padding="0 16 32 16">
          <StackLayout class="list">
            <StackLayout v-for="(r, i) in rowsOf" :key="i" class="row" :class="{ last: i === rowsOf.length - 1 }">
              <Label :text="t(r[0])" class="s" /><Label :text="r[1]" class="t" fontFamily="Onest-Regular" textWrap="true" marginTop="2" />
            </StackLayout>
          </StackLayout>
          <GridLayout v-if="row.can_cancel" class="out" marginTop="16" @tap="act('cancel')"><Label :text="t('ev.cancelItem')" class="outt" /></GridLayout>
          <GridLayout v-if="row.can_delete" class="out bad" marginTop="10" @tap="act('delete')"><Label :text="t('message.delete')" class="outt badt" /></GridLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// İptal: POST events/{stands|tours}/cancel { id }; silme: POST events/<tür>/delete { id } (portaldaki ve(c, o, action)).
import { computed, $navigateBack } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import { post } from '../../lib/data';
import { t } from '../../lib/i18n';
import { toast } from '../../lib/nav';
import { detail, evError, EP, Kind, summary } from '../../lib/events';
const props = defineProps<{ kind: Kind; row: any; onDone?: () => void }>();
const rowsOf = computed(() => detail(props.kind, props.row));
async function act(a: 'cancel' | 'delete') {
  const ep = a === 'cancel' ? EP[props.kind].cancel : EP[props.kind].delete; if (!ep) return;
  if (!(await Dialogs.confirm({ title: summary(props.kind, props.row).title, message: a === 'cancel' ? t('ev.confirmCancel') : t('ev.confirmDelete'), okButtonText: t('dm.yes'), cancelButtonText: t('dm.no') }))) return;
  try { await post(ep, { id: props.row.id }); toast(a === 'cancel' ? t('ev.cancelled') : t('ev.deleted')); props.onDone?.(); $navigateBack(); }
  catch (e: any) { Dialogs.alert({ title: t('common.failed'), message: evError(e), okButtonText: t('common.ok') }); }
}
</script>

<style scoped>
.out { border-width: 1; border-color: var(--line); border-radius: 12; height: 46; }
.out.bad { border-color: var(--bad); }
.outt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--fg); text-align: center; vertical-align: center; }
.badt { color: var(--bad); }
</style>
