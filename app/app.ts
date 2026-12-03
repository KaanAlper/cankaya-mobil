import { createApp } from 'nativescript-vue';
import { loadDevSnapshot } from './lib/data';
import './lib/theme';
import App from './App.vue';

// Giriş bağlanana kadar geliştirme kopyası (app/dev, git'e girmez).
loadDevSnapshot();

createApp(App).start();
