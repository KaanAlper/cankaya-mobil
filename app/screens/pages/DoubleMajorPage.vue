<template>
  <Page actionBarHidden="true">
    <GridLayout rows="auto, *">
      <PageHead row="0" :title="t('more.doubleMajor')" />
      <PullToRefresh row="1" @refresh="onRefresh">
        <ScrollView ref="sv">
          <StackLayout padding="0 16 32 16">
            <ActivityIndicator v-if="!info && busy" busy="true" marginTop="30" />
            <Label v-else-if="!info" :text="t('common.loadFailed')" class="card muted" textWrap="true" />
            <template v-else>
              <!-- Kapalı / uygun değil -->
              <StackLayout v-if="info.state === 'closed' || info.state === 'ineligible'" class="card">
                <Label :text="reason(info.reason) || t('dm.reason.closed')" class="t" textWrap="true" />
                <Label :text="t('dm.infoLink')" class="link" textWrap="true" marginTop="8" @tap="openInfo" />
              </StackLayout>
              <template v-else>
                <Label v-if="readOnly && info.state === 'open'" :text="t('dm.readOnly')" class="banner" textWrap="true" />
                <!-- Öğrenci, akademik ve başvuru bilgileri -->
                <StackLayout class="list">
                  <GridLayout v-for="(r, i) in kv" :key="r[0]" columns="*, auto" class="row" :class="{ last: i === kv.length - 1 }">
                    <Label col="0" :text="t(r[0])" class="s" verticalAlignment="center" />
                    <Label col="1" :text="r[1]" class="t num" textWrap="true" textAlignment="right" maxWidth="220" marginLeft="12" />
                  </GridLayout>
                </StackLayout>

                <!-- Başvuru yapılmış -->
                <template v-if="info.state === 'applied'">
                  <Label :text="t('dm.applied')" class="banner ok" textWrap="true" marginTop="16" />
                  <StackLayout class="list">
                    <GridLayout v-for="(p, i) in info.application.preferences" :key="i" columns="28, *" class="row">
                      <Label col="0" :text="`${i + 1}.`" class="w6" />
                      <StackLayout col="1"><Label :text="p.department || '—'" class="t" textWrap="true" /><Label :text="typeLabel(p.type)" class="s" /></StackLayout>
                    </GridLayout>
                    <GridLayout columns="*, auto" class="row"><Label col="0" :text="t('dm.sameTime')" class="s" textWrap="true" /><Label col="1" :text="info.application.same_time ? t('dm.yes') : t('dm.no')" class="t" marginLeft="12" /></GridLayout>
                    <GridLayout columns="*, auto" class="row" :class="{ last: !info.application.file }"><Label col="0" :text="t('dm.date')" class="s" /><Label col="1" :text="fdt(info.application.applied_at)" class="t num" /></GridLayout>
                    <GridLayout v-if="info.application.file" columns="*, auto" class="row last"><Label col="0" :text="t('dm.file')" class="s" /><Label col="1" :text="`${info.application.file.name} · ${size(info.application.file.size)}`" class="t" textWrap="true" maxWidth="220" textAlignment="right" /></GridLayout>
                  </StackLayout>
                  <GridLayout v-if="info.application.file" class="out" marginTop="12" :opacity="downloading ? 0.6 : 1" @tap="download"><Label :text="downloading ? t('dm.downloading') : t('dm.download')" class="outt" /></GridLayout>
                </template>

                <!-- Form -->
                <template v-else>
                  <Label :text="t('dm.prefs')" class="h2" />
                  <StackLayout class="list">
                    <StackLayout v-for="(p, i) in form.prefs" :key="i" class="row" :class="{ last: i === 2 }">
                      <GridLayout columns="28, *, *">
                        <Label col="0" :text="`${i + 1}.`" class="w6" verticalAlignment="center" />
                        <GridLayout col="1" class="pick" columns="*, auto" marginRight="6" @tap="e => pickType(e, i)">
                          <Label col="0" :text="p.type ? typeLabel(p.type) : i === 0 ? t('dm.select') : t('dm.none')" :class="p.type ? 't' : 'faint'" />
                          <Icon col="1" name="down" :size="16" class="faint" />
                        </GridLayout>
                        <GridLayout col="2" class="pick" columns="*, auto" :opacity="p.type ? 1 : 0.4" @tap="e => pickDept(e, i)">
                          <Label col="0" :text="deptName(p) || t('dm.select')" :class="p.dept ? 't' : 'faint'" textWrap="false" />
                          <Icon col="1" name="down" :size="16" class="faint" />
                        </GridLayout>
                      </GridLayout>
                      <Label v-if="errs['pref' + i]" :text="errs['pref' + i]" class="err" textWrap="true" marginTop="6" />
                    </StackLayout>
                  </StackLayout>

                  <Label :text="t('dm.sameTime') + ' *'" class="h2" textWrap="true" />
                  <GridLayout columns="*, *">
                    <Label col="0" :text="t('dm.yes')" class="choice" :class="{ on: form.sameTime === true }" marginRight="5" @tap="setSame(true)" />
                    <Label col="1" :text="t('dm.no')" class="choice" :class="{ on: form.sameTime === false }" marginLeft="5" @tap="setSame(false)" />
                  </GridLayout>
                  <Label v-if="errs.sameTime" :text="errs.sameTime" class="err" marginTop="6" />

                  <Label :text="t('dm.file') + (needsFile ? ' *' : '')" class="h2" />
                  <GridLayout columns="auto, *, auto" class="card" @tap="chooseFile">
                    <Icon col="0" name="clip" :size="18" marginRight="10" verticalAlignment="center" />
                    <Label col="1" :text="file ? `${file.name} · ${size(file.size)}` : t('dm.chooseFile')" :class="file ? 't' : 'faint'" textWrap="true" verticalAlignment="center" />
                    <Label v-if="file" col="2" text="✕" class="faint" padding="0 4" @tap="file = null" />
                  </GridLayout>
                  <Label :text="t('dm.fileHint')" class="s" textWrap="true" marginTop="6" />
                  <Label v-if="errs.file" :text="errs.file" class="err" textWrap="true" marginTop="6" />

                  <Label :text="t('dm.infoLink')" class="link" textWrap="true" marginTop="14" @tap="openInfo" />
                  <GridLayout v-if="!readOnly" class="btn" marginTop="16" :opacity="saving ? 0.6 : 1" @tap="submit"><Label :text="saving ? t('iban.saving') : t('dm.save')" class="btnt" /></GridLayout>
                </template>
              </template>
            </template>
          </StackLayout>
        </ScrollView>
      </PullToRefresh>
      <PopHost row="0" rowSpan="2" />
    </GridLayout>
  </Page>
</template>

<script setup lang="ts">
// Portaldaki DoubleMajorView + logic (DaeVpZRh) ile aynı kurallar:
// GET/POST /me/applications/double-major, gövde { preferences: [{ type, department_id }], same_time, file?: { content } }.
import { ref, reactive, computed, onMounted } from 'nativescript-vue';
import { Dialogs, Utils } from '@nativescript/core';
import PageHead from '../../components/PageHead.vue';
import Icon from '../../components/Icon.vue';
import PopHost from '../../components/PopHost.vue';
import { api, post, apiBytes } from '../../lib/data';
import { t } from '../../lib/i18n';
import { fmt, dLong } from '../../lib/format';
import { openPopover, toast } from '../../lib/nav';
import { pickDocument, readBase64, saveDocument, Picked } from '../../lib/filepick';

const INFO_URL = 'https://oim.cankaya.edu.tr/box/cift-anadal-ve-yandal/';
const MAX = 4 * 1024 * 1024;
const TYPES = [{ value: 'Çift Anadal', key: 'double', label: 'dm.type.double' }, { value: 'Yandal', key: 'minor', label: 'dm.type.minor' }];
const REASONS = ['closed', 'no_record', 'not_undergraduate', 'inactive', 'semester', 'gpa', 'failed_course', 'no_address', 'already_applied', 'double_semester', 'double_gpa', 'file_required', 'invalid_department', 'duplicate_preference', 'file_type', 'file_too_large', 'file_unsafe', 'file_encoding', 'file_empty', 'body_too_large'];
const reason = (r: any) => (typeof r === 'string' && REASONS.includes(r) ? t(`dm.reason.${r}`) : null);

const info = ref<any>(null), busy = ref(false), saving = ref(false), file = ref<Picked | null>(null), sv = ref<any>(null), downloading = ref(false);
const form = reactive({ prefs: [{ type: '', dept: null as number | null }, { type: '', dept: null as number | null }, { type: '', dept: null as number | null }], sameTime: null as boolean | null });
const errs = reactive<Record<string, string>>({});
const readOnly = computed(() => info.value?.can_submit !== true);
const typeLabel = (v: string) => { const x = TYPES.find(y => y.value === v); return x ? t(x.label) : v || '—'; };
const options = (type: string) => { const x = TYPES.find(y => y.value === type); return x && Array.isArray(info.value?.options?.[x.key]) ? info.value.options[x.key] : []; };
const deptName = (p: any) => options(p.type).find((o: any) => o.id === p.dept)?.name || '';
const needsFile = computed(() => form.prefs.some(p => p.type === 'Çift Anadal'));
const fdt = (s: string) => (s ? `${dLong(s.slice(0, 10))} ${s.slice(0, 4)}${s.length > 15 ? ' ' + s.slice(11, 16) : ''}` : '—');
const size = (b: number) => (b < 0 ? '—' : b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);
const kv = computed(() => {
  const s = info.value?.student || {}, p = info.value?.period || {};
  return [['dm.name', s.name], ['dm.studentNo', s.no], ['dm.mobile', s.mobile], ['dm.email', s.email], ['dm.department', s.department], ['dm.semesters', s.semesters], ['dm.cgpa', typeof s.cgpa === 'number' ? fmt(s.cgpa) : null], ['dm.period', [p.year, p.semester_label].filter(Boolean).join(' ')]]
    .map(([k, v]) => [k, v == null || String(v).trim() === '' ? '—' : String(v)]);
});

// Yüklenen belgeyi indir (portaldaki ue: GET applications/double-major/file) → "farklı kaydet".
async function download() {
  const f = info.value?.application?.file; if (!f || downloading.value) return;
  downloading.value = true;
  try { const r = await apiBytes('applications/double-major/file'); if (r && await saveDocument(f.name, r.type, r.bytes)) toast(t('dm.downloaded')); }
  catch (e: any) { Dialogs.alert({ title: t('dm.downloadFailed'), message: reason(e?.detail) || (e?.status === 403 ? t('common.forbidden') : t('dm.err.generic')), okButtonText: t('common.ok') }); }
  finally { downloading.value = false; }
}
const setSame = (v: boolean) => { form.sameTime = v; delete errs.sameTime; };
async function load() { busy.value = true; try { info.value = await api('applications/double-major', true, false); } catch {} finally { busy.value = false; } }
async function onRefresh(e: any) { await load(); e.object.refreshing = false; }
const openInfo = () => Utils.openUrl(INFO_URL);

function pickType(e: any, i: number) {
  if (readOnly.value) return;
  const items: any[] = TYPES.map(x => ({ text: t(x.label), keep: false, run: () => { form.prefs[i].type = x.value; form.prefs[i].dept = null; delete errs['pref' + i]; } }));
  if (i > 0) items.unshift({ text: t('dm.none'), run: () => { form.prefs[i].type = ''; form.prefs[i].dept = null; delete errs['pref' + i]; } });
  openPopover(e.object, t('dm.prefType'), items);
}
function pickDept(e: any, i: number) {
  const p = form.prefs[i]; if (readOnly.value || !p.type) return;
  openPopover(e.object, t('dm.prefDept'), options(p.type).map((o: any) => ({ text: o.name, checked: () => p.dept === o.id, run: () => { p.dept = o.id; delete errs['pref' + i]; } })));
}
async function chooseFile() {
  if (readOnly.value) return;
  const f = await pickDocument(['application/pdf', 'image/jpeg', 'image/png']); if (!f) return;
  delete errs.file; file.value = f; const e = fileError(f); if (e) { errs.file = e; file.value = null; }
}
function fileError(f: Picked | null) {
  if (!f) return null;
  if (f.size === 0) return t('dm.reason.file_empty');
  if (f.size > MAX) return t('dm.reason.file_too_large');
  if (!/\.(pdf|jpe?g|png)$/i.test(f.name) && !['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) return t('dm.reason.file_type');
  return null;
}
// Portaldaki doğrulama (N): sırayla dolu tercihler, tür+bölüm, aynı tercih iki kez yok, 1. tercih zorunlu, aynı anda devam seçili, Çift Anadal'da belge.
function validate() {
  for (const k of Object.keys(errs)) delete errs[k];
  const seen = new Set<string>(); let gap = false;
  form.prefs.forEach((r, l) => {
    if (!(r.type || r.dept)) { gap = true; return; }
    if (gap) errs[`pref${l}`] = t('dm.v.order');
    if (!r.type) errs[`pref${l}`] = t('dm.v.type');
    else if (!r.dept) errs[`pref${l}`] = t('dm.v.dept');
    else if (!options(r.type).some((o: any) => o.id === r.dept)) errs[`pref${l}`] = t('dm.reason.invalid_department');
    const key = `${r.type}|${r.dept}`; if (r.type && r.dept && seen.has(key)) errs[`pref${l}`] = t('dm.reason.duplicate_preference'); seen.add(key);
  });
  if (!form.prefs[0].type || !form.prefs[0].dept) errs.pref0 = errs.pref0 || t('dm.v.first');
  if (form.sameTime !== true && form.sameTime !== false) errs.sameTime = t('dm.v.sameTime');
  const fe = fileError(file.value); if (fe) errs.file = fe; else if (needsFile.value && !file.value) errs.file = t('dm.reason.file_required');
  return Object.keys(errs).length === 0;
}
async function submit() {
  if (readOnly.value || saving.value) return;
  if (!validate()) { Dialogs.alert({ title: t('dm.invalidTitle'), message: t('dm.invalidText'), okButtonText: t('common.ok') }); sv.value?.nativeView?.scrollToVerticalOffset(0, true); return; }
  if (!(await Dialogs.confirm({ title: t('dm.confirmTitle'), message: t('dm.confirmText'), okButtonText: t('dm.confirmYes'), cancelButtonText: t('common.cancel') }))) return;
  saving.value = true;
  try {
    const content = file.value ? readBase64(file.value, MAX) : null;
    if (file.value && !content) { errs.file = t('dm.reason.file_too_large'); return; }
    const body: any = { preferences: form.prefs.filter(p => p.type || p.dept).map(p => ({ type: p.type, department_id: p.dept })), same_time: form.sameTime === true };
    if (content) body.file = { content };
    await post('applications/double-major', body);
    await load();
    Dialogs.alert({ title: t('dm.okTitle'), message: t('dm.saved'), okButtonText: t('common.ok') });
  } catch (e: any) {
    const msg = reason(e?.detail) || (e?.status === 413 ? t('dm.reason.file_too_large') : e?.status === 403 ? t('common.forbidden') : e?.status === 422 ? t('dm.err.invalid') : e?.status === 503 ? t('health.err.unavailable') : t('dm.err.generic'));
    Dialogs.alert({ title: t('dm.errTitle'), message: msg, okButtonText: t('common.ok') });
  } finally { saving.value = false; }
}
onMounted(load);
</script>

<style scoped>
.banner { background-color: var(--sunken); color: var(--fg); border-radius: 10; padding: 12 14; margin-bottom: 10; font-size: 14; }
.banner.ok { color: var(--ok); }
.pick { background-color: var(--sunken); border-radius: 10; padding: 10 10; }
.choice { text-align: center; padding: 12 0; border-radius: 10; border-width: 1; border-color: var(--line); background-color: var(--surface); color: var(--fg); font-size: 15; }
.choice.on { background-color: var(--acc); border-color: var(--acc); color: var(--acc-ink); font-family: "Onest-SemiBold"; }
.err { color: var(--bad); font-size: 13; }
.link { color: var(--acc-text); font-size: 14; }
.out { border-width: 1; border-color: var(--line); border-radius: 12; height: 46; }
.outt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--fg); text-align: center; vertical-align: center; }
.btn { background-color: var(--acc); border-radius: 12; height: 48; }
.btnt { font-family: "Onest-SemiBold"; font-size: 15; color: var(--acc-ink); text-align: center; vertical-align: center; }
</style>
