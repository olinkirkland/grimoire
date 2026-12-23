import { describe, expect, it } from 'vitest';
import { railPosition } from './designer-rail';
import type { WorldDocument } from '@/utils/world/world-library';

const TALENTS = [
    { id: 'bulwark', name: 'Bulwark', core: false, blocks: [] },
    { id: 'mastery', name: 'Mastery', core: true, blocks: [{ type: 'text' }] }
];

describe('railPosition', () => {
    it('puts talent pages under the step holding the talent picker', () => {
        const document: WorldDocument = {
            id: 'w',
            name: 'W',
            paths: [{ id: 'fighter', name: 'Fighter', coreTalent: 'mastery', talents: ['bulwark'] }],
            talents: TALENTS,
            steps: [{ id: 'a', blocks: [] }, { id: 'b', blocks: [{ type: 'talent-picker' }] }, { id: 'c' }]
        };
        // Paths & Talents, a, b, Mastery (core first), Bulwark, c
        expect(railPosition(document, { view: 'catalog' })).toBe(0);
        expect(railPosition(document, { view: 'step', index: 1 })).toBe(2);
        expect(railPosition(document, { view: 'talent', index: 1 })).toBe(3);
        expect(railPosition(document, { view: 'talent', index: 0 })).toBe(4);
        expect(railPosition(document, { view: 'step', index: 2 })).toBe(5);
    });

    it('puts talent pages under Paths & Talents when no step holds a picker, and misses unknown places', () => {
        const document: WorldDocument = { id: 'w', name: 'W', talents: TALENTS, steps: [{ id: 'a' }] };
        expect(railPosition(document, { view: 'talent', index: 1 })).toBe(1);
        expect(railPosition(document, { view: 'talent', index: 0 })).toBe(2);
        expect(railPosition(document, { view: 'step', index: 0 })).toBe(3);
        expect(railPosition(document, { view: 'step', index: 4 })).toBe(-1);
    });
});
