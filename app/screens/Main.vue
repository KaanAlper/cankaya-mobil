<template>
  <Page actionBarHidden="true">
    <GridLayout rows="*, auto">
      <!-- Sekmeler bir kez oluşur, v-show ile gizlenir: geçişte kaydırma konumu korunur. -->
      <Today row="0" v-show="tab === 'today'" />
      <Placeholder row="0" v-if="tab === 'prog'" title="Program" />
      <Placeholder row="0" v-if="tab === 'notes'" title="Notlar" />
      <Placeholder row="0" v-if="tab === 'mail'" title="Posta" />
      <Placeholder row="0" v-if="tab === 'more'" title="Diğer" />

      <GridLayout row="1" columns="*, *, *, *, *" class="tabbar">
        <StackLayout v-for="(t, i) in TABS" :key="t.id" :col="i" @tap="tab = t.id" :accessibilityLabel="t.label" accessibilityRole="tab">
          <GridLayout class="tabic" :class="{ on: tab === t.id }">
            <Icon :name="t.icon" :size="21" :color="tab === t.id ? '#111111' : dark ? '#a3a3a3' : '#666666'" />
          </GridLayout>
          <Label :text="t.label" class="tab" :class="{ on: tab === t.id }" marginTop="3" />
        </StackLayout>
      </GridLayout>
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
import { ref } from 'nativescript-vue';
import Today from './Today.vue';
import Placeholder from './Placeholder.vue';
import Icon from '../components/Icon.vue';
import { dark } from '../lib/theme';

const TABS = [
  { id: 'today', label: 'Bugün', icon: 'today' },
  { id: 'prog', label: 'Program', icon: 'clock' },
  { id: 'notes', label: 'Notlar', icon: 'book' },
  { id: 'mail', label: 'Posta', icon: 'mail' },
  { id: 'more', label: 'Diğer', icon: 'grid' },
];
const tab = ref('today');
</script>
