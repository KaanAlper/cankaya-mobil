<template>
  <!-- Açılır kutu (openPopover). Kutuyu kullanan her sayfaya bir kez konur; kutu en üstteki sayfada açılır.
       Kapalıyken içi boştur (boş alan dokunuşları alttaki görünümlere geçirir); konum bu alana göre ölçülür. -->
  <GridLayout ref="host">
    <StackLayout v-if="shown" @tap="closePopover" />
    <StackLayout v-if="shown" class="pop" :horizontalAlignment="pop.right ? 'right' : 'left'" :verticalAlignment="pop.above ? 'bottom' : 'top'"
      :marginLeft="pop.right ? 16 : pop.x" :marginRight="16" :marginTop="pop.above ? 0 : pop.top" :marginBottom="pop.above ? pop.bottom : 0" @loaded="popIn">
      <Label :text="pop.title" class="s w6" padding="12 16 6 16" />
      <ScrollView :maxHeight="Math.max(120, pop.maxH - 50)">
        <StackLayout padding="0 0 8 0">
          <template v-for="(it, i) in pop.items" :key="i">
            <Label v-if="typeof it === 'string'" :text="it" class="popi" textWrap="true" />
            <GridLayout v-else columns="32, auto, auto" class="popa" @tap="() => { if (!it.keep) closePopover(); it.run(); }">
              <Icon v-if="it.icon" col="0" :name="it.icon" :size="18" :color="it.danger ? '#e5484d' : undefined" />
              <Label :col="it.icon ? 1 : 0" :colSpan="it.icon ? 1 : 2" :text="it.text" class="popi" padding="0" textWrap="true" :color="it.danger ? '#e5484d' : undefined" />
              <Label v-if="it.checked" col="2" :text="it.checked() ? '✓' : ''" class="popc" />
            </GridLayout>
          </template>
        </StackLayout>
      </ScrollView>
    </StackLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'nativescript-vue';
import Icon from './Icon.vue';
import { pop, closePopover, registerPopHost } from '../lib/nav';
const host = ref<any>(null);
let id = 0, off: (() => void) | null = null;
const shown = computed(() => pop.open && pop.host === id);
onMounted(() => { const r = registerPopHost(() => host.value?.nativeView); id = r.id; off = r.off; });
onUnmounted(() => off?.());
function popIn(e: any) { const v = e.object; v.opacity = 0; v.scaleX = 0.94; v.scaleY = 0.94; v.originX = pop.right ? 1 : 0; v.originY = pop.above ? 1 : 0; v.animate({ opacity: 1, scale: { x: 1, y: 1 }, duration: 140, curve: 'easeOut' }); }
</script>

<style scoped>
.pop { background-color: var(--surface); border-radius: 12; border-width: 1; border-color: var(--edge); min-width: 160; box-shadow: 0 4 14 rgba(0,0,0,0.3); }
.popi { font-size: 15; padding: 9 16; color: var(--fg); }
.popa { padding: 12 16; }
.popc { font-size: 17; font-family: "Onest-SemiBold"; color: var(--acc-text); width: 24; text-align: right; margin-left: 12; }
</style>
