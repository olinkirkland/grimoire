import { loadWorldLeniently, type World } from '@/schema';
import { checkCrossRefs } from '@/schema/cross-refs';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { markupVariables, parseMarkup } from '@/utils/markup';
import { variableProblem, variableText } from './text-variables';

function world(): World {
    return structuredClone(testWorld) as World;
}

const backgrounds = world().lists['story.backgrounds'].items.filter((entry) => typeof entry !== 'string');
const path = world().paths[0];
const traits = world().lists['story.traits'].items.map((entry) => (typeof entry === 'string' ? entry : entry.id));

describe('parseMarkup variables', () => {
    it('reads {{bind.path}} as a variable, with spaces inside the braces, next to bold and italic', () => {
        expect(parseMarkup('**You are {{ heritage.name }}**, _from {{path}}_.')).toEqual([
            {
                type: 'strong',
                children: [
                    { type: 'text', text: 'You are ' },
                    { type: 'variable', path: 'heritage.name' }
                ]
            },
            { type: 'text', text: ', ' },
            {
                type: 'em',
                children: [
                    { type: 'text', text: 'from ' },
                    { type: 'variable', path: 'path' }
                ]
            },
            { type: 'text', text: '.' }
        ]);
    });

    it('leaves brace text that is not a bind path as written', () => {
        expect(parseMarkup('{{two words}} {{}} {{Upper}} {single}')).toEqual([
            { type: 'text', text: '{{two words}} {{}} {{Upper}} {single}' }
        ]);
        expect(markupVariables('A {{heritage.name}} and {{stats.brawn}}, not {{x y}}')).toEqual([
            'heritage.name',
            'stats.brawn'
        ]);
    });
});

describe('variableText', () => {
    const w = world();

    it('shows text as typed and a list comma-separated', () => {
        expect(variableText(w, { 'identity.name': 'Tamsin' }, 'identity.name')).toBe('Tamsin');
        expect(variableText(w, { 'heritage.wises': ['Rivers', 'Salt'] }, 'heritage.wises')).toBe('Rivers, Salt');
    });

    it('shows a picked option by its name, and an id that is no option as stored', () => {
        expect(variableText(w, { background: backgrounds[0].id }, 'background')).toBe(backgrounds[0].label);
        expect(variableText(w, { background: 'Lamplighter' }, 'background')).toBe('Lamplighter');
        expect(variableText(w, { path: path.id }, 'path')).toBe(path.name);
    });

    it('shows stats and plus-minus answers, whole or by part', () => {
        const fields = {
            stats: { brawn: 2, agility: 1 },
            'personality.traits': { plus: [traits[0]], minus: [traits[1]] }
        };
        expect(variableText(w, fields, 'stats.brawn')).toBe('2');
        expect(variableText(w, fields, 'stats')).toBe('Brawn 2, Agility 1');
        expect(variableText(w, fields, 'personality.traits.minus')).not.toBe('');
        expect(variableText(w, fields, 'personality.traits')).toMatch(/^\+.+, −.+$/);
    });

    it('is empty for a missing or empty answer and an unknown path', () => {
        expect(variableText(w, {}, 'identity.name')).toBe('');
        expect(variableText(w, { 'identity.name': '  ' }, 'identity.name')).toBe('');
        expect(variableText(w, { 'heritage.wises': [] }, 'heritage.wises')).toBe('');
        expect(variableText(w, { nowhere: 'x' }, 'nowhere')).toBe('');
    });
});

describe('text variable cross-refs', () => {
    function withBody(body: string): World {
        const draft = world();
        draft.steps[0].blocks.push({ type: 'text', body });
        return draft;
    }

    it('accepts binds and parts of binds', () => {
        const w = world();
        expect(variableProblem(w, 'heritage.name')).toBeNull();
        expect(variableProblem(w, 'stats.brawn')).toBeNull();
        expect(variableProblem(w, 'personality.traits.plus')).toBeNull();
        expect(checkCrossRefs(withBody('{{heritage.name}} with {{ stats.brawn }} and {{not a var}}'))).toEqual([]);
    });

    it('reports a variable no block binds, on the text block body', () => {
        const draft = withBody('Hello {{heritage.nmae}}');
        const index = draft.steps[0].blocks.length - 1;
        expect(checkCrossRefs(draft)).toEqual([
            {
                path: `steps[0].blocks[${index}].body`,
                message: '"{{heritage.nmae}}" shows nothing: no block binds "heritage.nmae"'
            }
        ]);
    });

    it('reports a part a block does not have', () => {
        expect(variableProblem(world(), 'stats.luck')).toMatch(
            /stats block at "stats" has no part "luck"; use one of: brawn/
        );
        expect(variableProblem(world(), 'identity.name.first')).toMatch(/no block binds|has no part "first"$/);
    });

    it('reports a missing variable in every other text that shows markup, and costs a loaded world nothing', () => {
        const bad = 'A {{nope}}';
        const draft = world();
        draft.description = bad;
        draft.lists.odd = { items: [{ id: 'a', label: 'A', description: bad }] };
        draft.paths[0].description = bad;
        draft.talents[0].text = bad;
        draft.talents[0].growth = bad;
        draft.steps = [
            ...draft.steps,
            {
                id: 'extra',
                label: 'Extra',
                blocks: [
                    {
                        type: 'frame',
                        layout: 'vertical',
                        style: 'none',
                        blocks: [
                            {
                                type: 'plus-minus',
                                prompt: bad,
                                example: bad,
                                source: 'lists.odd',
                                plus: 1,
                                minus: 0,
                                bind: 'x.p'
                            }
                        ]
                    },
                    {
                        type: 'stats',
                        stats: [{ id: 'a', label: 'A', description: bad }],
                        base: 0,
                        points: 1,
                        max: 1,
                        bind: 'x.s'
                    },
                    {
                        type: 'text-field',
                        label: 'N',
                        bind: 'x.n',
                        suggestion: { type: 'markov', text: bad, lists: ['odd'] }
                    }
                ]
            }
        ];
        const at = `steps[${draft.steps.length - 1}].blocks`;
        expect(checkCrossRefs(draft).map((issue) => issue.path)).toEqual([
            'description',
            'lists.odd.items[0].description',
            'paths[0].description',
            'talents[0].text',
            'talents[0].growth',
            `${at}[0].blocks[0].prompt`,
            `${at}[0].blocks[0].example`,
            `${at}[1].stats[0].description`,
            `${at}[2].suggestion.text`
        ]);
        expect(loadWorldLeniently(draft, { id: 'f', name: 'F' })).toEqual(draft);
    });
});
