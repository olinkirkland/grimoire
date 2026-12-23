import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { mountComponent } from '@/test/mount-component-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const box = (title: string, extra: Record<string, unknown> = {}) => ({
    x: 0.1,
    y: 0.1,
    w: 0.5,
    h: 0.25,
    style: 'outlined',
    title,
    content: { kind: 'write-in', lines: 3 },
    ...extra
});
const page = (boxes: unknown[]) => ({ sheet: { pages: [{ orientation: 'portrait', boxes }] } });
const WITH = {
    ...testWorld,
    id: 'with',
    name: 'With',
    ...page([
        box('One', { mystery: 1 }),
        box('Two', { content: { kind: 'marks', rows: [{ label: 'Hits', count: 3, extra: true }] } }),
        { x: 'left', style: 'plain', content: { kind: 'choices' } },
        box('Pic', { content: { kind: 'image', bind: 'identity.portrait' } })
    ])
};
const BARE = {
    ...testWorld,
    id: 'bare',
    name: 'Bare',
    steps: [{ ...testWorld.steps[0], blocks: [] }],
    talents: [],
    ...page([])
};

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const findAll = (selector: string) => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
async function click(selector: string) {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
}
async function type(selector: string, value: string, event = 'input') {
    const input = find(selector) as HTMLInputElement | null;
    if (!input) throw new Error(`nothing matches ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event(event, { bubbles: true }));
    await nextTick();
}
async function open(id: string) {
    mountComponent(() => h(RouterView), { pinia: true, router });
    await router.push(`/designer/${id}`);
    await nextTick();
    await click('[data-panel="sheet"]');
}
const stored = () => {
    const designer = useDesignerStore();
    return (designer.draft as unknown as { sheet: { pages: { boxes: Record<string, any>[] }[] } }).sheet.pages[0].boxes;
};
const select = (index: number) => click(`[data-sheet-box-row="${index + 1}"] [data-action="select-box"]`);

describe('adding sheet boxes from the palette', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WITH, BARE]));
    });

    it('shows a tile for each kind under the page properties, and a click adds the box and opens its form', async () => {
        await open('bare');
        expect(findAll('[data-add-box]').map((tile) => tile.getAttribute('data-add-box'))).toEqual([
            'text',
            'answer',
            'write-in',
            'choices',
            'stats',
            'marks',
            'talents',
            'image'
        ]);
        expect(find('[data-sheet-page-title]')).not.toBeNull();
        await click('[data-add-box="marks"]');
        expect(stored()).toHaveLength(1);
        expect(stored()[0].content.kind).toBe('marks');
        expect(find('[data-designer-form="sheet-box"]')).not.toBeNull();
        expect(find('[data-sheet-palette]')).toBeNull();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 0 });
    });

    it('does not make the tiles draggable', async () => {
        await open('bare');
        for (const tile of findAll('[data-add-box]')) {
            expect(tile.getAttribute('draggable')).toBeNull();
            expect(tile.closest('[draggable="true"]')).toBeNull();
        }
    });

    it('disables the tiles that need a question the system lacks, focusable, with the reason, and adds nothing', async () => {
        await open('bare');
        for (const kind of ['answer', 'choices', 'stats']) {
            const tile = find(`[data-add-box="${kind}"]`);
            expect(tile?.getAttribute('aria-disabled')).toBe('true');
            expect((tile as HTMLButtonElement).disabled).toBe(false);
            expect(tile?.getAttribute('aria-label')).toMatch(/Add a .* question to a step first/);
            tile?.click();
            await nextTick();
        }
        expect(stored()).toHaveLength(0);
        expect(find('[data-add-box="text"]')?.getAttribute('aria-disabled')).toBeNull();
    });

    it('enables them when the system has the questions', async () => {
        await open('with');
        expect(findAll('[data-add-box][aria-disabled="true"]')).toHaveLength(0);
        await click('[data-add-box="stats"]');
        expect(stored()[4].content).toEqual({ kind: 'stats', bind: 'stats' });
    });

    it('is not offered in Test mode', async () => {
        await open('with');
        useDesignerStore().setMode('test');
        await nextTick();
        expect(find('[data-sheet-palette]')).toBeNull();
    });
});

describe('editing a sheet box', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WITH, BARE]));
    });

    it('edits the title with one undo step for the typing, and removes the key when emptied', async () => {
        await open('with');
        await select(0);
        const designer = useDesignerStore();
        designer.beginGroup();
        await type('[data-field="title"]', 'On');
        await type('[data-field="title"]', 'One!');
        designer.endGroup();
        expect(stored()[0]).toMatchObject({ title: 'One!', mystery: 1 });
        designer.undo();
        await nextTick();
        expect(stored()[0].title).toBe('One');
        expect(designer.selection).toEqual({ kind: 'box', page: 0, box: 0 });
        await type('[data-field="title"]', '');
        expect(stored()[0]).not.toHaveProperty('title');
    });

    it('holds position and size on the page only when the entry is finished', async () => {
        await open('with');
        await select(0);
        await type('[data-field="x"]', '950');
        expect(stored()[0].x).toBe(0.1);
        await type('[data-field="x"]', '950', 'change');
        expect(stored()[0].x).toBe(0.5);
        await type('[data-field="w"]', '37', 'change');
        expect(stored()[0].w).toBe(37 / 200);
        await type('[data-field="h"]', '0', 'change');
        expect(stored()[0].h).toBe(1 / 200);
        await type('[data-field="y"]', '', 'change');
        expect(stored()[0].y).toBe(0.1);
    });

    it('sets the frame style and the gray fill, and removes fill when unticked', async () => {
        await open('with');
        await select(0);
        await click('[data-field="style"]');
        await click('[data-option="bar"]');
        expect(stored()[0].style).toBe('bar');
        await click('[data-field="fill"]');
        expect(stored()[0].fill).toBe(true);
        await click('[data-field="fill"]');
        expect(stored()[0]).not.toHaveProperty('fill');
    });

    it('edits write-in lines, removing the key when cleared', async () => {
        await open('with');
        await select(0);
        await type('[data-field="lines"]', '9');
        expect(stored()[0].content).toEqual({ kind: 'write-in', lines: 9 });
        await type('[data-field="lines"]', '');
        expect(stored()[0].content).toEqual({ kind: 'write-in' });
    });

    it('edits marks rows: add, remove down to one, unknown keys kept', async () => {
        await open('with');
        await select(1);
        await type('[data-field="row-label"]', 'Wounds');
        expect(stored()[1].content.rows[0]).toEqual({ label: 'Wounds', count: 3, extra: true });
        await click('[data-action="list-add"]');
        expect(stored()[1].content.rows).toHaveLength(2);
        await click('[data-list-row] [data-action="list-remove"]');
        expect(stored()[1].content.rows).toHaveLength(1);
        const last = find('[data-list-row] [data-action="list-remove"]') as HTMLButtonElement;
        expect(last.disabled).toBe(true);
    });

    it('picks the answer from only the questions that fit, by readable name', async () => {
        await open('with');
        await click('[data-add-box="stats"]');
        await click('[data-field="bind"]');
        expect(findAll('[data-option]').map((option) => option.getAttribute('data-option'))).toEqual(['stats']);
    });

    it('opens a broken box without errors, shows its problems, and lets it be fixed', async () => {
        await open('with');
        await select(2);
        expect(find('[data-designer-form="sheet-box"]')).not.toBeNull();
        expect(find('[data-block-problems]')).not.toBeNull();
        await type('[data-field="x"]', '10', 'change');
        expect(stored()[2].x).toBe(0.05);
        // Its missing answer shows as none, and can be replaced.
        await click('[data-field="bind"]');
        await click('[data-option="background"]');
        expect(stored()[2].content).toEqual({ kind: 'choices', bind: 'background' });
    });

    it('shows a bind that no longer exists as missing', async () => {
        const gone = { ...WITH, id: 'gone', ...page([box('Gone', { content: { kind: 'stats', bind: 'nope' } })]) };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([gone]));
        await open('gone');
        await select(0);
        expect(find('[data-field="bind"]')?.textContent).toContain('nope');
        expect(find('[data-field="bind"]')?.textContent).toContain('not an option');
    });

    it('chooses between the character image and a fixed one', async () => {
        await open('with');
        await select(3);
        await click('[data-source="image"]');
        expect(stored()[3].content.bind).toBeUndefined();
        expect(typeof stored()[3].content.image).toBe('string');
        await type('[data-field="image"]', 'https://example.com/a.png');
        expect(stored()[3].content.image).toBe('https://example.com/a.png');
        await click('[data-source="bind"]');
        expect(stored()[3].content).toEqual({ kind: 'image', bind: 'identity.portrait' });
    });

    it('never writes one box into another when the selection changes', async () => {
        await open('with');
        await select(0);
        await type('[data-field="title"]', 'Edited');
        await select(3);
        expect((find('[data-field="title"]') as HTMLInputElement).value).toBe('Pic');
        await type('[data-field="title"]', 'Pic 2');
        expect(stored().map((item) => item.title)).toEqual(['Edited', 'Two', undefined, 'Pic 2']);
    });
});

describe('the actions of a sheet box', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WITH]));
    });

    it('names the order buttons in full for assistive tech, though their text is short', async () => {
        await open('with');
        await select(1);
        const forward = find('[data-action="box-forward"]');
        const back = find('[data-action="box-back"]');
        expect(forward?.getAttribute('aria-label')).toBe('Bring forward');
        expect(back?.getAttribute('aria-label')).toBe('Send back');
        expect(forward?.textContent?.trim()).toBe('Forward');
        expect(back?.textContent?.trim()).toBe('Back');
    });

    it('duplicates and selects the copy', async () => {
        await open('with');
        await select(0);
        await click('[data-action="duplicate-box"]');
        expect(stored()).toHaveLength(5);
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 4 });
        expect(stored()[4]).toMatchObject({ title: 'One', mystery: 1 });
    });

    it('removes without asking, selecting nothing; undo brings it back', async () => {
        await open('with');
        await select(1);
        await click('[data-action="remove-box"]');
        expect(stored()).toHaveLength(3);
        expect(useDesignerStore().selection).toBeNull();
        useDesignerStore().undo();
        await nextTick();
        expect(stored()).toHaveLength(4);
    });

    it('moves forward and back, disabled at either end, staying selected', async () => {
        await open('with');
        await select(0);
        expect((find('[data-action="box-back"]') as HTMLButtonElement).disabled).toBe(true);
        await click('[data-action="box-forward"]');
        expect(stored().map((item) => item.title)).toEqual(['Two', 'One', undefined, 'Pic']);
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 1 });
        await select(3);
        expect((find('[data-action="box-forward"]') as HTMLButtonElement).disabled).toBe(true);
    });
});
