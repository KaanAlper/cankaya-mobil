import { createApp } from 'nativescript-vue';
import './lib/theme';
import { enableImmersive } from './lib/immersive';
import App from './App.vue';

enableImmersive();
const app = createApp(App);
// Kampüs haritası (MapLibre)
app.registerElement('MapLibreView', () => require('@nativescript-community/ui-maplibre').MapLibreView);
app.start();
