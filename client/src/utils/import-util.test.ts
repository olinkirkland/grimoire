import type Adventurer from '@/adventurer';
import { useAdventurersStore } from '@/store/adventurers-store';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import bard from '../../test/fixtures/bard.json';
import { encodeURI } from './adventurer-util';
import { importEncodedAdventurer } from './import-util';

beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
});

describe('importEncodedAdventurer', () => {
    it('imports a valid encoded character with a fresh id', () => {
        const source = bard as unknown as Adventurer;
        const result = importEncodedAdventurer(encodeURI(source));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.id).not.toBe(source.id);
        expect(result.name).toBe(source.name);
        expect(useAdventurersStore().adventurers.some((a) => a.id === result.id)).toBe(true);
    });

    it('fails on garbage input without adding anything', () => {
        for (const input of ['', '!!!not-base64!!!', 'aGVsbG8']) {
            expect(importEncodedAdventurer(input).ok).toBe(false);
        }
        expect(useAdventurersStore().adventurers).toHaveLength(0);
    });

    it('fails when the payload does not validate', () => {
        const encoded = btoa(JSON.stringify({ name: 5 }))
            .replace(/\+/g, '-')
            .replace(/\//g, '_');
        expect(importEncodedAdventurer(encoded).ok).toBe(false);
        expect(useAdventurersStore().adventurers).toHaveLength(0);
    });
});
