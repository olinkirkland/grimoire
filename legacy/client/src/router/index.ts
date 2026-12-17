import TheAdventurerPage from '@/components/pages/TheAdventurerPage.vue';
import TheHomePage from '@/components/pages/TheHomePage.vue';
import TheImportPage from '@/components/pages/TheImportPage.vue';
import TheSheetPage from '@/components/pages/TheSheetPage.vue';
import TheShortLinkPage from '@/components/pages/TheShortLinkPage.vue';
import TheLostPage from '@/components/pages/TheLostPage.vue';
import { getConsent, startTracking, stopTracking } from '@/tracker';
import { RouterOptions, createRouter, createWebHistory } from 'vue-router';

export const PageName = {
    HOME: 'home-page',
    ADVENTURER: 'adventurer-page',
    ADVENTURER_STEP: 'adventurer-step-page',
    LOST: 'lost-page',
    IMPORT: 'import-page',
    SHORT_LINK: 'short-link-page',
    SHEET: 'sheet-page',
    DEV_SHEET: 'dev-sheet-page'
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
        // Printable character sheet (print / save as PDF)
        path: '/a/:id/sheet',
        components: {
            page: TheSheetPage
        },
        name: PageName.SHEET,
        meta: { bare: true } // No app chrome: the sheet page shows only the sheet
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
    },
    {
        // Import an adventurer stored on the shortener server under a semantic ID
        path: '/s/:id',
        components: {
            page: TheShortLinkPage
        },
        name: PageName.SHORT_LINK
    },
    // Dev only: the dynamic character sheet prototype next to the PNG export (#10). Left out of production builds.
    ...(import.meta.env.DEV
        ? [
              {
                  path: '/dev/sheet/:id',
                  components: {
                      page: () => import('@/components/sheet/DevSheetPage.vue')
                  },
                  name: PageName.DEV_SHEET
              }
          ]
        : [])
];

export const BASE_URL = '/grimoire/';
const routerOptions = {
    history: createWebHistory(BASE_URL),
    routes
};

export const router = createRouter(routerOptions as RouterOptions);

router.beforeEach(async (to, from, next) => {
    // startTracking() itself requires consent and a non-localhost host
    if (getConsent() === true) startTracking();
    else stopTracking();

    next();
});
