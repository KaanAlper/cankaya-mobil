<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" title="Duyurular" :sub="`${state.announcements.length} duyuru e-postası`" />
      <ScrollView row="1">
        <StackLayout padding="0 16 24 16">
          <StackLayout class="list">
            <StackLayout v-for="(a, i) in state.announcements" :key="i" class="row" :class="{ last: i === state.announcements.length - 1 }">
              <Label :text="a.subject" class="t" textWrap="true" />
              <Label :text="`${dLong(a.date)} ${a.date.slice(0, 4)}`" class="s num" />
            </StackLayout>
          </StackLayout>
          <Label text="E-postaların tamamı Posta sekmesinde ve webmailstudent.cankaya.edu.tr adresinde." class="s" textWrap="true" marginTop="10" />
        </StackLayout>
      </ScrollView>
    </GridLayout>
  </Page>
</template>
<script setup lang="ts">
import PageHead from '../../components/PageHead.vue';
import { state } from '../../lib/data';
import { dLong } from '../../lib/format';
</script>
