import { createApp } from 'nativescript-vue';
import './lib/theme';
import App from './App.vue';

const app = createApp(App);
// Kampüs haritası (MapLibre)
// Aşağı çekip yenileme
app.registerElement('PullToRefresh', () => require('@nativescript-community/ui-pulltorefresh').PullToRefresh);
app.registerElement('MapLibreView', () => require('@nativescript-community/ui-maplibre').MapLibreView);
app.start();
