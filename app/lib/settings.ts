// Kullanıcı ayarları: tema (sistem/açık/koyu), vurgu rengi, bildirimler. Cihazda saklanır.
import { Application, ApplicationSettings } from '@nativescript/core';
import { reactive } from 'nativescript-vue';
import { dark } from './theme';

export const ACCENTS = [
  { id: 'yellow', acc: '#FFC20E', ink: '#111111', textL: '#7c6000', textD: '#FFC20E' },
  { id: 'orange', acc: '#f2701f', ink: '#ffffff', textL: '#ad470a', textD: '#ff9c5c' },
  { id: 'green', acc: '#1d9656', ink: '#ffffff', textL: '#16774a', textD: '#62d49c' },
  { id: 'blue', acc: '#2d6be0', ink: '#ffffff', textL: '#2357bd', textD: '#8bb0ff' },
  { id: 'rose', acc: '#d6447a', ink: '#ffffff', textL: '#ab2f5c', textD: '#ff90b6' },
];

export const settings = reactive({
  theme: ApplicationSettings.getString('theme', 'system') as 'system' | 'light' | 'dark',
  accent: ApplicationSettings.getString('accent', 'yellow'),
  notifExam: ApplicationSettings.getBoolean('notifExam', true),
  notifClass: ApplicationSettings.getBoolean('notifClass', true),
  notifMail: ApplicationSettings.getBoolean('notifMail', true),
  biometric: ApplicationSettings.getBoolean('biometric', false),
  biometricAsked: ApplicationSettings.getBoolean('biometricAsked', false),
});

/** Seçili vurgu renginin üstündeki yazı/ikon rengi. */
export const accentInk = () => (ACCENTS.find(x => x.id === settings.accent) || ACCENTS[0]).ink;

export function setSetting(k: keyof typeof settings, v: any) {
  (settings as any)[k] = v;
  if (typeof v === 'boolean') ApplicationSettings.setBoolean(k, v); else ApplicationSettings.setString(k, v);
  applySettings();
}

export function applySettings() {
  const root = Application.getRootView(); if (!root) return;
  if (settings.theme === 'system') {
    Application.setAutoSystemAppearanceChanged(true);
    const sys = Application.systemAppearance?.() === 'dark' ? 'dark' : 'light';
    Application.systemAppearanceChanged(root, sys); dark.value = sys === 'dark';
  } else {
    Application.setAutoSystemAppearanceChanged(false);
    Application.systemAppearanceChanged(root, settings.theme); dark.value = settings.theme === 'dark';
  }
  // Vurgu rengi kökte bir sınıf (app.css'te .acc-*): sınıf değişince bütün ağaç yeniden stillenir.
  // (Çalışırken CSS değişkeni değiştirmek mevcut görünümleri güncellemiyordu.)
  const a = ACCENTS.find(x => x.id === settings.accent) || ACCENTS[0];
  for (const x of ACCENTS) root.cssClasses.delete(`acc-${x.id}`);
  root.cssClasses.add(`acc-${a.id}`);
  (root as any)._onCssStateChange();
}
