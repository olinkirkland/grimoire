import TheHomePage from '@/components/pages/TheHomePage.vue';
import { createRouter, createWebHistory } from 'vue-router';

export const PageName = {
    HOME: 'home-page',
    CREATE: 'create-page',
    CREATE_STEP: 'create-step-page',
    CREATE_TALENT: 'create-talent-page',
    CREATE_DONE: 'create-done-page',
    SHEET: 'sheet-page',
    SHARED_SHEET: 'shared-sheet-page',
    DESIGNER: 'designer-page'
};

export const BASE_URL = '/grimoire/';

// Loaded on demand: the creation page imports `PageName` from here.
const TheCreatePage = () => import('@/components/pages/TheCreatePage.vue');
const TheSheetPage = () => import('@/components/pages/TheSheetPage.vue');
const TheDesignerPage = () => import('@/components/pages/TheDesignerPage.vue');

export const router = createRouter({
    history: createWebHistory(BASE_URL),
    routes: [
        { path: '/', component: TheHomePage, name: PageName.HOME },
        // The creation flow: world steps, then the pages of chosen talents, then Done.
        // `/create` alone resumes at the first page.
        { path: '/create', component: TheCreatePage, name: PageName.CREATE },
        { path: '/create/step/:stepId', component: TheCreatePage, name: PageName.CREATE_STEP },
        { path: '/create/talent/:talentId', component: TheCreatePage, name: PageName.CREATE_TALENT },
        { path: '/create/done', component: TheCreatePage, name: PageName.CREATE_DONE },
        // A saved character's sheet, and a shared one carried in the hash: `/sheet/shared#<payload>`.
        { path: '/sheet/shared', component: TheSheetPage, name: PageName.SHARED_SHEET },
        { path: '/sheet/:characterId', component: TheSheetPage, name: PageName.SHEET },
        // The World Designer for one library world; opened from Manage worlds.
        { path: '/designer/:worldId', component: TheDesignerPage, name: PageName.DESIGNER }
    ]
});
