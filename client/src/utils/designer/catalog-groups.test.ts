import { describe, expect, it } from 'vitest';
import {
    catalogGroups,
    indexAfterMove,
    indexAfterRemove,
    indexAfterReorder,
    pickerStepIndex,
    talentPages
} from './catalog-groups';
import type { WorldDocument } from '@/utils/world/world-library';

const DOCUMENT: WorldDocument = {
    id: 'w',
    name: 'W',
    paths: [
        { id: 'fighter', name: 'Fighter', coreTalent: 'mastery', talents: ['bulwark', 'ghost', 7] },
        { id: 'wizard' },
        { id: 'knight', name: 'Knight', coreTalent: 'mastery' },
        'junk'
    ],
    talents: [
        { id: 'bulwark', name: 'Bulwark', core: false, blocks: [] },
        { id: 'mastery', name: 'Mastery', core: true, blocks: [{ type: 'text' }] },
        { id: 'lost', name: 'Lost', core: true },
        { id: 'stray', blocks: [] }
    ],
    steps: [{ id: 'a', blocks: [] }, { id: 'b', blocks: [{ type: 'text' }, { type: 'talent-picker' }] }, 'junk']
};

describe('catalog groups', () => {
    it('groups talents under the paths that name them, core first, and the rest under No path', () => {
        const groups = catalogGroups(DOCUMENT);
        expect(groups.map((group) => group.path?.name ?? null)).toEqual(['Fighter', 'wizard', 'Knight', '', null]);
        expect(groups[0].talents.map((talent) => talent.name)).toEqual(['Mastery', 'Bulwark']);
        expect(groups[0].talents.map((talent) => talent.index)).toEqual([1, 0]);
        // A core talent shared by a second path is listed under the first only.
        expect(groups[2].talents).toEqual([]);
        expect(groups[4].talents.map((talent) => talent.index)).toEqual([2, 3]);
        expect(catalogGroups({ id: 'w', name: 'W' })).toEqual([]);
    });

    it('lists talent pages in catalog order, and finds the step that holds the talent picker', () => {
        expect(talentPages(DOCUMENT).map((talent) => talent.index)).toEqual([1, 0, 3]);
        expect(pickerStepIndex(DOCUMENT)).toBe(1);
        expect(pickerStepIndex({ id: 'w', name: 'W', steps: 'none' })).toBe(-1);
    });

    it('keeps a selected index on its item when items move or are removed', () => {
        expect(indexAfterMove(2, 2, -1)).toBe(1);
        expect(indexAfterMove(1, 2, -1)).toBe(2);
        expect(indexAfterMove(5, 2, -1)).toBe(5);
        expect(indexAfterRemove(2, 2)).toBeNull();
        expect(indexAfterRemove(3, 2)).toBe(2);
        expect(indexAfterRemove(1, 2)).toBe(1);
    });

    it('keeps a selected index on its item when an item is dragged to a new place', () => {
        // The dragged item itself.
        expect(indexAfterReorder(1, 1, 4)).toBe(4);
        // Items it passed shift a place back (dragged down) or forward (dragged up).
        expect(indexAfterReorder(3, 1, 4)).toBe(2);
        expect(indexAfterReorder(4, 1, 4)).toBe(3);
        expect(indexAfterReorder(2, 4, 1)).toBe(3);
        expect(indexAfterReorder(1, 4, 1)).toBe(2);
        // Items outside the move stay.
        expect(indexAfterReorder(0, 1, 4)).toBe(0);
        expect(indexAfterReorder(5, 1, 4)).toBe(5);
    });
});
