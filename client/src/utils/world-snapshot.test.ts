import { flatBlocks } from '@/blocks/registry';
import { parseCharacter } from '@/schema/character';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { parseWorld } from '@/schema/parse-world';
import type { World } from '@/schema/world';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { buildSnapshot, snapshotWorld, worldSnapshotSchema } from './world-snapshot';

function loadWorld(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error('test world is invalid');
    return result.value;
}

describe('world snapshot', () => {
    const world = loadWorld();
    const character = sampleCharacter();
    const snapshot = buildSnapshot(character, world);

    it('names the world and carries no sheet layout', () => {
        expect(snapshot.world).toEqual({
            id: 'test-world',
            name: world.name,
            ...(world.version ? { version: world.version } : {})
        });
        expect('sheet' in snapshot).toBe(false);
        expect(worldSnapshotSchema.safeParse(snapshot).success).toBe(true);
    });

    it('keeps only the talents the character took', () => {
        expect(snapshot.talents.map((talent) => talent.id)).toEqual(['spellcraft', 'mastered-theorem']);
    });

    it('keeps only the chosen path and the chosen list items', () => {
        expect(snapshot.paths.map((path) => path.id)).toEqual(['wizard']);
        // The path lists only the talents the snapshot keeps, so it still validates.
        expect(snapshot.paths[0].coreTalent).toBe('spellcraft');
        expect(snapshot.paths[0].talents).toEqual(['mastered-theorem']);
        for (const [id, list] of Object.entries(snapshot.lists)) {
            expect(list.items.length).toBeLessThanOrEqual(world.lists[id]?.items.length ?? 0);
        }
        const ids = Object.values(snapshot.lists).flatMap((list) =>
            list.items.map((entry) => (typeof entry === 'string' ? entry : entry.id))
        );
        expect(ids).toContain('hunter');
        expect(ids).toContain('Curious');
    });

    it('keeps only step blocks the character fills', () => {
        const binds = snapshot.steps
            .flatMap((step) => flatBlocks(step.blocks))
            .map((block) => ('bind' in block ? block.bind : ''));
        for (const bind of Object.keys(character.fields)) {
            const inTalent = snapshot.talents.some((talent) =>
                talent.blocks?.some((block) => 'bind' in block && block.bind === bind)
            );
            expect(inTalent || binds.includes(bind)).toBe(true);
        }
        expect(snapshot.steps.flatMap((step) => step.blocks).some((block) => block.type === 'text')).toBe(false);
    });

    it('is much smaller than the world', () => {
        expect(JSON.stringify(snapshot).length).toBeLessThan(JSON.stringify(world).length / 2);
    });

    it('rebuilds a world the character validates against without the full world', () => {
        const rebuilt = snapshotWorld({ worldId: 'test-world', worldSnapshot: snapshot });
        expect(rebuilt).not.toBeNull();
        if (!rebuilt) return;
        expect(parseCharacter(character, rebuilt).ok).toBe(true);
    });

    it('still reads an older snapshot that carries a sheet layout, and ignores it', () => {
        const old = {
            ...snapshot,
            sheet: { regions: { identity: ['identity.name'], path: ['path', 'chosen-talents'] } }
        };
        const rebuilt = snapshotWorld({ worldId: 'test-world', worldSnapshot: old });
        expect(rebuilt).not.toBeNull();
        if (!rebuilt) return;
        expect('sheet' in rebuilt).toBe(false);
        expect(parseCharacter(character, rebuilt).ok).toBe(true);
    });

    it('gives no world for an empty, broken or mismatched snapshot', () => {
        expect(snapshotWorld({ worldId: 'test-world', worldSnapshot: {} })).toBeNull();
        expect(snapshotWorld({ worldId: 'test-world', worldSnapshot: { ...snapshot, steps: 'nope' } })).toBeNull();
        expect(snapshotWorld({ worldId: 'other', worldSnapshot: snapshot })).toBeNull();
    });
});

describe('old snapshots with book pages', () => {
    it('still read back into a world', () => {
        const world = loadWorld();
        const character = sampleCharacter();
        const snapshot = JSON.parse(JSON.stringify(buildSnapshot(character, world)));
        for (const path of snapshot.paths) path.page = 3;
        for (const talent of snapshot.talents) talent.page = 4;
        const read = snapshotWorld({ worldId: character.worldId, worldSnapshot: snapshot });
        expect(read).not.toBeNull();
        expect(read?.talents.length).toBeGreaterThan(0);
    });
});
