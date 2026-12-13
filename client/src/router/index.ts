import TheAdventurerPage from '@/components/pages/TheAdventurerPage.vue';
import TheHomePage from '@/components/pages/TheHomePage.vue';
import TheImportPage from '@/components/pages/TheImportPage.vue';
import TheLostPage from '@/components/pages/TheLostPage.vue';
import { getConsent, startTracking, stopTracking } from '@/tracker';
import { RouterOptions, createRouter, createWebHistory } from 'vue-router';

export const PageName = {
    HOME: 'home-page',
    ADVENTURER: 'adventurer-page',
    ADVENTURER_STEP: 'adventurer-step-page',
    LOST: 'lost-page',
    IMPORT: 'import-page'
};

const routes = [
    {
        path: '/',
        components: {
            page: TheHomePage
        },
        name: PageName.HOME
    },
    {
        path: '/a/:id',
        components: {
            page: TheAdventurerPage
        },
        name: PageName.ADVENTURER
    },
    {
        path: '/a/:id/:step',
        components: {
            page: TheAdventurerPage
        },
        name: PageName.ADVENTURER_STEP
    },
    {
        path: '/:pathMatch(.*)*',
        components: {
            page: TheLostPage // 404 page
        },
        name: PageName.LOST
    },
    {
        // Import a base64 encoded JSON string of the adventurer data
        path: '/i/:data',
        components: {
            page: TheImportPage
        },
        name: PageName.IMPORT
    }
];

export const BASE_URL = '/grimoire/';
const routerOptions = {
    history: createWebHistory(BASE_URL),
    routes
};

export const router = createRouter(routerOptions as RouterOptions);

router.beforeEach(async (to, from, next) => {
    // Only track with explicit consent, and never on localhost
    if (getConsent() === true && window.location.hostname !== 'localhost') startTracking();
    else stopTracking();

    next();
});
