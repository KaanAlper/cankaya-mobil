// Derslik haftalık programları: tools/build_rooms.py'nin ürettiği rooms.json.
// Paketteki kopya her zaman var; ROOMS_URL doldurulunca (okulun sunucusu) haftada en çok bir kez yenisi indirilir
// ve hangisi daha yeni derlendiyse o kullanılır. İçerik herkese açık hoca programlarıdır, öğrenci verisi değildir.
import { ApplicationSettings, Http } from '@nativescript/core';

/** Okulun sunucusunda yayınlanan rooms.json adresi. Boşsa yalnız paketteki kopya kullanılır. */
export const ROOMS_URL = '';
const CHECK_EVERY = 7 * 864e5;

export type RoomItem = { di: number; h: number; n: number; code: string; sec: string; type: string; who: string[] };
export type RoomsDoc = { generated: string; instructors: number; rooms: Record<string, RoomItem[]> };

const bundled: RoomsDoc = require('../data/rooms.json');
const valid = (d: any): d is RoomsDoc => d && typeof d.generated === 'string' && d.rooms && typeof d.rooms === 'object';

function stored(): RoomsDoc | null {
  try { const s = ApplicationSettings.getString('roomsDoc'); const d = s ? JSON.parse(s) : null; return valid(d) ? d : null; } catch { return null; }
}
const newest = (a: RoomsDoc | null, b: RoomsDoc) => (a && a.generated > b.generated ? a : b);

let mem: RoomsDoc | null = null;
export function rooms(): RoomsDoc { return (mem ||= newest(stored(), bundled)); }

/** ROOMS_URL varsa ve son kontrolden bu yana bir hafta geçtiyse yenisini indirir (sessiz; hata olursa eldeki kalır). */
export async function refreshRooms(): Promise<void> {
  if (!ROOMS_URL || Date.now() - ApplicationSettings.getNumber('roomsCheckedAt', 0) < CHECK_EVERY) return;
  try {
    const r = await Http.request({ url: ROOMS_URL, method: 'GET', timeout: 20000 });
    const d = r.statusCode === 200 ? r.content?.toJSON() : null;
    ApplicationSettings.setNumber('roomsCheckedAt', Date.now());
    if (valid(d) && d.generated > rooms().generated) { ApplicationSettings.setString('roomsDoc', JSON.stringify(d)); mem = d; }
  } catch { /* çevrimdışı: eldeki veri */ }
}
