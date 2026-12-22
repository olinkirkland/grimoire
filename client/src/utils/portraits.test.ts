import { describe, expect, it } from 'vitest';
import { getPortrait, isHttpsUrl, PORTRAITS, portraitLabel, portraitSrc, portraitUrl } from './portraits';

describe('portraits', () => {
    it('labels a portrait from its id, keeping "Half-" joined', () => {
        expect(portraitLabel('dwarf-cleric')).toBe('Dwarf Cleric');
        expect(portraitLabel('half-orc-barbarian')).toBe('Half-Orc Barbarian');
        expect(portraitLabel('high-elf-monk')).toBe('High Elf Monk');
    });

    it('lists every built-in portrait with an id taken from its file', () => {
        expect(PORTRAITS).toHaveLength(14);
        expect(getPortrait('tiefling-bard')).toEqual({
            id: 'tiefling-bard',
            file: 'tiefling-bard.jpg',
            label: 'Tiefling Bard'
        });
        expect(new Set(PORTRAITS.map((portrait) => portrait.id)).size).toBe(14);
    });

    it('serves portraits from the portraits folder', () => {
        const portrait = getPortrait('gnome-wizard');
        expect(portrait && portraitUrl(portrait)).toMatch(/portraits\/gnome-wizard\.jpg$/);
    });

    it('accepts only absolute https URLs', () => {
        expect(isHttpsUrl('https://example.com/a.png')).toBe(true);
        expect(isHttpsUrl('http://example.com/a.png')).toBe(false);
        expect(isHttpsUrl('https://')).toBe(false);
        expect(isHttpsUrl('data:image/png;base64,AAAA')).toBe(false);
        expect(isHttpsUrl(`https://example.com/${'a'.repeat(3000)}`)).toBe(false);
    });

    it('turns a stored value into an image source, or null', () => {
        expect(portraitSrc('dwarf-cleric')).toMatch(/dwarf-cleric\.jpg$/);
        expect(portraitSrc('https://example.com/a.png')).toBe('https://example.com/a.png');
        expect(portraitSrc('not-a-portrait')).toBeNull();
        expect(portraitSrc(42)).toBeNull();
        expect(portraitSrc(undefined)).toBeNull();
    });
});
