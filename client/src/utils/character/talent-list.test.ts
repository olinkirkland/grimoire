import { parseWorld, type World } from '@/schema';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { orderByPath, orderChosen, rowState } from './talent-list';

function loadWorld(): World {
    const result = parseWorld(structuredClone(testWorld));
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('orderChosen', () => {
    const world = loadWorld();

    it('puts the core talent first, then the picks in the order they were made', () => {
        const ids = ['countermagic', 'spellcraft', 'alchemist'];
        expect(orderChosen(world, ids).map((talent) => talent.id)).toEqual(['spellcraft', 'countermagic', 'alchemist']);
    });

    it('skips ids the world does not know', () => {
        expect(orderChosen(world, ['ghost', 'bulwark']).map((talent) => talent.id)).toEqual(['bulwark']);
    });
});

describe('orderByPath', () => {
    it("lists the path's own talents first, each group in world order", () => {
        const world = loadWorld();
        const talents = world.talents.filter((talent) => ['bulwark', 'alchemist', 'tactician'].includes(talent.id));
        expect(orderByPath(talents, world, 'wizard').map((talent) => talent.id)).toEqual([
            'alchemist',
            'bulwark',
            'tactician'
        ]);
    });
});

describe('rowState', () => {
    it('maps each pick problem to the look of its row', () => {
        expect(rowState(null)).toBe('open');
        expect(rowState({ reason: 'taken' })).toBe('added');
        expect(rowState({ reason: 'full' })).toBe('full');
        expect(rowState({ reason: 'unmet', rules: [] })).toBe('locked');
        expect(rowState({ reason: 'breaks', talents: [] })).toBe('locked');
    });
});
