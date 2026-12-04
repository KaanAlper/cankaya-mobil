// Yerel bildirimler: sınavdan 1 gün ve 1 saat önce, dersten 10 dk önce (Ayarlar > Bildirimler).
// Sunucu gerekmez; zamanlama telefonda, mevcut ders programı ve sınav takviminden kurulur.
// Veri tazelenince, ayar değişince ve dil değişince baştan kurulur; çıkışta hepsi silinir.
import { Utils } from '@nativescript/core';
import { LocalNotifications } from '@nativescript/local-notifications';
import { state, blocks, bStart, courseName } from './data';
import { settings } from './settings';
import { t } from './i18n';
import { slot, place } from './format';

const g = globalThis as any; const AN = g.android;
const DAY = 864e5;

type Plan = { id: number; at: Date; title: string; body: string };

function plan(): Plan[] {
  const out: Plan[] = []; const now = Date.now();
  if (settings.notifExam) {
    for (const e of state.exams || []) {
      const start = new Date(`${e.date}T${e.start_time}:00`).getTime(); if (isNaN(start)) continue;
      const where = e.places?.length ? e.places.map(place).slice(0, 2).join(', ') + (e.places.length > 2 ? ' …' : '') : t('exam.roomTbd');
      const body = `${e.start_time} · ${where}`;
      for (const [before, key] of [[DAY, 'notify.examTomorrow'], [3600e3, 'notify.examInHour']] as const) {
        const at = start - before; if (at > now) out.push({ id: 0, at: new Date(at), title: t(key, { course: courseName(e.course_code), code: e.course_code }), body });
      }
    }
  }
  if (settings.notifClass) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let k = 0; k < 7; k++) {
      const d = new Date(today.getTime() + k * DAY); const wd = d.getDay(); if (wd < 1 || wd > 5) continue;
      for (const b of blocks(wd)) {
        const at = d.getTime() + (bStart(b) - 10) * 60e3; if (at <= now) continue;
        out.push({ id: 0, at: new Date(at), title: t('notify.classSoon', { course: courseName(b.code), time: slot(b.start) }), body: `${b.code} · ${b.places.map(place).join(' · ')}` });
      }
    }
  }
  out.sort((a, b) => a.at.getTime() - b.at.getTime());
  return out.slice(0, 60).map((p, i) => ({ ...p, id: 7000 + i })); // sabit kimlik aralığı: yeniden kurarken eskiler iptal edilir
}

/** Eklentinin AlarmManager.set ile kurduğu alarmı, Doze'da da çalışan setAndAllowWhileIdle ile yeniden kurar (izin gerekmez). */
function wakeInDoze(id: number, at: number) {
  try {
    const ctx = Utils.android.getApplicationContext();
    const intent = new AN.content.Intent(ctx, g.com.telerik.localnotifications.NotificationAlarmReceiver.class).setAction(String(id));
    const FLAG_NO_CREATE = 536870912, FLAG_MUTABLE = 33554432; // eklenti API 31+ için FLAG_MUTABLE kullanıyor
    const pi = AN.app.PendingIntent.getBroadcast(ctx, 0, intent, FLAG_NO_CREATE | (AN.os.Build.VERSION.SDK_INT >= 31 ? FLAG_MUTABLE : 0));
    if (pi) ctx.getSystemService(AN.content.Context.ALARM_SERVICE).setAndAllowWhileIdle(AN.app.AlarmManager.RTC_WAKEUP, at, pi);
  } catch { /* eklentinin kendi alarmı yine geçerli */ }
}

let busy = false;
/** Bildirimleri baştan kurar. İzin yoksa bir kez ister; verilmezse sessizce vazgeçer. */
export async function rescheduleNotifications() {
  if (busy) return; busy = true;
  try {
    await cancelNotifications();
    const p = plan(); if (!p.length) return;
    if (!(await LocalNotifications.hasPermission()) && !(await LocalNotifications.requestPermission())) return;
    await LocalNotifications.schedule(p.map(x => ({ id: x.id, title: x.title, body: x.body, at: x.at, channel: t('notify.channel'), silhouetteIcon: 'res://ic_stat_notify_silhouette', bigTextStyle: true })));
    for (const x of p) wakeInDoze(x.id, x.at.getTime());
  } catch { /* izin reddi vb. */ } finally { busy = false; }
}

export async function cancelNotifications() {
  try { const ids = await LocalNotifications.getScheduledIds(); for (const id of ids) if (id >= 7000 && id < 7100) await LocalNotifications.cancel(id); } catch {}
}
