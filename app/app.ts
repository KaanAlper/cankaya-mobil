import { createApp } from 'nativescript-vue';
import './lib/theme';
import { enableImmersive } from './lib/immersive';
import App from './App.vue';

enableImmersive();
createApp(App).start();
