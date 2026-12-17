import TheHomePage from '@/components/pages/TheHomePage.vue';
import { createRouter, createWebHistory } from 'vue-router';

export const PageName = {
    HOME: 'home-page'
};

export const BASE_URL = '/grimoire/';

export const router = createRouter({
    history: createWebHistory(BASE_URL),
    routes: [{ path: '/', component: TheHomePage, name: PageName.HOME }]
});
