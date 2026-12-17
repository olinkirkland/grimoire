import { URL, fileURLToPath } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    test: {
        environment: 'jsdom', // @/i18n/locale reads localStorage at import
        include: ['src/**/*.test.ts'],
        // Node's experimental webstorage global shadows jsdom's localStorage
        poolOptions: { forks: { execArgv: ['--no-experimental-webstorage'] } }
    }
});
