import { parseWorld } from '@/schema/parse-world';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { isOldFormat, migrateWorld } from './migrate-world';

/** A world in the format before core talents moved onto paths. */
function oldWorld() {
    return {
        schemaVersion: 1,
        id: 'old',
        name: 'Old World',
        steps: [
            {
                id: 'path',
                label: 'Path',
                blocks: [
                    { type: 'text', body: 'Pick a path.' },
                    { type: 'text', title: 'Heads up', body: 'Paths matter.', variant: 'advice' },
                    { type: 'text', title: 'Only a title', body: '', variant: 'growth' }
                ]
            }
        ],
        paths: [
            { id: 'fighter', name: 'Fighter', description: 'Fights.' },
            { id: 'wizard', name: 'Wizard', description: 'Casts.' }
        ],
        talents: [
            { id: 'mastery', name: 'Mastery', path: 'fighter', core: true, text: 'Hit.' },
            { id: 'bulwark', name: 'Bulwark', path: 'fighter', core: false, text: 'Block.' },
            {
                id: 'spellcraft',
                name: 'Spellcraft',
                path: 'wizard',
                core: true,
                text: 'Cast.',
                page: 12,
                blocks: [{ type: 'text', body: 'Pick spells.', variant: 'optional' }]
            }
        ],
        tables: {}
    };
}

describe('migrateWorld', () => {
    it('moves core talents and talents onto their paths and drops talent.path', () => {
        const world = migrateWorld(oldWorld());
        expect(world.paths).toEqual([
            { id: 'fighter', name: 'Fighter', description: 'Fights.', coreTalent: 'mastery', talents: ['bulwark'] },
            { id: 'wizard', name: 'Wizard', description: 'Casts.', coreTalent: 'spellcraft' }
        ]);
        expect(world.talents.every((talent) => !('path' in talent))).toBe(true);
        // Book pages go too, as before.
        expect('page' in world.talents[2]).toBe(false);
    });

    it('turns text block variants into badges and folds titles into the body', () => {
        const world = migrateWorld(oldWorld());
        expect(world.steps[0].blocks).toEqual([
            { type: 'text', body: 'Pick a path.', badge: 'Guide' },
            { type: 'text', body: '**Heads up**\nPaths matter.', badge: 'Advice' },
            { type: 'text', body: '**Only a title**', badge: 'Growth' }
        ]);
        expect(world.talents[2].blocks).toEqual([{ type: 'text', body: 'Pick spells.', badge: 'Optional' }]);
    });

    it('gives a world that the strict schema accepts, and is idempotent', () => {
        const world = migrateWorld(oldWorld());
        expect(parseWorld(world).ok).toBe(true);
        expect(isOldFormat(world)).toBe(false);
        expect(migrateWorld(world)).toEqual(world);
    });

    it('migrates a character snapshot the same way', () => {
        const { paths, talents, steps } = oldWorld();
        const snapshot = { id: 'old', name: 'Old World', steps, paths: [paths[1]], talents: [talents[2]] };
        const migrated = migrateWorld(snapshot);
        expect(migrated.paths).toEqual([{ ...paths[1], coreTalent: 'spellcraft' }]);
        expect(migrated.talents[0]).not.toHaveProperty('path');
        expect(migrated.talents[0].blocks).toEqual([{ type: 'text', body: 'Pick spells.', badge: 'Optional' }]);
    });

    it('leaves a world already in the new format unchanged', () => {
        expect(isOldFormat(testWorld)).toBe(false);
        expect(migrateWorld(testWorld)).toEqual(testWorld);
        // A designer draft whose path has no core talent yet is not taken for an old world.
        const draft = { ...testWorld, paths: [{ id: 'rogue', name: 'Rogue', description: '' }] };
        expect(migrateWorld(draft)).toEqual(draft);
    });

    it('passes anything that is not an object through', () => {
        expect(migrateWorld(null)).toBeNull();
        expect(migrateWorld('text')).toBe('text');
        expect(isOldFormat([1])).toBe(false);
    });
});
