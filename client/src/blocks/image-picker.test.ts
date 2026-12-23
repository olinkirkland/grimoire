import { IMAGE_IDS } from '@/utils/ui/images';
import { describe, expect, it } from 'vitest';
import { imagePickerConfig, imagePickerValue, offeredImages, unknownImages } from './image-picker';
import { blockSchema } from './registry';

describe('image-picker block', () => {
    it('parses a minimal and a full config', () => {
        expect(blockSchema.safeParse({ type: 'image-picker', bind: 'identity.portrait' }).success).toBe(true);
        const full = {
            type: 'image-picker',
            images: ['high-fantasy.dwarf-cleric'],
            allowUrl: true,
            bind: 'identity.portrait'
        };
        expect(imagePickerConfig.safeParse(full).success).toBe(true);
    });

    it('rejects unknown keys, a missing bind and badly shaped values', () => {
        expect(imagePickerConfig.safeParse({ type: 'image-picker' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', extra: 1 }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', allowUrl: 'yes' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', images: ['Not Id'] }).success).toBe(
            false
        );
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', images: ['a..b'] }).success).toBe(false);
    });

    it('offers all images when none (or only unknown ones) are named', () => {
        expect(offeredImages({})).toEqual(IMAGE_IDS);
        expect(offeredImages({ images: [] })).toEqual(IMAGE_IDS);
        expect(offeredImages({ images: ['nobody'] })).toEqual(IMAGE_IDS);
        expect(offeredImages({ images: ['dwarf-cleric'] })).toEqual(IMAGE_IDS);
        expect(
            offeredImages({ images: ['high-fantasy.tabaxi-ranger', 'high-fantasy.dwarf-cleric', 'nobody'] })
        ).toEqual(['high-fantasy.dwarf-cleric', 'high-fantasy.tabaxi-ranger']);
    });

    it('finds the named ids that are no built-in image', () => {
        expect(unknownImages(['high-fantasy.dwarf-cleric', 'dwarf-cleric'])).toEqual([
            { index: 1, id: 'dwarf-cleric' }
        ]);
        expect(unknownImages(undefined)).toEqual([]);
    });

    it('stores an offered image id, and an https URL only when allowed', () => {
        const imagesOnly = imagePickerValue({ images: ['high-fantasy.dwarf-cleric'] });
        expect(imagesOnly.safeParse('high-fantasy.dwarf-cleric').success).toBe(true);
        expect(imagesOnly.safeParse('high-fantasy.tiefling-bard').success).toBe(false);
        expect(imagesOnly.safeParse('https://example.com/a.png').success).toBe(false);

        const withUrl = imagePickerValue({ allowUrl: true });
        expect(withUrl.safeParse('high-fantasy.tiefling-bard').success).toBe(true);
        expect(withUrl.safeParse('tiefling-bard').success).toBe(false);
        expect(withUrl.safeParse('https://example.com/a.png').success).toBe(true);
        expect(withUrl.safeParse('http://example.com/a.png').success).toBe(false);
        expect(withUrl.safeParse('javascript:alert(1)').success).toBe(false);
        expect(withUrl.safeParse(3).success).toBe(false);
    });
});
