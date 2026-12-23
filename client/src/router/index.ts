import TheHomePage from '@/components/pages/TheHomePage.vue';
import { createRouter, createWebHistory } from 'vue-router';
import { PageName } from './page-name';

export const BASE_URL = '/grimoire/';

// Loaded on demand, so Home doesn't wait for them.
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
        // A system's sheet without a character, to print blank.
        { path: '/sheet/blank/:worldId', component: TheSheetPage, name: PageName.BLANK_SHEET },
        { path: '/sheet/:characterId', component: TheSheetPage, name: PageName.SHEET },
        // The World Designer for one library world; opened from Manage worlds.
        { path: '/designer/:worldId', component: TheDesignerPage, name: PageName.DESIGNER }
    ]
});
