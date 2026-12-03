<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" title="Yemekhane menüsü" />
      <ScrollView row="1">
        <StackLayout padding="0 16 24 16">
          <GridLayout columns="*, auto" marginBottom="8">
            <Label col="0" :text="today" class="h2" margin="0" verticalAlignment="center" />
            <Label col="1" text="Örnek menü" class="tag" verticalAlignment="center" />
          </GridLayout>
          <StackLayout class="list">
            <template v-for="(m, i) in MENU" :key="i">
              <GridLayout v-if="m[0] === null" columns="*, auto" class="sub-h">
                <Label col="0" :text="String(m[1]).toLocaleUpperCase('tr')" />
                <Label v-if="i === 0" col="1" text="KALORİ" />
              </GridLayout>
              <GridLayout v-else columns="*, auto" class="row" :class="{ last: i === MENU.length - 1 || MENU[i + 1][0] === null }" padding="9 0">
                <Label col="0" :text="m[0]" class="t" textWrap="true" />
                <Label col="1" :text="String(m[1])" class="s num" verticalAlignment="center" />
              </GridLayout>
            </template>
          </StackLayout>
          <Label text="Gerçek menü, yemekhanenin yayınladığı liste uygulamaya bağlanınca burada günlük olarak görünecek." class="s" textWrap="true" marginTop="14" />
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import PageHead from '../../components/PageHead.vue';
import { MENU } from '../../lib/menu';
import { dLong, today as td } from '../../lib/format';
const today = dLong(td());
</script>
