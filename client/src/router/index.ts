import TheHomePage from '@/components/pages/TheHomePage.vue';
import { createRouter, createWebHistory } from 'vue-router';

export const PageName = {
    HOME: 'home-page',
    CREATE: 'create-page',
    CREATE_STEP: 'create-step-page',
    CREATE_TALENT: 'create-talent-page',
    CREATE_DONE: 'create-done-page'
};

export const BASE_URL = '/grimoire/';

// Loaded on demand: the creation page imports `PageName` from here.
const TheCreatePage = () => import('@/components/pages/TheCreatePage.vue');

export const router = createRouter({
    history: createWebHistory(BASE_URL),
    routes: [
        { path: '/', component: TheHomePage, name: PageName.HOME },
        // The creation flow: world steps, then the pages of chosen talents, then Done.
        // `/create` alone resumes at the first page.
        { path: '/create', component: TheCreatePage, name: PageName.CREATE },
        { path: '/create/step/:stepId', component: TheCreatePage, name: PageName.CREATE_STEP },
        { path: '/create/talent/:talentId', component: TheCreatePage, name: PageName.CREATE_TALENT },
        { path: '/create/done', component: TheCreatePage, name: PageName.CREATE_DONE }
    ]
});
