import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    ANONYMOUS_FILE,
    anonymousUrl,
    getPortrait,
    groupPortraits,
    isHttpsUrl,
    PORTRAIT_CATEGORIES,
    PORTRAIT_IDS,
    PORTRAITS,
    portraitLabel,
    portraitPath,
    portraitSrc,
    portraitUrl,
    setGroup,
    triState
} from './portraits';

const PUBLIC = resolve(__dirname, '../../public/portraits');

describe('portraits', () => {
    it('labels a portrait from its name, keeping "Half-" joined', () => {
        expect(portraitLabel('dwarf-cleric')).toBe('Dwarf Cleric');
        expect(portraitLabel('half-orc-barbarian')).toBe('Half-Orc Barbarian');
        expect(portraitLabel('high-elf-monk')).toBe('High Elf Monk');
    });

    it('lists every built-in portrait with a dotted id, its category folder and a human label', () => {
        expect(PORTRAITS).toHaveLength(14);
        expect(getPortrait('high-fantasy.tiefling-bard')).toEqual({
            id: 'high-fantasy.tiefling-bard',
            file: 'high-fantasy/tiefling-bard.jpg',
            label: 'Tiefling Bard',
            category: 'high-fantasy'
        });
        expect(getPortrait('tiefling-bard')).toBeUndefined();
        expect(new Set(PORTRAIT_IDS).size).toBe(14);
        expect(PORTRAIT_CATEGORIES.map((category) => category.label)).toEqual(['High Fantasy', 'Doskvol', 'Woodland']);
    });

    it('has a file on disk for every portrait and for Anonymous, which is not pickable', () => {
        for (const portrait of PORTRAITS) expect(existsSync(resolve(PUBLIC, portrait.file)), portrait.file).toBe(true);
        expect(existsSync(resolve(PUBLIC, ANONYMOUS_FILE))).toBe(true);
        expect(PORTRAITS.some((portrait) => portrait.file === ANONYMOUS_FILE)).toBe(false);
        expect(anonymousUrl()).toMatch(/\/portraits\/anonymous\.jpg$/);
    });

    it('groups portraits by category in catalog order, leaving out empty categories', () => {
        const groups = groupPortraits(['woodland.badger-lord', 'high-fantasy.dwarf-cleric', 'nobody']);
        expect(groups.map((group) => group.category.id)).toEqual(['high-fantasy', 'woodland']);
        expect(groups[0].portraits.map((portrait) => portrait.id)).toEqual(['high-fantasy.dwarf-cleric']);
        expect(groupPortraits(PORTRAIT_IDS).map((group) => group.portraits.length)).toEqual([10, 2, 2]);
        expect(groupPortraits([])).toEqual([]);
    });

    it('works out a tri-state of a group and ticks or unticks a whole group', () => {
        const woodland = ['woodland.badger-lord', 'woodland.mouse-chronicler'];
        expect(triState(woodland, [])).toBe('none');
        expect(triState(woodland, ['woodland.badger-lord'])).toBe('some');
        expect(triState(woodland, [...woodland, 'doskvol.skovlander-cutter'])).toBe('all');
        expect(setGroup(woodland, ['doskvol.skovlander-cutter', 'woodland.badger-lord'], true)).toEqual([
            'doskvol.skovlander-cutter',
            ...woodland
        ]);
        expect(setGroup(woodland, ['doskvol.skovlander-cutter', 'woodland.badger-lord'], false)).toEqual([
            'doskvol.skovlander-cutter'
        ]);
    });

    it('serves portraits from their category folder', () => {
        const portrait = getPortrait('high-fantasy.gnome-wizard');
        expect(portrait && portraitUrl(portrait)).toMatch(/portraits\/high-fantasy\/gnome-wizard\.jpg$/);
    });

    it('joins the portraits folder to a base with or without a trailing slash', () => {
        expect(portraitPath('/grimoire', 'a/b.jpg')).toBe('/grimoire/portraits/a/b.jpg');
        expect(portraitPath('/grimoire/', 'a/b.jpg')).toBe('/grimoire/portraits/a/b.jpg');
        expect(portraitPath('/', 'a/b.jpg')).toBe('/portraits/a/b.jpg');
    });

    it('never runs the base into the folder name', () => {
        expect(portraitSrc('high-fantasy.dwarf-cleric')).toMatch(
            /(^|[^/])\/portraits\/high-fantasy\/dwarf-cleric\.jpg$/
        );
        expect(portraitSrc('high-fantasy.dwarf-cleric')).not.toMatch(/[a-z]portraits/);
    });

    it('accepts only absolute https URLs', () => {
        expect(isHttpsUrl('https://example.com/a.png')).toBe(true);
        expect(isHttpsUrl('http://example.com/a.png')).toBe(false);
        expect(isHttpsUrl('https://')).toBe(false);
        expect(isHttpsUrl('data:image/png;base64,AAAA')).toBe(false);
        expect(isHttpsUrl(`https://example.com/${'a'.repeat(3000)}`)).toBe(false);
    });

    it('turns a stored value into an image source, or null', () => {
        expect(portraitSrc('doskvol.tycherosi-whisper')).toMatch(/doskvol\/tycherosi-whisper\.jpg$/);
        expect(portraitSrc('https://example.com/a.png')).toBe('https://example.com/a.png');
        expect(portraitSrc('dwarf-cleric')).toBeNull();
        expect(portraitSrc(42)).toBeNull();
        expect(portraitSrc(undefined)).toBeNull();
    });
});
