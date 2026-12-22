import { PORTRAIT_IDS } from '@/utils/portraits';
import { describe, expect, it } from 'vitest';
import { imagePickerConfig, imagePickerValue, offeredPortraits, unknownPortraits } from './image-picker';
import { blockSchema } from './registry';

describe('image-picker block', () => {
    it('parses a minimal and a full config', () => {
        expect(blockSchema.safeParse({ type: 'image-picker', bind: 'identity.portrait' }).success).toBe(true);
        const full = { type: 'image-picker', portraits: ['dwarf-cleric'], allowUrl: true, bind: 'identity.portrait' };
        expect(imagePickerConfig.safeParse(full).success).toBe(true);
    });

    it('rejects unknown keys, a missing bind and badly shaped values', () => {
        expect(imagePickerConfig.safeParse({ type: 'image-picker' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', extra: 1 }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', allowUrl: 'yes' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', portraits: ['Not Id'] }).success).toBe(
            false
        );
    });

    it('offers all portraits when none (or only unknown ones) are named', () => {
        expect(offeredPortraits({})).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: [] })).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: ['nobody'] })).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: ['tiefling-bard', 'dwarf-cleric', 'nobody'] })).toEqual([
            'dwarf-cleric',
            'tiefling-bard'
        ]);
    });

    it('finds the named ids that are no built-in portrait', () => {
        expect(unknownPortraits(['dwarf-cleric', 'nobody'])).toEqual([{ index: 1, id: 'nobody' }]);
        expect(unknownPortraits(undefined)).toEqual([]);
    });

    it('stores an offered portrait id, and an https URL only when allowed', () => {
        const portraitsOnly = imagePickerValue({ portraits: ['dwarf-cleric'] });
        expect(portraitsOnly.safeParse('dwarf-cleric').success).toBe(true);
        expect(portraitsOnly.safeParse('tiefling-bard').success).toBe(false);
        expect(portraitsOnly.safeParse('https://example.com/a.png').success).toBe(false);

        const withUrl = imagePickerValue({ allowUrl: true });
        expect(withUrl.safeParse('tiefling-bard').success).toBe(true);
        expect(withUrl.safeParse('https://example.com/a.png').success).toBe(true);
        expect(withUrl.safeParse('http://example.com/a.png').success).toBe(false);
        expect(withUrl.safeParse('javascript:alert(1)').success).toBe(false);
        expect(withUrl.safeParse(3).success).toBe(false);
    });
});
