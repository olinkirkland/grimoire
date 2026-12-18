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
        environment: 'jsdom',
        include: ['src/**/*.test.ts'],
        // Transitions finish at once (see the file)
        setupFiles: ['./vitest.setup.ts'],
        // Node's experimental webstorage global shadows jsdom's localStorage
        poolOptions: { forks: { execArgv: ['--no-experimental-webstorage'] } }
    }
});
