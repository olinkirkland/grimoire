import { describe, expect, it } from 'vitest';

describe('removed components', () => {
    it('are not imported anywhere', () => {
        const sources = import.meta.glob('/src/**/*.{ts,vue}', { query: '?raw', import: 'default', eager: true });
        const importers = Object.entries(sources)
            .filter(([path]) => !path.endsWith('removed-files.test.ts'))
            .filter(([, source]) =>
                /\b(PickList|CardDeck|WorldPanel|CrucibleCard|CrucibleView|CrucibleForm|TagPicker)\b/.test(
                    source as string
                )
            )
            .map(([path]) => path);
        expect(Object.keys(sources).length).toBeGreaterThan(10);
        expect(importers).toEqual([]);
    });
});
