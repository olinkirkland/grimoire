import { catalogIssues } from '@/utils/designer/catalog-issues';
import { renameDataId } from '@/utils/designer/data-refs';
import type { WorldDocument } from '@/utils/world/world-library';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { loadWorldLeniently, parseWorld } from './index';

const good = { kind: 'stat', bind: 'stats', stat: 'brawn', amount: -1 };

/** The test world with these effects on its first path and first talent. */
function worldWith(...effects: unknown[]): WorldDocument {
    const doc = structuredClone(testWorld) as unknown as Record<'paths' | 'talents', Record<string, unknown>[]>;
    doc.paths[0].effects = effects;
    doc.talents[0].effects = effects;
    return doc as unknown as WorldDocument;
}

function errorsOf(doc: unknown) {
    const parsed = parseWorld(doc);
    return parsed.ok ? [] : parsed.errors;
}

describe('effects of paths and talents', () => {
    it('must name a stat of a Stats block', () => {
        expect(errorsOf(worldWith(good))).toEqual([]);
        const problems = [
            { path: 'effects[0].bind', message: '"path" is not an existing Stats block' },
            { path: 'effects[1].stat', message: 'The Stats block at "stats" has no stat "ghost"' }
        ];
        const doc = worldWith({ ...good, bind: 'path' }, { ...good, stat: 'ghost' }, good);
        expect(errorsOf(doc)).toEqual(
            ['paths[0]', 'talents[0]'].flatMap((owner) =>
                problems.map(({ path, message }) => ({ path: `${owner}.${path}`, message }))
            )
        );
        // The forms list the same problems.
        expect(catalogIssues(doc).paths.get(0)).toEqual(problems);
        expect(catalogIssues(doc).talents.get(0)).toEqual(problems);
        expect(catalogIssues(worldWith(good)).paths.get(0)).toBeUndefined();
        expect(errorsOf(worldWith({ ...good, amount: 1.5 })).length).toBeGreaterThan(0);
    });

    it('must name an Input Text List to add entries, and have some', () => {
        const list = { kind: 'list', bind: 'heritage.wises', entries: ['War'] };
        expect(errorsOf(worldWith(list))).toEqual([]);
        expect(catalogIssues(worldWith(list)).paths.get(0)).toBeUndefined();
        const problem = { path: 'effects[0].bind', message: '"stats" is not an existing Input Text List' };
        const doc = worldWith({ ...list, bind: 'stats' }, list, { ...list, entries: [] });
        expect(catalogIssues(worldWith({ ...list, bind: 'stats' })).talents.get(0)).toEqual([problem]);
        expect(errorsOf(worldWith({ ...list, entries: [''] })).length).toBeGreaterThan(0);
        expect(loadWorldLeniently(doc, { id: 'x', name: 'X' }).paths[0].effects).toEqual([list]);
    });

    it('cost only themselves when broken, never the path or talent', () => {
        const doc = worldWith({ kind: 'nope' }, { ...good, stat: 'ghost' }, good, { ...good, amount: 'x' });
        const world = loadWorldLeniently(doc, { id: 'x', name: 'X' });
        expect(parseWorld(world).ok).toBe(true);
        expect(world.paths).toHaveLength(testWorld.paths.length);
        expect(world.talents).toHaveLength(testWorld.talents.length);
        expect(world.paths[0].effects).toEqual([good]);
        expect(world.talents[0].effects).toEqual([good]);
    });

    it('follow a renamed talent whose page holds the Stats block', () => {
        const effect = { ...good, bind: 'talents.a.power' };
        const doc = {
            paths: [{ id: 'p', effects: [effect] }],
            talents: [{ id: 'a', effects: [effect] }]
        } as unknown as WorldDocument;
        const renamed = { ...effect, bind: 'talents.b.power' };
        expect(renameDataId(doc, 'talent', 0, 'b')).toEqual({
            paths: [{ id: 'p', effects: [renamed] }],
            talents: [{ id: 'b', effects: [renamed] }]
        });
    });
});
