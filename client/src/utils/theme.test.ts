import testWorld from '@/worlds/test-world.json';
import { loadWorldLeniently, parseWorld } from '@/schema';
import { describe, expect, it } from 'vitest';
import { applyTheme, documentTheme, isThemeId, resolveTheme, THEME_IDS, withDocumentTheme } from './theme';

describe('resolveTheme', () => {
    it('uses the app theme when "always use" is on, whatever the world picks', () => {
        expect(resolveTheme({ appTheme: 'woodland', alwaysUseAppTheme: true, worldTheme: 'high-fantasy' })).toBe(
            'woodland'
        );
        expect(resolveTheme({ appTheme: 'grimwild-dark', alwaysUseAppTheme: true, worldTheme: undefined })).toBe(
            'grimwild-dark'
        );
    });

    it("uses the world's theme when 'always use' is off", () => {
        expect(resolveTheme({ appTheme: 'woodland', alwaysUseAppTheme: false, worldTheme: 'high-fantasy' })).toBe(
            'high-fantasy'
        );
    });

    it('falls back to Grimwild Light when the world names none, or an unknown one', () => {
        expect(resolveTheme({ appTheme: 'woodland', alwaysUseAppTheme: false, worldTheme: undefined })).toBe(
            'grimwild-light'
        );
        expect(resolveTheme({ appTheme: 'woodland', alwaysUseAppTheme: false, worldTheme: 'neon' })).toBe(
            'grimwild-light'
        );
    });
});

describe('theme helpers', () => {
    it('knows the four themes', () => {
        expect(THEME_IDS).toEqual(['grimwild-light', 'grimwild-dark', 'high-fantasy', 'woodland']);
        expect(isThemeId('woodland')).toBe(true);
        expect(isThemeId('Woodland')).toBe(false);
        expect(isThemeId(3)).toBe(false);
    });

    it('reads and writes a world document theme', () => {
        expect(documentTheme({ id: 'w' })).toBe('grimwild-light');
        expect(documentTheme({ id: 'w', theme: 'nope' })).toBe('grimwild-light');
        const doc = { id: 'w', name: 'W' };
        const next = withDocumentTheme(doc, 'grimwild-dark');
        expect(next).toEqual({ id: 'w', name: 'W', theme: 'grimwild-dark' });
        expect(doc).toEqual({ id: 'w', name: 'W' });
    });

    it('applies a theme as data-theme on the root', () => {
        const root = document.createElement('div');
        applyTheme('high-fantasy', root);
        expect(root.getAttribute('data-theme')).toBe('high-fantasy');
    });
});

describe('the world theme field', () => {
    it('is optional and accepts each theme', () => {
        expect(parseWorld(testWorld).ok).toBe(true);
        for (const theme of THEME_IDS) expect(parseWorld({ ...testWorld, theme }).ok).toBe(true);
    });

    it('rejects an unknown theme strictly, and the lenient loader drops it', () => {
        const doc = { ...testWorld, theme: 'neon' };
        const strict = parseWorld(doc);
        expect(strict.ok).toBe(false);
        if (!strict.ok) expect(strict.errors.some((error) => error.path === 'theme')).toBe(true);
        const fallback = { id: 'f', name: 'F' };
        expect(loadWorldLeniently(doc, fallback).theme).toBeUndefined();
        expect(loadWorldLeniently({ ...testWorld, theme: 'woodland' }, fallback).theme).toBe('woodland');
    });
});
