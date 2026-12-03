<template>
  <PullToRefresh @refresh="onRefresh">
  <ScrollView ref="scroll">
    <StackLayout padding="16 16 24 16">
      <Label text="Notlar" class="h1" marginTop="4" marginBottom="16" />

      <!-- Akademik şerit: web'deki siyah profil şeridinin mobil hali. -->
      <StackLayout class="band" marginBottom="16">
        <GridLayout columns="44, *">
          <GridLayout col="0" width="44" height="44" borderRadius="22" backgroundColor="#ffffff">
            <Icon name="cap" :size="22" color="#7c6000" />
          </GridLayout>
          <StackLayout col="1" marginLeft="12">
            <Label :text="state.summary.term.ad" class="bk" />
            <Label :text="p.bolum_adi" class="bdept" textWrap="true" />
            <Label :text="`${p.fakulte_adi} · ${p.sinif_no}. sınıf`" class="bk" />
          </StackLayout>
        </GridLayout>
        <GridLayout columns="*, *" class="bgrid">
          <StackLayout col="0" marginRight="8">
            <Label text="Genel not ortalaması" class="bk" />
            <Label class="bv num"><FormattedString><Span :text="fmt(p.cum_gpa)" /><Span text=" / 4,00" fontSize="14" color="#a3a3a3" fontFamily="Onest-Regular" /></FormattedString></Label>
            <GridLayout class="btrack"><StackLayout class="bfill" horizontalAlignment="left" :width="`${(p.cum_gpa / 4) * 100}%`" /></GridLayout>
          </StackLayout>
          <StackLayout col="1" marginLeft="8">
            <Label text="Sınıf sıralaması" class="bk" />
            <Label class="bv num"><FormattedString><Span :text="String(rk.sira)" /><Span :text="` / ${rk.mevcut}`" fontSize="14" color="#a3a3a3" fontFamily="Onest-Regular" /></FormattedString></Label>
            <GridLayout class="btrack"><StackLayout class="bfill" horizontalAlignment="left" :width="`${((rk.mevcut - rk.sira + 1) / rk.mevcut) * 100}%`" /></GridLayout>
          </StackLayout>
        </GridLayout>
        <GridLayout columns="*, auto" marginTop="14">
          <Label col="0" text="Öğrenci no" class="bk" fontSize="13" />
          <Label col="1" :text="p.ogrenci_no" class="num w5" color="#f2f2f2" />
        </GridLayout>
      </StackLayout>

      <Seg :options="[['donem', 'Bu dönem'], ['transkript', 'Transkript'], ['mufredat', 'Müfredat']]" v-model="ui.notesSeg" @change="(v, d) => slideIn(pane?.nativeView, d)" />

      <StackLayout ref="pane">
        <!-- BU DÖNEM: cankovan'daki gibi listede açılan dersler -->
        <StackLayout :visibility="ui.notesSeg === 'donem' ? 'visible' : 'collapse'">
          <GridLayout columns="*, auto" class="h2" marginTop="4">
            <Label col="0" text="Bölüm dersleri" class="h2" margin="0" />
            <Label col="1" :text="`${state.facts.registered_credits} kredi`" class="s num" />
          </GridLayout>
          <StackLayout class="list">
            <CourseRow v-for="(c, i) in mainCourses" :key="c.course_code" :c="c" :last="i === mainCourses.length - 1" />
          </StackLayout>
          <template v-if="dmCourses.length">
            <Label text="Çift anadal" class="h2" />
            <StackLayout class="list">
              <CourseRow v-for="(c, i) in dmCourses" :key="c.course_code" :c="c" :last="i === dmCourses.length - 1" />
            </StackLayout>
          </template>
        </StackLayout>

        <!-- TRANSKRİPT: kronolojik, son iki dönem açık, hazırlık aynı dönemle tek kartta -->
        <StackLayout :visibility="ui.notesSeg === 'transkript' ? 'visible' : 'collapse'">
          <Seg v-if="state.transcripts.transcripts.length > 1" :options="state.transcripts.transcripts.map((x: any, i: number) => [String(i), x.program === 'undergraduate' ? 'Lisans' : 'Çift anadal'])" v-model="tprog" />
          <StackLayout class="card" marginBottom="12" padding="14 14 0 14">
            <GridLayout columns="*, *">
              <StackLayout col="0"><Label class="big num"><FormattedString><Span :text="fmt(tr.totals.gpa)" /><Span text=" / 4,00" fontSize="14" class="faint" fontFamily="Onest-Regular" /></FormattedString></Label><Label :text="tr.program === 'undergraduate' ? 'Lisans GNO' : 'Çift anadal GNO'" class="s" /></StackLayout>
              <StackLayout col="1"><Label :text="`${fmt0(tr.totals.credits)} · ${fmt0(tr.totals.ects)}`" class="big num" /><Label text="Kredi · AKTS" class="s" /></StackLayout>
            </GridLayout>
            <GridLayout columns="*, auto" class="calc" @tap="$navigateTo(GpaCalc)">
              <Label col="0" text="Not ortalaması hesapla" class="t" />
              <Icon col="1" name="right" :size="18" class="faint" />
            </GridLayout>
          </StackLayout>
          <StackLayout v-for="(term, ti) in terms" :key="term.year + term.label" class="list" marginBottom="10">
            <GridLayout columns="*, auto" class="row" :class="{ last: !isOpen(term, ti) }" @tap="toggleTerm(term, ti)">
              <StackLayout col="0">
                <Label :text="`${term.year} ${term.label}`" class="t w6" />
                <Label :text="term.summary ? `YNO ${fmt(term.summary.gpa)} · GNO ${fmt(term.summary.cum_gpa)}` : term.kind === 'status' ? 'Kayıt yenilenmedi' : 'Hazırlık'" class="s num" />
              </StackLayout>
              <Icon col="1" :name="isOpen(term, ti) ? 'down' : 'right'" :size="18" class="faint" verticalAlignment="center" />
            </GridLayout>
            <StackLayout v-if="isOpen(term, ti)">
              <GridLayout v-for="c in term.prep || []" :key="'p' + c.code + c.number" columns="*, auto" class="row">
                <StackLayout col="0"><Label :text="c.name_tr" class="t" textWrap="true" /><Label :text="`${c.code} ${c.number} · Hazırlık`" class="s" /></StackLayout>
                <Label col="1" :text="c.grade" class="grade" />
              </GridLayout>
              <StackLayout v-if="term.prep" class="sepstrong" />
              <GridLayout v-for="c in term.courses || []" :key="c.code + c.number + c.repeat" columns="*, auto" class="row">
                <StackLayout col="0">
                  <Label :text="c.name_tr" class="t" textWrap="true" />
                  <Label :text="`${c.code} ${c.number}${c.credit != null ? ` · ${c.credit} kredi · ${fmt0(c.ects)} AKTS` : ''}${c.repeat ? ` · ${c.repeat + 1}. alınış` : ''}${c.excluded ? ' · Ortalamaya katılmaz' : ''}`" class="s num" textWrap="true" />
                </StackLayout>
                <Label col="1" :text="c.grade" class="grade" :style="{ color: gcol(c.grade) }" verticalAlignment="center" />
                <!-- Sonra tekrar alınan dersin ilk denemesi: yazının üstünde gri damga -->
                <Label v-if="c.superseded" col="0" colSpan="2" text="TEKRAR ALINDI" class="stamp" horizontalAlignment="right" verticalAlignment="center" marginRight="40" />
              </GridLayout>
              <StackLayout v-if="term.summary" class="foot">
                <Label class="s num"><FormattedString><Span text="Dönem: " /><Span :text="fmt0(term.summary.credits)" class="w6" /><Span text=" kredi · " /><Span :text="fmt0(term.summary.ects)" /><Span text=" AKTS · " /><Span :text="fmt0(term.summary.points)" /><Span text=" puan" /></FormattedString></Label>
                <Label class="s num"><FormattedString><Span text="Toplam: " /><Span :text="fmt0(term.summary.cum_credits)" /><Span text=" kredi · " /><Span :text="fmt0(term.summary.cum_ects)" /><Span text=" AKTS · " /><Span :text="fmt0(term.summary.cum_points)" /><Span text=" puan" /></FormattedString></Label>
              </StackLayout>
            </StackLayout>
          </StackLayout>
          <StackLayout orientation="horizontal" class="ghost" marginTop="6" horizontalAlignment="left" @tap="yoksis">
            <Icon name="refresh" :size="16" />
            <Label text="YÖKSİS transkriptini güncelle" marginLeft="8" class="w5" fontSize="14" />
          </StackLayout>
          <Label text="Bilgi amaçlıdır, resmî transkript yerine geçmez." class="s" marginTop="10" />
        </StackLayout>

        <!-- MÜFREDAT: bu dönem açık, diğerleri kapalı -->
        <StackLayout :visibility="ui.notesSeg === 'mufredat' ? 'visible' : 'collapse'">
          <StackLayout class="card" marginBottom="12">
            <Label :text="`%${fmt0(state.facts.curriculum_completion)}`" class="big num" />
            <Label :text="`Müfredat tamamlandı · ${state.facts.completed_credits} kredi · ${fmt0(state.facts.completed_ects)} AKTS`" class="s" textWrap="true" />
          </StackLayout>
          <StackLayout v-for="s in sems" :key="s.key" class="list" marginBottom="10">
            <GridLayout columns="*, auto" class="row" :class="{ last: !semIsOpen(s) }" @tap="semOpen[s.key] = !semIsOpen(s)">
              <StackLayout col="0">
                <Label :text="`${s.y}. sınıf · ${s.t === 1 ? 'Güz' : 'Bahar'}`" class="t w6" />
                <Label :text="`${s.items.filter((i: any) => i.status === 1).length} / ${s.items.length} ders geçildi · ${fmt0(s.items.reduce((a: number, i: any) => a + i.ects, 0))} AKTS`" class="s num" />
              </StackLayout>
              <Icon col="1" :name="semIsOpen(s) ? 'down' : 'right'" :size="18" class="faint" verticalAlignment="center" />
            </GridLayout>
            <StackLayout v-if="semIsOpen(s)">
              <GridLayout v-for="(i, k) in s.items" :key="i.bim_kodu" columns="*, auto" class="row" :class="{ last: k === s.items.length - 1 }">
                <StackLayout col="0">
                  <Label :text="i.ad" class="t" textWrap="true" />
                  <Label :text="[`${i.course_code} · ${i.kredi} kredi · ${fmt0(i.ects)} AKTS`, i.ilk_course_code ? `ilk: ${i.ilk_course_code}` : '', i.graduation_control ? 'Mezuniyette kontrol' : '', i.taken_this_semester && i.taken_course_code && i.taken_course_code !== i.course_code ? `Bu dönem ${i.taken_course_code} ile` : ''].filter(Boolean).join(' · ')" class="s num" textWrap="true" />
                </StackLayout>
                <Label v-if="i.status === 1" col="1" :text="i.grade" class="grade" :style="{ color: gcol(i.grade) }" verticalAlignment="center" />
                <Label v-else-if="i.taken_this_semester" col="1" text="Bu dönem" class="tag acc" verticalAlignment="center" />
                <Label v-else col="1" text="—" class="faint" verticalAlignment="center" />
              </GridLayout>
            </StackLayout>
          </StackLayout>
          <Label text="Seçmeli derslerin kontrolü mezuniyette bölüm tarafından yapılır." class="s" textWrap="true" />
        </StackLayout>
      </StackLayout>
    </StackLayout>
  </ScrollView>
  </PullToRefresh>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'nativescript-vue';
import { Dialogs } from '@nativescript/core';
import Seg from '../components/Seg.vue';
import Icon from '../components/Icon.vue';
import CourseRow from '../components/CourseRow.vue';
import { state, refreshAll } from '../lib/data';
import GpaCalc from './pages/GpaCalc.vue';
async function onRefresh(e: any) { await refreshAll().catch(() => {}); e.object.refreshing = false; }
import { fmt, fmt0, gradeColor } from '../lib/format';
import { dark } from '../lib/theme';
import { ui, toast } from '../lib/nav';
import { slideIn } from '../lib/slide';

const pane = ref<any>(null);
const p = computed(() => state.summary.profile);
const rk = computed(() => state.summary.rank);
const mainCourses = computed(() => state.taken?.main || []);
const dmCourses = computed(() => state.taken?.double_major || []);

const PAL: Record<string, [string, string]> = { ok: ['#1d7a45', '#5fd08f'], mid: ['#9a7200', '#f5c84a'], warn: ['#c25a00', '#ff9a45'], bad: ['#c42b31', '#ff6b70'], fg: ['#111111', '#f2f2f2'] };
const gcol = (g: string) => PAL[gradeColor(g)][dark.value ? 1 : 0];


// Transkript
const tprog = ref('0');
const tr = computed(() => state.transcripts.transcripts[+tprog.value] || state.transcripts.transcripts[0]);
const terms = computed(() => {
  const out: any[] = [];
  for (const t of tr.value.terms) {
    const prev = out[out.length - 1];
    if (prev && prev.kind === 'prep' && prev.year === t.year && prev.label_tr === t.label_tr) out[out.length - 1] = { ...t, label: t.label_tr, prep: prev.courses };
    else out.push({ ...t, label: t.label_tr });
  }
  return out;
});
const termOpen = reactive<Record<string, boolean>>({});
const tkey = (t: any) => tprog.value + t.year + t.label;
const isOpen = (t: any, i: number) => termOpen[tkey(t)] ?? i >= terms.value.length - 2;
const toggleTerm = (t: any, i: number) => (termOpen[tkey(t)] = !isOpen(t, i));
async function yoksis() {
  const ok = await Dialogs.confirm({ title: 'YÖKSİS transkriptini güncelle', message: "Transkriptin YÖKSİS'e yeniden gönderilsin mi?", okButtonText: 'Evet, güncelle', cancelButtonText: 'Vazgeç' });
  if (ok) toast('YÖKSİS güncelleme: eklenecek');
}

// Müfredat
const sems = computed(() => {
  const out: any[] = [];
  for (const it of state.curriculum.items) {
    let s = out.find(x => x.y === it.sinif && x.t === it.donem);
    if (!s) out.push((s = { key: `${it.sinif}-${it.donem}`, y: it.sinif, t: it.donem, items: [] }));
    s.items.push(it);
  }
  return out;
});
const curSem = computed(() => (sems.value.find(s => s.items.some((i: any) => i.taken_this_semester && i.status === 0)) || sems.value[0])?.key);
const semOpen = reactive<Record<string, boolean>>({});
const semIsOpen = (s: any) => semOpen[s.key] ?? s.key === curSem.value;
</script>

<style scoped>
.band { background-color: #111111; border-radius: 16; padding: 16; }
.ns-dark .band { border-width: 1; border-color: #2a2a2a; }
.bk { font-size: 12; color: #a3a3a3; }
.bdept { font-size: 17; font-family: "Onest-SemiBold"; color: #f2f2f2; margin: 1 0; }
.bgrid { border-top-width: 1; border-color: #2c2c2c; margin-top: 14; padding-top: 14; }
.bv { font-size: 26; font-family: "Onest-SemiBold"; color: #f2f2f2; margin-top: 2; }
.btrack { height: 4; border-radius: 2; background-color: #2e2e2e; margin-top: 8; }
.bfill { height: 4; border-radius: 2; background-color: var(--acc); }
.big { font-size: 20; font-family: "Onest-SemiBold"; color: var(--fg); }
.calc { border-top-width: 1; border-color: var(--line); margin: 12 -14 0 -14; padding: 12 14; }
.sepstrong { border-top-width: 2; border-color: var(--faint); opacity: 0.5; margin: 2 0; }
.foot { border-top-width: 1; border-color: var(--line); padding: 10 0 14 0; }
.stamp { font-size: 11; font-family: "Onest-Bold"; letter-spacing: 0.1; color: var(--faint); border-width: 2; border-color: var(--faint); border-radius: 4; padding: 1 6; background-color: var(--surface); rotate: -8; }
.ghost { border-width: 1; border-color: var(--line); border-radius: 10; padding: 9 14; background-color: var(--surface); }
</style>
