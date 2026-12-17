import { URL, fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { fontPreload } from './font-preload';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [vue(), tailwindcss(), fontPreload()],
    base: '/grimoire', // Hosted under /grimoire path
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    }
});
