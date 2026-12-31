import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { parseWorld, type ParseResult, type World } from './index';

/** A fresh, mutable copy of the test world. */
function world(): World {
    return structuredClone(testWorld) as World;
}

function errorsOf(result: ParseResult<unknown>) {
    return result.ok ? [] : result.errors;
}

function expectError(input: unknown, path: string, message?: RegExp) {
    const errors = errorsOf(parseWorld(input));
    const hit = errors.find((error) => error.path === path);
    expect(hit, `expected an error at ${path}, got ${JSON.stringify(errors)}`).toBeDefined();
    if (message) expect(hit?.message).toMatch(message);
}

const stepIndex = (w: World, id: string) => w.steps.findIndex((step) => step.id === id);
const talentIndex = (w: World, id: string) => w.talents.findIndex((talent) => talent.id === id);

describe('parseWorld', () => {
    it('accepts the test world', () => {
        expect(errorsOf(parseWorld(testWorld))).toEqual([]);
    });

    it('uses every block type, several sources, talent prerequisites and growth boxes', () => {
        const json = JSON.stringify(testWorld);
        for (const type of [
            'text',
            'text-field',
            'text-list',
            'choice',
            'plus-minus',
            'stats',
            'path-picker',
            'talent-picker',
            'tracker'
        ])
            expect(json).toContain(`"type":"${type}"`);
        expect(json).toContain('"source":["talents.spellcraft.theorems","talents.arcane-training.theorems"]');
        for (const key of ['tags', 'prerequisites', 'mode']) expect(json).toContain(`"${key}":`);
        expect(json).toMatch(/"growth":\d/);
    });

    it('never throws on junk', () => {
        for (const junk of [null, 42, 'world', [], { steps: 'no' }]) expect(parseWorld(junk).ok).toBe(false);
    });

    it('rejects unknown block types with their path', () => {
        const w = world() as unknown as { steps: { blocks: unknown[] }[] };
        w.steps[1].blocks[1] = { type: 'dance-off', bind: 'x' };
        expectError(w, 'steps[1].blocks[1].type', /Unknown block type "dance-off"/);
    });

    it('rejects duplicate ids', () => {
        const w = world();
        w.steps[2].id = w.steps[0].id;
        expectError(w, 'steps[2].id', /Duplicate step id/);

        const t = world();
        t.talents[1].id = 'weapon-mastery';
        expectError(t, 'talents[1].id', /Duplicate talent id/);
    });

    it('rejects a bind used twice', () => {
        const w = world();
        const s = stepIndex(w, 'background');
        w.steps[s].blocks[3] = { type: 'text-list', count: 3, bind: 'heritage.wises' };
        expectError(w, `steps[${s}].blocks[3].bind`, /already binds "heritage.wises"/);
    });

    it('rejects suggestion lists missing from World Data', () => {
        const w = world();
        const s = stepIndex(w, 'heritage');
        const b = w.steps[s].blocks.findIndex((block) => block.type === 'text-field');
        const block = w.steps[s].blocks[b];
        if (block.type !== 'text-field') throw new Error('fixture changed');
        block.suggestion = { type: 'list', lists: ['heritage.folk', 'nope'] };
        expectError(w, `steps[${s}].blocks[${b}].suggestion.lists[1]`, /Suggestion list "nope" is not in World Data/);
    });

    it("rejects a Markov suggestion's list missing from World Data", () => {
        const w = world();
        const s = stepIndex(w, 'personality');
        const b = w.steps[s].blocks.findIndex((block) => 'bind' in block && block.bind === 'identity.name');
        const block = w.steps[s].blocks[b];
        if (block.type !== 'text-field' || block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        block.suggestion.lists = ['names.fae', 'names.nope'];
        block.suggestion.ticked = ['names.fae'];
        expectError(
            w,
            `steps[${s}].blocks[${b}].suggestion.lists[1]`,
            /Suggestion list "names.nope" is not in World Data/
        );
    });

    it("rejects a per-entry suggestion's list missing from World Data, at that entry", () => {
        const w = world();
        const s = stepIndex(w, 'personality');
        const b = w.steps[s].blocks.findIndex((block) => block.type === 'text-list');
        const block = w.steps[s].blocks[b];
        if (block.type !== 'text-list' || !block.suggestion?.entries) throw new Error('fixture changed');
        block.suggestion.entries[2].lists = ['look.voice', 'nope'];
        expectError(
            w,
            `steps[${s}].blocks[${b}].suggestion.entries[2].lists[1]`,
            /Suggestion list "nope" is not in World Data/
        );
    });

    it('rejects a source that is neither a list nor a bind', () => {
        const w = world();
        const t = talentIndex(w, 'mastered-theorem');
        const block = w.talents[t].blocks?.[0];
        if (block?.type !== 'choice') throw new Error('fixture changed');
        block.source = 'talents.spellcraft.spells';
        expectError(w, `talents[${t}].blocks[0].source`, /not an existing list or bind/);

        const missingList = world();
        const b = stepIndex(missingList, 'background');
        const choice = missingList.steps[b].blocks[1];
        if (choice.type !== 'choice') throw new Error('fixture changed');
        choice.source = 'lists.professions';
        expectError(missingList, `steps[${b}].blocks[1].source`);

        // A list named like a built-in object property is still missing.
        choice.source = 'lists.constructor';
        expectError(missingList, `steps[${b}].blocks[1].source`);
    });

    it('rejects a suggestion list named like a built-in object property', () => {
        const w = world();
        const s = stepIndex(w, 'heritage');
        const b = w.steps[s].blocks.findIndex((block) => block.type === 'text-field');
        const block = w.steps[s].blocks[b];
        if (block.type !== 'text-field') throw new Error('fixture changed');
        block.suggestion = { type: 'list', lists: ['constructor'] };
        expectError(
            w,
            `steps[${s}].blocks[${b}].suggestion.lists[0]`,
            /Suggestion list "constructor" is not in World Data/
        );
    });

    it('reads lists (not tables): items are words or objects, at least one, ids unique', () => {
        const { lists, ...rest } = world();
        expect(errorsOf(parseWorld({ ...rest, tables: lists })).length).toBeGreaterThan(0);

        const w = world();
        w.lists.extra = { label: 'Extra', items: ['Same', { id: 'same', label: 'Same' }] };
        expect(errorsOf(parseWorld(w))).toEqual([]);
        w.lists.extra.items.push('Same');
        expectError(w, 'lists.extra.items[2]', /Duplicate item id/);
        w.lists.extra = { items: [] };
        expectError(w, 'lists.extra.items');
    });

    it('rejects list tags (lists have none)', () => {
        const w = world();
        (w.lists['story.backgrounds'] as Record<string, unknown>).tags = ['names'];
        expectError(w, 'lists["story.backgrounds"]', /tags/);
    });

    it('rejects a choice filterBy and per-item tags (both removed)', () => {
        const w = world();
        const b = stepIndex(w, 'background');
        (w.steps[b].blocks[1] as Record<string, unknown>).filterBy = 'heritage.name';
        expectError(w, `steps[${b}].blocks[1]`, /filterBy/);

        const tagged = world();
        const item = tagged.lists['story.backgrounds'].items[0];
        if (typeof item === 'string') throw new Error('fixture changed');
        (item as Record<string, unknown>).tags = ['elves'];
        expectError(tagged, 'lists["story.backgrounds"].items[0]', /tags/);
    });

    it('rejects a talent that names a path: paths name their talents', () => {
        const w = structuredClone(testWorld) as unknown as { talents: Record<string, unknown>[] };
        w.talents[1].path = 'fighter';
        const result = parseWorld(w);
        expect(result.ok).toBe(false);
    });

    it("rejects a path's core talent that doesn't exist or isn't core", () => {
        const missing = world();
        missing.paths[0].coreTalent = 'ghost';
        expectError(missing, 'paths[0].coreTalent', /not an existing talent/);

        const notCore = world();
        notCore.paths[0].coreTalent = 'bulwark';
        expectError(notCore, 'paths[0].coreTalent', /not a core talent/);
    });

    it("rejects a path's talents that don't exist or are core", () => {
        const w = world();
        w.paths[0].talents = ['bulwark', 'ghost', 'spellcraft'];
        expectError(w, 'paths[0].talents[1]', /not an existing talent/);
        expectError(w, 'paths[0].talents[2]', /is a core talent/);
    });

    it('lets a path have no core talent, but not an empty one, and lets paths share one', () => {
        const w = structuredClone(testWorld) as unknown as { paths: Record<string, unknown>[] };
        delete w.paths[0].coreTalent;
        expect(parseWorld(w).ok).toBe(true);

        const empty = world();
        empty.paths[0].coreTalent = '';
        expect(parseWorld(empty).ok).toBe(false);

        const shared = world();
        shared.paths[1].coreTalent = 'weapon-mastery';
        expect(parseWorld(shared).ok).toBe(true);
    });

    it('takes any JSON value as a list item payload', () => {
        for (const payload of ['x', 3, true, null, ['a'], { a: [1, { b: 'c' }] }]) {
            const w = world();
            w.lists.extra = { items: [{ id: 'one', label: 'One', payload }] };
            expect(errorsOf(parseWorld(w))).toEqual([]);
        }
    });

    it("flags a payload target that isn't a bind, or the block's own bind", () => {
        const w = world() as unknown as { steps: { blocks: Record<string, unknown>[] }[] };
        w.steps[1].blocks[1].payloadTarget = 'background.knacks';
        expectError(w, 'steps[1].blocks[1].payloadTarget', /not an existing bind/);
        w.steps[1].blocks[1].payloadTarget = 'background';
        expectError(w, 'steps[1].blocks[1].payloadTarget', /own bind/);
    });

    it("flags a payload on the source list that the target block can't take", () => {
        const w = world();
        const entry = w.lists['story.backgrounds'].items[0];
        if (typeof entry === 'string') throw new Error('fixture changed');
        entry.payload = ['a', 'b', 'c', 'd'];
        expectError(w, 'steps[1].blocks[1].payloadTarget', /"charlatan" in list "story.backgrounds"/);
        entry.payload = { 'background.wises': ['a', 'b', 'c'] };
        expectError(w, 'steps[1].blocks[1].payloadTarget', /doesn't fit "background.wises"/);
    });

    it('ignores payloads when the block has no target', () => {
        const w = world() as unknown as { steps: { blocks: Record<string, unknown>[] }[]; lists: World['lists'] };
        delete w.steps[1].blocks[1].payloadTarget;
        const entry = w.lists['story.backgrounds'].items[0];
        if (typeof entry === 'string') throw new Error('fixture changed');
        entry.payload = 42;
        expect(errorsOf(parseWorld(w))).toEqual([]);
    });

    it('reports shape errors with JSON paths', () => {
        const w = world() as unknown as { steps: { blocks: Record<string, unknown>[] }[] };
        w.steps[2].blocks[0].bind = 'Identity Name';
        expectError(w, 'steps[2].blocks[0].bind', /dot-separated ids/);
    });
});

describe('text blocks', () => {
    const withText = (block: Record<string, unknown>) => {
        const w = structuredClone(testWorld) as unknown as { steps: { blocks: unknown[] }[] };
        w.steps[0].blocks[0] = { type: 'text', body: 'Hello', ...block };
        return w;
    };

    it('takes a free-text badge and a badge color, both optional', () => {
        expect(errorsOf(parseWorld(withText({})))).toEqual([]);
        expect(errorsOf(parseWorld(withText({ badge: 'Read me', badgeColor: 'secondary' })))).toEqual([]);
        expect(errorsOf(parseWorld(withText({ badge: '' })))).toEqual([]);
    });

    it('rejects a title, a variant and an unknown badge color', () => {
        expectError(withText({ title: 'Old' }), 'steps[0].blocks[0]');
        expectError(withText({ variant: 'advice' }), 'steps[0].blocks[0]');
        expectError(withText({ badgeColor: 'gold' }), 'steps[0].blocks[0].badgeColor');
    });

    it('lets one Text Input share the bind of a one-pick Choice block, in either order', () => {
        const choice = (pick: number) => ({ type: 'choice', source: 'lists.l', pick, bind: 'b' });
        const text = { type: 'text-field', label: 'T', bind: 'b' };
        const errors = (...blocks: unknown[]) => {
            const result = parseWorld({
                schemaVersion: 1,
                id: 'w',
                name: 'W',
                lists: { l: { items: ['A'] } },
                steps: [{ id: 's', label: 'S', blocks }],
                paths: [],
                talents: []
            });
            return result.ok ? [] : result.errors.map((error) => error.path);
        };
        expect(errors(choice(1), text)).toEqual([]);
        expect(errors(text, choice(1))).toEqual([]);
        expect(errors(choice(2), text)).toEqual(['steps[0].blocks[1].bind']);
        expect(errors(text, text)).toEqual(['steps[0].blocks[1].bind']);
        expect(errors(choice(1), choice(1))).toEqual(['steps[0].blocks[1].bind']);
        expect(errors(choice(1), text, text)).toEqual(['steps[0].blocks[2].bind']);
    });
});
