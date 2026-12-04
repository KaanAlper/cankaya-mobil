<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('menu.title')" />
      <ScrollView row="1">
        <StackLayout padding="0 16 24 16">
          <GridLayout columns="*, auto" marginBottom="8">
            <Label col="0" :text="today" class="h2" margin="0" verticalAlignment="center" />
            <Label col="1" :text="t('menu.sample')" class="tag" verticalAlignment="center" />
          </GridLayout>
          <StackLayout class="list">
            <template v-for="(m, i) in MENU" :key="i">
              <GridLayout v-if="m[0] === null" columns="*, auto" class="sub-h">
                <Label col="0" :text="t(String(m[1])).toLocaleUpperCase(i18n.lang)" />
                <Label v-if="i === 0" col="1" :text="t('menu.calories')" />
              </GridLayout>
              <GridLayout v-else columns="*, auto" class="row" :class="{ last: i === MENU.length - 1 || MENU[i + 1][0] === null }" padding="9 0">
                <Label col="0" :text="m[0]" class="t" textWrap="true" />
                <Label col="1" :text="String(m[1])" class="s num" verticalAlignment="center" />
              </GridLayout>
            </template>
          </StackLayout>
          <Label :text="t('menu.note')" class="s" textWrap="true" marginTop="14" />
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { t, i18n } from '../../lib/i18n';
import PageHead from '../../components/PageHead.vue';
import { computed } from 'nativescript-vue';
import { MENU } from '../../lib/menu';
import { dLong, today as td } from '../../lib/format';
const today = computed(() => dLong(td()));
</script>
