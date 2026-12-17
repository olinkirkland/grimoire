import { router } from '@/router';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import './assets/tailwind.css';
import App from './App.vue';
import i18n from './i18n/locale';

const app = createApp(App);

app.use(router);
app.use(i18n);
app.use(createPinia());

app.mount('#app');
