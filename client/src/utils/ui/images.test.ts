import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    ANONYMOUS_FILE,
    anonymousUrl,
    getImage,
    groupImages,
    IMAGE_CATEGORIES,
    IMAGE_IDS,
    imagePath,
    IMAGES,
    imageSrc,
    imageUrl,
    isHttpsUrl,
    setGroup,
    triState
} from './images';

const PUBLIC = resolve(__dirname, '../../../public/portraits');

describe('images', () => {
    it('lists every built-in image with a dotted id, its category folder and its file name', () => {
        expect(IMAGES).toHaveLength(6);
        expect(getImage('high-fantasy.tiefling-bard')).toEqual({
            id: 'high-fantasy.tiefling-bard',
            file: 'high-fantasy/tiefling-bard.jpg',
            fileName: 'tiefling-bard.jpg',
            category: 'high-fantasy'
        });
        expect(getImage('tiefling-bard')).toBeUndefined();
        expect(new Set(IMAGE_IDS).size).toBe(6);
        expect(IMAGE_CATEGORIES.map((category) => category.label)).toEqual(['High Fantasy']);
    });

    it('has no generated display names', () => {
        for (const image of IMAGES) expect(Object.keys(image).sort()).toEqual(['category', 'file', 'fileName', 'id']);
    });

    it('has a file on disk for every image and for Anonymous, which is not pickable', () => {
        for (const image of IMAGES) expect(existsSync(resolve(PUBLIC, image.file)), image.file).toBe(true);
        expect(existsSync(resolve(PUBLIC, ANONYMOUS_FILE))).toBe(true);
        expect(IMAGES.some((image) => image.file === ANONYMOUS_FILE)).toBe(false);
        expect(anonymousUrl()).toMatch(/\/portraits\/anonymous\.jpg$/);
    });

    it('groups images by category in catalog order, leaving out empty categories', () => {
        // A removed portrait and an unknown id are left out, in catalog order.
        const groups = groupImages([
            'high-fantasy.tabaxi-ranger',
            'woodland.badger-lord',
            'high-fantasy.dwarf-cleric',
            'nobody'
        ]);
        expect(groups.map((group) => group.category.id)).toEqual(['high-fantasy']);
        expect(groups[0].images.map((image) => image.id)).toEqual([
            'high-fantasy.dwarf-cleric',
            'high-fantasy.tabaxi-ranger'
        ]);
        expect(groupImages(IMAGE_IDS).map((group) => group.images.length)).toEqual([6]);
        expect(groupImages([])).toEqual([]);
    });

    it('works out a tri-state of a group and ticks or unticks a whole group', () => {
        // With one category, a group is the first two images; the rest stand in for another category's.
        const [first, second, third] = IMAGE_IDS;
        const group = [first, second];
        expect(triState(group, [])).toBe('none');
        expect(triState(group, [first])).toBe('some');
        expect(triState(group, [...group, third])).toBe('all');
        expect(setGroup(group, [third, first], true)).toEqual([first, second, third]);
        expect(setGroup(group, [third, first], false)).toEqual([third]);
    });

    it('serves images from their category folder', () => {
        const image = getImage('high-fantasy.genasi-sorcerer');
        expect(image && imageUrl(image)).toMatch(/portraits\/high-fantasy\/genasi-sorcerer\.jpg$/);
    });

    it('joins the images folder to a base with or without a trailing slash', () => {
        expect(imagePath('/grimoire', 'a/b.jpg')).toBe('/grimoire/portraits/a/b.jpg');
        expect(imagePath('/grimoire/', 'a/b.jpg')).toBe('/grimoire/portraits/a/b.jpg');
        expect(imagePath('/', 'a/b.jpg')).toBe('/portraits/a/b.jpg');
    });

    it('never runs the base into the folder name', () => {
        expect(imageSrc('high-fantasy.dwarf-cleric')).toMatch(/(^|[^/])\/portraits\/high-fantasy\/dwarf-cleric\.jpg$/);
        expect(imageSrc('high-fantasy.dwarf-cleric')).not.toMatch(/[a-z]portraits/);
    });

    it('accepts only absolute https URLs', () => {
        expect(isHttpsUrl('https://example.com/a.png')).toBe(true);
        expect(isHttpsUrl('http://example.com/a.png')).toBe(false);
        expect(isHttpsUrl('https://')).toBe(false);
        expect(isHttpsUrl('data:image/png;base64,AAAA')).toBe(false);
        expect(isHttpsUrl(`https://example.com/${'a'.repeat(3000)}`)).toBe(false);
    });

    it('turns a stored value into an image source, or null', () => {
        expect(imageSrc('high-fantasy.wood-elf-beast')).toMatch(/high-fantasy\/wood-elf-beast\.jpg$/);
        expect(imageSrc('https://example.com/a.png')).toBe('https://example.com/a.png');
        expect(imageSrc('dwarf-cleric')).toBeNull();
        // A portrait removed from the catalog shows Anonymous, as any unknown id does.
        expect(imageSrc('woodland.badger-lord')).toBeNull();
        expect(imageSrc('doskvol.tycherosi-whisper')).toBeNull();
        expect(imageSrc(42)).toBeNull();
        expect(imageSrc(undefined)).toBeNull();
    });
});
