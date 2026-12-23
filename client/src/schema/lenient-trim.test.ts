import type { Block } from '@/blocks/registry';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { crossRefIssues, type CrossRefIssue } from './cross-refs';
import { parseWorld } from './index';
import { withoutBrokenSources, withoutPayloadTargets, withoutSuggestions } from './lenient-trim';
import type { World } from './world';

const LISTS = { folk: { items: ['Ash', 'Birch'] }, lands: { items: ['Moor'] } };

/** A world with one step holding `blocks` as they are, however wrong they may be. */
function worldOf(...blocks: Record<string, unknown>[]): World {
    return {
        schemaVersion: 1,
        id: 'w',
        name: 'W',
        lists: LISTS,
        paths: [],
        talents: [],
        steps: [{ id: 'one', label: 'One', blocks: blocks as unknown as Block[] }]
    };
}

const issue = (...path: CrossRefIssue['path']): CrossRefIssue => ({ path, message: 'broken' });
/** An issue inside the step's block at `index`. */
const inBlock = (index: number, ...path: CrossRefIssue['path']) => issue('steps', 0, 'blocks', index, ...path);
const blocksOf = (world: World) => world.steps[0].blocks as unknown as Record<string, unknown>[];

const name = { type: 'text-field', bind: 'name', label: 'Name' };
const wises = { type: 'text-list', bind: 'wises', label: 'Wises', count: 2 };
const perEntry = (entries: unknown) => ({
    ...wises,
    suggestion: { enabled: true, mode: 'per-entry', lists: [], entries }
});
const choice = (source: unknown, more = {}) => ({ type: 'choice', bind: 'pick', label: 'Pick', source, ...more });

describe('a valid world', () => {
    const parsed = parseWorld(testWorld);
    if (!parsed.ok) throw new Error('fixture changed');
    const world = parsed.value;

    it('has no issues, and every trim gives back the same world', () => {
        expect(crossRefIssues(world)).toEqual([]);
        expect(withoutSuggestions(world, [])).toBe(world);
        expect(withoutBrokenSources(world, [])).toEqual({ world, rest: [] });
        expect(withoutBrokenSources(world, []).world).toBe(world);
        expect(withoutPayloadTargets(world, []).world).toBe(world);
    });
});

describe('withoutSuggestions', () => {
    it('drops the suggestion that names a missing list and keeps its block and the others', () => {
        const good = { ...name, bind: 'land', suggestion: { type: 'list', lists: ['lands'] } };
        const world = worldOf({ ...name, suggestion: { type: 'list', lists: ['folk', 'gone'] } }, good);
        const issues = crossRefIssues(world);
        expect(issues.map(({ path }) => path)).toEqual([['steps', 0, 'blocks', 0, 'suggestion', 'lists', 1]]);
        const before = structuredClone(world);
        const trimmed = withoutSuggestions(world, issues);
        expect(blocksOf(trimmed)).toEqual([name, good]);
        expect(crossRefIssues(trimmed)).toEqual([]);
        expect(world).toEqual(before);
    });

    it('clears only the broken entry of a per-entry suggestion, keeping its prompt', () => {
        const world = worldOf(
            perEntry([
                { text: 'A folk wise', lists: ['gone'], templates: ['{gone}'] },
                { lists: ['gone'] },
                { lists: ['folk'] }
            ])
        );
        const trimmed = withoutSuggestions(world, crossRefIssues(world));
        expect(blocksOf(trimmed)).toEqual([
            perEntry([{ text: 'A folk wise', lists: [] }, { lists: [] }, { lists: ['folk'] }])
        ]);
        expect(crossRefIssues(trimmed)).toEqual([]);
    });

    it('drops the whole suggestion when both it and an entry are broken, in either order', () => {
        const world = worldOf(perEntry([{ lists: ['folk'] }]));
        const whole = inBlock(0, 'suggestion', 'lists', 0);
        const entry = inBlock(0, 'suggestion', 'entries', 0, 'lists', 0);
        expect(blocksOf(withoutSuggestions(world, [whole, entry]))).toEqual([wises]);
        expect(blocksOf(withoutSuggestions(world, [entry, whole]))).toEqual([wises]);
    });

    it('reaches a block inside a frame and one on a talent page', () => {
        const broken = { ...name, suggestion: { type: 'list', lists: ['gone'] } };
        const world = worldOf({ type: 'frame', blocks: [broken] });
        world.talents = [{ id: 't', name: 'T', blocks: [{ ...broken, bind: 'other' }] }] as unknown as World['talents'];
        const trimmed = withoutSuggestions(world, crossRefIssues(world));
        expect(blocksOf(trimmed)).toEqual([{ type: 'frame', blocks: [name] }]);
        expect(trimmed.talents[0].blocks).toEqual([{ ...name, bind: 'other' }]);
    });

    it('drops a suggestion whose entries make no sense', () => {
        for (const entries of ['junk', [], [null], ['text']]) {
            const world = worldOf(perEntry(entries));
            const issues = [inBlock(0, 'suggestion', 'entries', 0, 'lists', 0)];
            expect(blocksOf(withoutSuggestions(world, issues)), JSON.stringify(entries)).toEqual([wises]);
        }
        const world = worldOf({ ...name, suggestion: 'junk' });
        expect(blocksOf(withoutSuggestions(world, [inBlock(0, 'suggestion')]))).toEqual([name]);
    });

    it('leaves the world alone for other issues, and passes over blocks that are not there', () => {
        const world = worldOf(name);
        expect(withoutSuggestions(world, [inBlock(0, 'bind')])).toBe(world);
        const nowhere = [inBlock(9, 'suggestion', 'lists', 0), issue('steps', 7, 'blocks', 0, 'suggestion')];
        expect(withoutSuggestions(world, nowhere)).toEqual(world);
    });
});

describe('withoutBrokenSources', () => {
    it('drops only the missing sources of a block that keeps one, in order', () => {
        const world = worldOf(choice(['lists.gone', 'lists.folk', 'lists.lost', 'lists.lands']));
        const issues = crossRefIssues(world);
        expect(issues).toHaveLength(2);
        const before = structuredClone(world);
        const trimmed = withoutBrokenSources(world, issues);
        expect(blocksOf(trimmed.world)).toEqual([choice(['lists.folk', 'lists.lands'])]);
        expect(trimmed.rest).toEqual([]);
        expect(world).toEqual(before);
    });

    it('reports a block with no source left, unchanged, while trimming its neighbor', () => {
        const world = worldOf(
            choice(['lists.gone', 'lists.lost']),
            choice(['lists.folk', 'lists.gone'], { bind: 'second' })
        );
        const issues = crossRefIssues(world);
        const { world: trimmed, rest } = withoutBrokenSources(world, issues);
        expect(blocksOf(trimmed)).toEqual([blocksOf(world)[0], choice(['lists.folk'], { bind: 'second' })]);
        expect(rest).toEqual(issues.slice(0, 2));
    });

    it('reports a single source, a source that is no list, a missing block and every other issue', () => {
        const world = worldOf(choice('lists.gone'), choice({ junk: true }));
        const issues = [
            ...crossRefIssues(worldOf(choice('lists.gone'))),
            inBlock(1, 'source', 0),
            inBlock(9, 'source', 0),
            inBlock(0, 'source', 'x'),
            inBlock(0, 'bind'),
            issue()
        ];
        expect(issues).toHaveLength(6);
        const trimmed = withoutBrokenSources(world, issues);
        expect(trimmed.world).toBe(world);
        expect(trimmed.rest).toEqual(issues);
    });

    it('counts a source flagged twice once', () => {
        const world = worldOf(choice(['lists.gone', 'lists.folk']));
        const twice = [inBlock(0, 'source', 0), inBlock(0, 'source', 0)];
        const trimmed = withoutBrokenSources(world, twice);
        expect(blocksOf(trimmed.world)).toEqual([choice(['lists.folk'])]);
        expect(trimmed.rest).toEqual([]);
    });
});

describe('withoutPayloadTargets', () => {
    it('drops only the payload write of a block whose target is missing, and reports the rest', () => {
        const world = worldOf(choice(['lists.folk'], { payloadTarget: 'nowhere' }), name);
        const issues = crossRefIssues(world);
        expect(issues.map(({ path }) => path.at(-1))).toEqual(['payloadTarget']);
        const other = inBlock(1, 'bind');
        const before = structuredClone(world);
        const trimmed = withoutPayloadTargets(world, [other, ...issues]);
        expect(blocksOf(trimmed.world)).toEqual([choice(['lists.folk']), name]);
        expect(trimmed.rest).toEqual([other]);
        expect(world).toEqual(before);
    });

    it('drops a target its payloads do not fit, however many of them are wrong', () => {
        const world = worldOf(choice('lists.kits', { payloadTarget: 'wises' }), wises);
        world.lists = {
            kits: {
                items: [
                    { id: 'a', name: 'A', payload: 1 },
                    { id: 'b', name: 'B', payload: 'no' }
                ]
            }
        } as unknown as World['lists'];
        const issues = crossRefIssues(world);
        expect(issues).toHaveLength(2);
        const trimmed = withoutPayloadTargets(world, issues);
        expect(blocksOf(trimmed.world)).toEqual([choice('lists.kits'), wises]);
        expect(trimmed.rest).toEqual([]);
    });

    it('gives back the same world for other issues, and passes over blocks that are not there', () => {
        const world = worldOf(name);
        const other = [inBlock(0, 'bind')];
        expect(withoutPayloadTargets(world, other).world).toBe(world);
        expect(withoutPayloadTargets(world, other).rest).toEqual(other);
        expect(withoutPayloadTargets(world, [inBlock(9, 'payloadTarget')])).toEqual({ world, rest: [] });
    });
});
