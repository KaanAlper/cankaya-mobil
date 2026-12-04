<template>
  <!-- Takvim düzeninde sınav: solda tarih ve gün, sağda ders, tür ve saat, salon. -->
  <GridLayout columns="58, *" class="row" :class="{ last }" @tap="openCourse(e.course_code)">
    <StackLayout col="0">
      <Label :text="dShort(e.date)" class="time num" />
      <Label :text="GUNK[pd(e.date).getDay()]" class="s" />
    </StackLayout>
    <StackLayout col="1">
      <GridLayout columns="*, auto">
        <Label col="0" :text="courseName(e.course_code)" class="t" textWrap="true" />
        <Label col="1" v-if="near" :text="rel(e.date)" class="tag acc" verticalAlignment="top" marginLeft="6" />
      </GridLayout>
      <Label textWrap="true" class="s">
        <FormattedString>
          <Span :text="` ${e.course_code} `" :backgroundColor="c.bg" :color="c.ink" fontFamily="Onest-SemiBold" fontSize="12" />
          <Span :text="`  ${examType(e.exam_no, e.description)}`" fontFamily="Onest-SemiBold" :color="dark ? '#e7dcb4' : '#3d3412'" />
          <Span :text="` · ${e.start_time}–${e.end_time}`" />
        </FormattedString>
      </Label>
      <GridLayout v-if="e.places.length > 2" columns="*, auto" @tap="showRooms">
        <Label col="0" :text="placesText" class="s" textWrap="true" />
        <Icon col="1" name="down" :size="16" class="faint" verticalAlignment="top" marginLeft="4" />
      </GridLayout>
      <Label v-else :text="placesText" class="s" textWrap="true" />
    </StackLayout>
  </GridLayout>
</template>

<script setup lang="ts">
import { computed } from 'nativescript-vue';
import { t } from '../lib/i18n';
import { courseName, Exam } from '../lib/data';
import { GUNK, pd, dShort, rel, dayDiff, examType, place, courseColors } from '../lib/format';
import { dark } from '../lib/theme';
import { openCourse, openPopover } from '../lib/nav';
import Icon from './Icon.vue';
const props = defineProps<{ e: Exam; last?: boolean }>();
const c = computed(() => courseColors(props.e.course_code, dark.value));
const near = computed(() => { const n = dayDiff(props.e.date); return n >= 0 && n <= 1; });
const showRooms = (ev: any) => openPopover(ev.object, t('exam.allRooms', { count: props.e.places.length }), props.e.places.map(place));
const placesText = computed(() => { const p = props.e.places; return p.length === 0 ? t('exam.roomTbd') : p.length <= 2 ? p.map(place).join(', ') : t('exam.moreRooms', { first: place(p[0]), count: p.length - 1 }); });
</script>
