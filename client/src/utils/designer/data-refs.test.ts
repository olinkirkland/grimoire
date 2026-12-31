import { parseWorld } from '@/schema';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { countListReferences, dataIds, renameDataId } from './data-refs';
import type { WorldDocument } from '@/utils/world/world-library';

/** A deep copy of the test world, so a rename can be checked against the original. */
const world = (): WorldDocument => JSON.parse(JSON.stringify(testWorld)) as WorldDocument;
const text = (document: WorldDocument) => JSON.stringify(document);
const talentIndex = (id: string) => testWorld.talents.findIndex((talent) => talent.id === id);
const pathIndex = (id: string) => testWorld.paths.findIndex((path) => path.id === id);

describe('countListReferences', () => {
    it('counts option sources and suggestions naming a list', () => {
        expect(countListReferences(world(), 'weapon.styles')).toBe(1);
        // One source and one suggestion.
        expect(countListReferences(world(), 'magic.schools')).toBe(2);
        expect(countListReferences(world(), 'heritage.folk')).toBe(1);
        expect(countListReferences(world(), 'nope')).toBe(0);
    });

    it('counts each source of a several-source block, and per-entry suggestions', () => {
        const document = {
            steps: [
                {
                    blocks: [
                        { type: 'choice', source: ['lists.a', 'lists.b', 'lists.a'] },
                        {
                            type: 'frame',
                            blocks: [
                                {
                                    type: 'text-list',
                                    suggestion: { lists: ['a'], entries: [{ lists: ['a'] }, { lists: ['b'] }] }
                                }
                            ]
                        }
                    ]
                }
            ]
        } as unknown as WorldDocument;
        expect(countListReferences(document, 'a')).toBe(4);
        expect(countListReferences(document, 'b')).toBe(2);
    });
});

describe('renameDataId', () => {
    it('renames a list everywhere and keeps the world valid', () => {
        const before = world();
        const after = renameDataId(before, 'list', 'heritage.folk', 'heritage.kin');
        expect(parseWorld(after).ok).toBe(true);
        expect(text(after)).not.toContain('heritage.folk');
        expect(Object.keys(after.lists as object)).toContain('heritage.kin');
        // The list keeps its place among the lists.
        expect(Object.keys(after.lists as object).indexOf('heritage.kin')).toBe(0);
        expect(text(after)).toContain('{heritage.kin} of the {heritage.mood} {heritage.land}');
        expect(text(before)).toEqual(text(world()));
    });

    it("renames a talent in the sheet's titles, texts and binds", () => {
        const box = { x: 0, y: 0, w: 0.5, h: 0.5, style: 'plain' };
        const document = {
            ...world(),
            sheet: {
                pages: [
                    {
                        orientation: 'portrait',
                        boxes: [
                            { ...box, title: '{{talents.a.x}}', content: { kind: 'answer', bind: 'talents.a.x' } },
                            { ...box, content: { kind: 'text', body: 'Of {{ talents.a.x }}, {{talents.ab.x}}' } }
                        ]
                    }
                ]
            },
            talents: [{ id: 'a' }, { id: 'ab' }]
        } as WorldDocument;
        const sheet = JSON.stringify(renameDataId(document, 'talent', 0, 'b').sheet);
        expect(sheet).toContain('"title":"{{talents.b.x}}"');
        expect(sheet).toContain('"bind":"talents.b.x"');
        expect(sheet).toContain('Of {{ talents.b.x }}, {{talents.ab.x}}');
    });

    it('renames a list used as an option source', () => {
        const after = renameDataId(world(), 'list', 'magic.schools', 'magic.colleges');
        expect(parseWorld(after).ok).toBe(true);
        expect(text(after)).toContain('"lists.magic.colleges"');
        expect(text(after)).not.toContain('magic.schools');
        expect(countListReferences(after, 'magic.colleges')).toBe(2);
    });

    it("renames a list in a Markov Suggestion's lists and ticked lists", () => {
        const after = renameDataId(world(), 'list', 'names.fae', 'names.faerie');
        expect(parseWorld(after).ok).toBe(true);
        expect(text(after)).not.toContain('"names.fae"');
        expect(countListReferences(after, 'names.faerie')).toBe(1);
        expect(text(after)).toMatch(/"ticked":\[[^\]]*"names\.faerie"/);
    });

    it('renames a talent in paths, binds and bind sources', () => {
        const after = renameDataId(world(), 'talent', talentIndex('spellcraft'), 'magic.spellcraft');
        const result = parseWorld(after);
        expect(result.ok).toBe(true);
        expect(text(after)).not.toContain('"spellcraft"');
        expect(text(after)).not.toContain('talents.spellcraft.');
        expect(text(after)).toContain('"talents.magic.spellcraft.theorems"');
        const paths = after.paths as { id: string; coreTalent: string }[];
        expect(paths[pathIndex('wizard')].coreTalent).toBe('magic.spellcraft');
    });

    it('renames every talent of the test world and keeps it valid', () => {
        let document = world();
        testWorld.talents.forEach((talent, index) => {
            document = renameDataId(document, 'talent', index, `t.${talent.id}`);
        });
        expect(parseWorld(document).ok).toBe(true);
        const paths = document.paths as { talents: string[] }[];
        expect(paths[pathIndex('fighter')].talents.every((id) => id.startsWith('t.'))).toBe(true);
    });

    it('renames a path in prerequisites', () => {
        const before = world();
        (before.talents as Record<string, unknown>[])[talentIndex('bulwark')].prerequisites = [
            { kind: 'path', path: 'fighter' }
        ];
        const after = renameDataId(before, 'path', pathIndex('fighter'), 'martial.fighter');
        expect(parseWorld(after).ok).toBe(true);
        const bulwark = (after.talents as Record<string, unknown>[])[talentIndex('bulwark')];
        expect(bulwark.prerequisites).toEqual([{ kind: 'path', path: 'martial.fighter' }]);
    });

    it('renames talent prerequisites, text variables and payload targets, leaving payloads alone', () => {
        const document = {
            lists: { l: { items: [{ id: 'x', label: 'X', payload: { 'talents.a.pick': 'y' } }] } },
            talents: [
                { id: 'a', blocks: [{ type: 'text', body: 'You picked {{ talents.a.pick }} and {{talents.ab.x}}' }] },
                {
                    id: 'b',
                    prerequisites: [
                        { kind: 'talent', talent: 'a' },
                        { kind: 'tag', tag: 'a' }
                    ]
                }
            ],
            steps: [
                {
                    blocks: [
                        { type: 'talent-picker', pathFrom: 'talents.a', bind: 'talents.a.pick' },
                        { type: 'choice', source: 'lists.l', bind: 'c', payloadTarget: 'talents.a.pick' }
                    ]
                }
            ]
        } as unknown as WorldDocument;
        const after = renameDataId(document, 'talent', 0, 'z');
        expect(after).toEqual({
            lists: { l: { items: [{ id: 'x', label: 'X', payload: { 'talents.a.pick': 'y' } }] } },
            talents: [
                { id: 'z', blocks: [{ type: 'text', body: 'You picked {{ talents.z.pick }} and {{talents.ab.x}}' }] },
                {
                    id: 'b',
                    prerequisites: [
                        { kind: 'talent', talent: 'z' },
                        { kind: 'tag', tag: 'a' }
                    ]
                }
            ],
            steps: [
                {
                    blocks: [
                        { type: 'talent-picker', pathFrom: 'talents.z', bind: 'talents.z.pick' },
                        { type: 'choice', source: 'lists.l', bind: 'c', payloadTarget: 'talents.z.pick' }
                    ]
                }
            ]
        });
    });

    it('leaves binds of a longer talent id alone', () => {
        const document = {
            talents: [{ id: 'a' }, { id: 'a.b' }],
            steps: [
                {
                    blocks: [
                        { type: 'text-field', bind: 'talents.a.b.name' },
                        { type: 'text-field', bind: 'talents.a.name' }
                    ]
                }
            ]
        } as unknown as WorldDocument;
        const after = renameDataId(document, 'talent', 0, 'c') as unknown as {
            steps: { blocks: { bind: string }[] }[];
        };
        expect(after.steps[0].blocks.map((block) => block.bind)).toEqual(['talents.a.b.name', 'talents.c.name']);
    });

    it('gives back the same document when nothing changes', () => {
        const document = world();
        expect(renameDataId(document, 'list', 'heritage.folk', 'heritage.folk')).toBe(document);
        expect(renameDataId(document, 'list', 'missing', 'x')).toBe(document);
        expect(renameDataId(document, 'talent', 999, 'x')).toBe(document);
        expect(renameDataId(document, 'path', 0, testWorld.paths[0].id)).toBe(document);
    });

    it('gives an item without an id one', () => {
        const document = { paths: [{ name: 'Rogue' }] } as unknown as WorldDocument;
        expect(renameDataId(document, 'path', 0, 'rogue')).toEqual({ paths: [{ name: 'Rogue', id: 'rogue' }] });
    });
});

describe('dataIds', () => {
    it('lists the ids of one kind, leaving one item out', () => {
        expect(dataIds(world(), 'path')).toEqual(['fighter', 'wizard']);
        expect(dataIds(world(), 'path', 0)).toEqual(['wizard']);
        expect(dataIds(world(), 'list', 'story.traits')).not.toContain('story.traits');
        expect(dataIds({ talents: ['broken', { id: 'a' }] } as unknown as WorldDocument, 'talent', 0)).toEqual(['a']);
    });

    it('renames a talent in the variables of every text that shows markup', () => {
        const text = 'Of {{talents.a.x}}';
        const document = {
            description: text,
            lists: { l: { items: ['plain', { id: 'x', label: 'X', description: text }] } },
            paths: [{ id: 'p', description: text }],
            talents: [{ id: 'a', text, growth: text }],
            steps: [
                {
                    blocks: [
                        { type: 'frame', blocks: [{ type: 'plus-minus', prompt: text, example: text }] },
                        { type: 'stats', stats: [{ id: 's', description: text }] },
                        { type: 'text-field', suggestion: { type: 'markov', text } }
                    ]
                }
            ]
        } as unknown as WorldDocument;
        const after = JSON.stringify(renameDataId(document, 'talent', 0, 'z'));
        expect(after).not.toContain('{{talents.a.x}}');
        expect(after.split('{{talents.z.x}}')).toHaveLength(10);
    });
});
