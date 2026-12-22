import testWorld from '@/worlds/test-world.json';
import { loadWorldLeniently, parseWorld } from '@/schema';
import { describe, expect, it } from 'vitest';
import {
    applyTheme,
    documentTheme,
    isThemeId,
    resolveTheme,
    THEME_IDS,
    themeAround,
    tooltipTheme,
    withDocumentTheme
} from './theme';

describe('resolveTheme', () => {
    it("uses the active world's theme", () => {
        expect(resolveTheme('high-fantasy')).toBe('high-fantasy');
        expect(resolveTheme('woodland')).toBe('woodland');
    });

    it('falls back to Grimwild Light when the world names none, or an unknown one', () => {
        expect(resolveTheme(undefined)).toBe('grimwild-light');
        expect(resolveTheme('neon')).toBe('grimwild-light');
    });

    it('falls back to Grimwild Light for a system still set to the removed dark theme', () => {
        const removed = ['grimwild', 'dark'].join('-');
        expect(resolveTheme(removed)).toBe('grimwild-light');
        expect(documentTheme({ id: 'w', theme: removed })).toBe('grimwild-light');
        const fallback = { id: 'f', name: 'F' };
        expect(loadWorldLeniently({ ...testWorld, theme: removed }, fallback).theme).toBeUndefined();
    });
});

describe('theme helpers', () => {
    it('knows the four themes', () => {
        expect(THEME_IDS).toEqual(['grimwild-light', 'haunted-city', 'high-fantasy', 'woodland']);
        expect(isThemeId('woodland')).toBe(true);
        expect(isThemeId('Woodland')).toBe(false);
        expect(isThemeId(3)).toBe(false);
    });

    it('reads and writes a world document theme', () => {
        expect(documentTheme({ id: 'w' })).toBe('grimwild-light');
        expect(documentTheme({ id: 'w', theme: 'nope' })).toBe('grimwild-light');
        const doc = { id: 'w', name: 'W' };
        const next = withDocumentTheme(doc, 'haunted-city');
        expect(next).toEqual({ id: 'w', name: 'W', theme: 'haunted-city' });
        expect(doc).toEqual({ id: 'w', name: 'W' });
    });

    it('applies a theme as data-theme on the root', () => {
        const root = document.createElement('div');
        applyTheme('high-fantasy', root);
        expect(root.getAttribute('data-theme')).toBe('high-fantasy');
    });
});

describe('the theme of a teleported part', () => {
    function inTheme(theme: string) {
        const page = document.createElement('main');
        page.dataset.theme = theme;
        return page.appendChild(document.createElement('button'));
    }

    it("is the page's around the element", () => {
        expect(themeAround(inTheme('woodland'))).toBe('woodland');
        expect(themeAround(document.createElement('button'))).toBeUndefined();
        expect(themeAround(null)).toBeUndefined();
    });

    it('is given to tooltips on Haunted City only', () => {
        expect(tooltipTheme(inTheme('haunted-city'))).toBe('haunted-city');
        expect(tooltipTheme(inTheme('woodland'))).toBeUndefined();
        expect(tooltipTheme(null)).toBeUndefined();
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
