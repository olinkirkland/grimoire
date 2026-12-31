import { parseWorld, type Character, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import type { SheetBox, SheetContent } from '@/schema/sheet';
import { mountComponent } from '@/test/mount-component-test-helper';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import CharacterSheet from './CharacterSheet.vue';

type Fields = Character['fields'];
const ilsa = sampleCharacter().fields;

/** The test world with these boxes on its one sheet page; it must be valid. */
function worldWith(...boxes: SheetBox[]): World {
    const parsed = parseWorld({ ...testWorld, sheet: { pages: [{ orientation: 'portrait', boxes }] } });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    return parsed.value;
}

const boxOf = (content: SheetContent, over: Partial<SheetBox> = {}): SheetBox => ({
    x: 0.07,
    y: 0.1,
    w: 0.5,
    h: 0.5,
    style: 'plain',
    content,
    ...over
});

function mount(world: World, fields?: Fields): HTMLElement {
    return mountComponent(() => h(CharacterSheet, { world, fields })).root;
}

/** The body of a box with this content, for a character (or none). */
function show(content: SheetContent, fields?: Fields): HTMLElement {
    const body = mount(worldWith(boxOf(content)), fields).querySelector<HTMLElement>('[data-sheet-body]');
    if (!body) throw new Error('no box');
    return body;
}

const count = (root: ParentNode, selector: string) => root.querySelectorAll(selector).length;

describe('CharacterSheet', () => {
    it('lays each page out at true size, its boxes in fractions of it', () => {
        const world = worldWith(boxOf({ kind: 'talents' }, { style: 'bar', fill: true, title: '{{path}} Talents' }));
        world.sheet?.pages.push({ orientation: 'landscape', boxes: [] });
        const root = mount(world, ilsa);
        const pages = [...root.querySelectorAll<HTMLElement>('[data-sheet-page]')];
        expect(pages.map((page) => [page.style.width, page.style.height])).toEqual([
            ['8.5in', '11in'],
            ['11in', '8.5in']
        ]);
        const box = root.querySelector<HTMLElement>('[data-sheet-box]');
        expect([box?.style.left, box?.style.top, box?.style.width]).toEqual(['7%', '10%', '50%']);
        expect(box?.classList).toContain('sheet-box--bar');
        expect(box?.classList).toContain('sheet-box--filled');
        expect(box?.querySelector('h2')?.textContent).toBe('Wizard Talents');
    });

    it('shows a blank sheet without a character, whatever is on it', () => {
        const parsed = parseWorld(testWorld);
        if (!parsed.ok) throw new Error('invalid test world');
        const root = mount(parsed.value);
        const kinds = new Set(
            [...root.querySelectorAll<HTMLElement>('[data-sheet-box]')].map((b) => b.dataset.sheetBox)
        );
        expect([...kinds].sort()).toEqual(
            ['answer', 'choices', 'image', 'marks', 'stats', 'talents', 'text', 'write-in'].sort()
        );
        expect(root.textContent).not.toContain('…');
        expect(count(root, '[data-choice="picked"], [data-choice="rejected"]')).toBe(0);
    });

    it('text: puts answers in it, or blanks', () => {
        const content: SheetContent = { kind: 'text', body: '**I am** {{identity.name}}.' };
        expect(show(content, ilsa).textContent).toBe('I am Ilsa.');
        const blank = show(content);
        expect(blank.textContent).toBe('I am .');
        expect(blank.querySelector('strong')?.textContent).toBe('I am');
        expect(count(blank, '.rich-text__variable--empty')).toBe(1);
    });

    it('answer: the name of the option, or a blank line', () => {
        const filled = show({ kind: 'answer', bind: 'path' }, ilsa);
        expect(filled.querySelector('[data-answer]')?.textContent).toBe('Wizard');
        expect(show({ kind: 'answer', bind: 'stats.wits' }, ilsa).textContent).toContain('3');
        const blank = show({ kind: 'answer', bind: 'path' });
        expect(blank.querySelector('[data-blank]')).not.toBeNull();
        expect(blank.textContent).toBe('');
    });

    it('write-in: ruled lines, or an empty area', () => {
        expect(count(show({ kind: 'write-in', lines: 4 }), '[data-line]')).toBe(4);
        const area = show({ kind: 'write-in' }, ilsa);
        expect(count(area, '[data-write-in]')).toBe(1);
        expect(count(area, '[data-line]')).toBe(0);
    });

    it('choices: every option, with those picked filled and those rejected crossed', () => {
        const content: SheetContent = { kind: 'choices', bind: 'personality.traits', columns: 2 };
        const filled = show(content, ilsa);
        const of = (state: string) =>
            [...filled.querySelectorAll(`[data-choice="${state}"]`)].map(
                (item) => item.querySelector('span:not(.bubble):not(.bubble *)')?.textContent
            );
        expect(of('picked')).toEqual(['Curious', 'Stubborn']);
        expect(of('rejected')).toEqual(['Quiet']);
        expect(count(filled, '.bubble--filled')).toBe(2);
        expect(count(filled, '.bubble--marked')).toBe(1);
        expect(filled.textContent).toContain('(rejected)');

        const blank = show(content);
        expect(count(blank, '[data-choice]')).toBe(count(filled, '[data-choice]'));
        expect(count(blank, '.bubble--empty')).toBe(count(blank, '[data-choice]'));
    });

    it('choices: one pick of a Choice block', () => {
        const content: SheetContent = { kind: 'choices', bind: 'background' };
        const filled = show(content, ilsa);
        expect(count(filled, '[data-choice="picked"]')).toBe(1);
        expect(count(filled, '[data-choice]')).toBe(count(show(content), '[data-choice]'));
        // An answer of the player's own comes last, picked.
        const own = show(content, { ...ilsa, background: 'Lamplighter' });
        expect(count(own, '[data-choice]')).toBe(count(filled, '[data-choice]') + 1);
        expect(own.querySelector('[data-choice="picked"]')?.textContent).toContain('Lamplighter');
    });

    it('choices: every path of a Path Picker, with the picked one filled', () => {
        const filled = show({ kind: 'choices', bind: 'path' }, ilsa);
        expect(count(filled, '[data-choice]')).toBe(testWorld.paths.length);
        expect(filled.querySelector('[data-choice="picked"]')?.textContent).toContain('Wizard');
    });

    it('stats: a box per stat with its value; the base for one left alone', () => {
        const values = (fields?: Fields) =>
            [...show({ kind: 'stats', bind: 'stats' }, fields).querySelectorAll('[data-value]')].map(
                (value) => value.textContent
            );
        expect(values(ilsa)).toEqual(['1', '2', '3', '2']);
        const base = JSON.stringify(testWorld).match(/"base":(\d+)/)?.[1];
        expect(values({ stats: { brawn: 3 } })).toEqual(['3', base, base, base]);
        expect(values()).toEqual(['', '', '', '']);
    });

    it('marks: labeled rows of empty boxes and circles', () => {
        const body = show(
            {
                kind: 'marks',
                rows: [
                    { label: 'XP', count: 3 },
                    { shape: 'circle', count: 2 }
                ]
            },
            ilsa
        );
        expect(count(body, '[data-mark-row]')).toBe(2);
        expect(count(body, '.bubble--square.bubble--empty')).toBe(3);
        expect(count(body, '.bubble--round.bubble--empty')).toBe(2);
        expect(body.textContent).toBe('XP');
    });

    it("talents: only the character's own, with their text and empty trackers", () => {
        const body = show({ kind: 'talents' }, ilsa);
        const ids = [...body.querySelectorAll<HTMLElement>('[data-talent]')].map((item) => item.dataset.talent);
        expect(ids).toEqual(['spellcraft', 'mastered-theorem']);
        const spells = body.querySelector('[data-tracker="boxes"]');
        expect(spells?.textContent).toContain('Spells');
        expect(count(spells ?? body, '[data-boxes] .bubble--empty')).toBe(4);
        expect(count(spells ?? body, '[data-growth] .bubble--empty')).toBe(3);
        expect(count(show({ kind: 'talents' }), '[data-talent]')).toBe(0);
    });

    it('talents: a space follows the name and surrounds the growth label', () => {
        const text = show({ kind: 'talents' }, ilsa).querySelector('[data-talent="spellcraft"] p')?.textContent ?? '';
        expect(text).toMatch(/^[^:]+: \S/);
        expect(text).toMatch(/\S Growth: \S/);
        expect(text).not.toMatch(/:\S/);
    });

    it('puts fixed-size content straight in the box body, so it can fill it', () => {
        for (const content of [
            { kind: 'write-in', lines: 3 },
            { kind: 'marks', rows: [{ count: 2 }] }
        ] satisfies SheetContent[]) {
            const body = show(content);
            expect(body.querySelector('[data-sheet-fit]')).toBeNull();
            expect(body.parentElement?.querySelector(':scope > [data-sheet-body] > *')).not.toBeNull();
        }
        expect(show({ kind: 'talents' }, ilsa).querySelector('[data-sheet-fit]')).not.toBeNull();
    });

    it('talents: a pool and a counter are spaces to write in, with their start below', () => {
        const world = worldWith(boxOf({ kind: 'talents' }));
        const talent = world.talents.find(({ id }) => id === 'spellcraft');
        if (!talent) throw new Error('no talent');
        talent.trackers = [
            { type: 'tracker', label: 'Potions', kind: 'pool', count: 4 },
            { type: 'tracker', label: 'Gold', kind: 'counter', count: 7 }
        ];
        const root = mount(world, ilsa);
        const pool = root.querySelector('[data-tracker="pool"]');
        expect(pool?.querySelector('[data-write]')?.textContent).toBe('');
        expect(pool?.textContent).toContain('starts at 4d');
        expect(root.querySelector('[data-tracker="counter"]')?.textContent).toContain('starts at 7');
    });

    it("image: the character's or a fixed one, or an empty area", async () => {
        const portrait: SheetContent = { kind: 'image', bind: 'identity.portrait' };
        const src = 'https://example.com/ilsa.png';
        const filled = show(portrait, { ...ilsa, 'identity.portrait': src });
        expect(filled.querySelector('img')?.getAttribute('src')).toBe(src);
        filled.querySelector('img')?.dispatchEvent(new Event('error'));
        await Promise.resolve();
        expect(filled.querySelector('img')).toBeNull();

        const blank = show(portrait);
        expect(blank.querySelector('img')).toBeNull();
        expect(blank.querySelector('[data-image]')).not.toBeNull();
        expect(show({ kind: 'image', image: 'high-fantasy.genasi-sorcerer' }).querySelector('img')).not.toBeNull();
    });

    it('fills in the variables of talent texts, with nothing for an empty answer', () => {
        const world = worldWith(boxOf({ kind: 'talents' }));
        for (const talent of world.talents) talent.text = 'By {{identity.name}}{{heritage.name}}.';
        const fields = { ...ilsa, 'identity.name': 'Ilsa' };
        delete (fields as Record<string, unknown>)['heritage.name'];
        expect(mount(world, fields).querySelector('[data-talent] .rich-text')?.textContent).toBe('By Ilsa.');
    });
});
