import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { isDebugHost, useDebugStore } from './debug-store';

describe('debug store', () => {
    beforeEach(() => setActivePinia(createPinia()));

    it('treats only local development hosts as debug hosts', () => {
        for (const host of ['localhost', '127.0.0.1', 'grimoire.localhost', 'a.b.localhost', 'LOCALHOST'])
            expect(isDebugHost(host), host).toBe(true);
        for (const host of [
            'olinkirkland.github.io',
            'localhost.example.com',
            'notlocalhost',
            '127.0.0.2',
            '192.168.1.5',
            ''
        ])
            expect(isDebugHost(host), host).toBe(false);
    });

    it('is enabled on the test host (localhost)', () => {
        expect(location.hostname).toBe('localhost');
        expect(useDebugStore().enabled).toBe(true);
    });
});
