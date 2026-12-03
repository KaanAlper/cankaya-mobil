// Koyu/açık tema takibi: ders renkleri gibi JS'te hesaplanan renkler için.
import { Application } from '@nativescript/core';
import { ref } from 'nativescript-vue';

export const dark = ref(false);
function read() { dark.value = Application.systemAppearance?.() === 'dark'; }
Application.on(Application.launchEvent, read);
Application.on(Application.systemAppearanceChangedEvent, read);
read();
