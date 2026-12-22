import { PORTRAIT_IDS } from '@/utils/portraits';
import { describe, expect, it } from 'vitest';
import { imagePickerConfig, imagePickerValue, offeredPortraits, unknownPortraits } from './image-picker';
import { blockSchema } from './registry';

describe('image-picker block', () => {
    it('parses a minimal and a full config', () => {
        expect(blockSchema.safeParse({ type: 'image-picker', bind: 'identity.portrait' }).success).toBe(true);
        const full = {
            type: 'image-picker',
            portraits: ['high-fantasy.dwarf-cleric'],
            allowUrl: true,
            bind: 'identity.portrait'
        };
        expect(imagePickerConfig.safeParse(full).success).toBe(true);
    });

    it('rejects unknown keys, a missing bind and badly shaped values', () => {
        expect(imagePickerConfig.safeParse({ type: 'image-picker' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', extra: 1 }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', allowUrl: 'yes' }).success).toBe(false);
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', portraits: ['Not Id'] }).success).toBe(
            false
        );
        expect(imagePickerConfig.safeParse({ type: 'image-picker', bind: 'a', portraits: ['a..b'] }).success).toBe(
            false
        );
    });

    it('offers all portraits when none (or only unknown ones) are named', () => {
        expect(offeredPortraits({})).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: [] })).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: ['nobody'] })).toEqual(PORTRAIT_IDS);
        expect(offeredPortraits({ portraits: ['dwarf-cleric'] })).toEqual(PORTRAIT_IDS);
        expect(
            offeredPortraits({ portraits: ['woodland.badger-lord', 'high-fantasy.dwarf-cleric', 'nobody'] })
        ).toEqual(['high-fantasy.dwarf-cleric', 'woodland.badger-lord']);
    });

    it('finds the named ids that are no built-in portrait', () => {
        expect(unknownPortraits(['high-fantasy.dwarf-cleric', 'dwarf-cleric'])).toEqual([
            { index: 1, id: 'dwarf-cleric' }
        ]);
        expect(unknownPortraits(undefined)).toEqual([]);
    });

    it('stores an offered portrait id, and an https URL only when allowed', () => {
        const portraitsOnly = imagePickerValue({ portraits: ['high-fantasy.dwarf-cleric'] });
        expect(portraitsOnly.safeParse('high-fantasy.dwarf-cleric').success).toBe(true);
        expect(portraitsOnly.safeParse('high-fantasy.tiefling-bard').success).toBe(false);
        expect(portraitsOnly.safeParse('https://example.com/a.png').success).toBe(false);

        const withUrl = imagePickerValue({ allowUrl: true });
        expect(withUrl.safeParse('high-fantasy.tiefling-bard').success).toBe(true);
        expect(withUrl.safeParse('tiefling-bard').success).toBe(false);
        expect(withUrl.safeParse('https://example.com/a.png').success).toBe(true);
        expect(withUrl.safeParse('http://example.com/a.png').success).toBe(false);
        expect(withUrl.safeParse('javascript:alert(1)').success).toBe(false);
        expect(withUrl.safeParse(3).success).toBe(false);
    });
});
