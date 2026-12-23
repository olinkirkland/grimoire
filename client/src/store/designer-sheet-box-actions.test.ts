import { sheetBoxSchema } from '@/schema/sheet';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';

const box = (title: string, extra: Record<string, unknown> = {}) => ({
    x: 0.1,
    y: 0.1,
    w: 0.5,
    h: 0.25,
    style: 'outlined',
    title,
    content: { kind: 'write-in' },
    ...extra
});
const WORLD = {
    ...testWorld,
    id: 'mine',
    name: 'Mine',
    sheet: { pages: [{ orientation: 'portrait', boxes: [box('a'), box('b'), 'oops', box('c')] }] }
};
const BARE = {
    ...WORLD,
    steps: [{ ...testWorld.steps[0], blocks: [] }],
    talents: [],
    sheet: { pages: [{ orientation: 'portrait', boxes: [] }] }
};

function open(world: unknown = WORLD) {
    testStorage.setItem(WORLDS_KEY, JSON.stringify([world]));
    const store = useDesignerStore();
    store.open('mine');
    store.setPanel('sheet');
    store.selectSheetPage(0);
    return store;
}
const boxes = (store: ReturnType<typeof useDesignerStore>) =>
    (store.draft as unknown as { sheet: { pages: { boxes: Record<string, unknown>[] }[] } }).sheet.pages[0].boxes;
const titles = (store: ReturnType<typeof useDesignerStore>) => boxes(store).map((item) => item.title);

describe('designer sheet box actions', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    it('adds a box of every kind that is valid at once and selects it', () => {
        const store = open();
        for (const kind of ['text', 'answer', 'write-in', 'choices', 'stats', 'marks', 'talents', 'image'] as const) {
            const index = store.addSheetBox(kind);
            expect(store.selection).toEqual({ kind: 'box', page: 0, box: index });
            expect(sheetBoxSchema.safeParse(boxes(store)[index]).success).toBe(true);
        }
        expect(boxes(store)).toHaveLength(12);
    });

    it('adds one box per undo step, and undo drops a selection that is gone', () => {
        const store = open();
        const index = store.addSheetBox('text');
        store.undo();
        expect(boxes(store)).toHaveLength(4);
        expect(store.selection).toBeNull();
        store.redo();
        expect(boxes(store)).toHaveLength(5);
        expect(index).toBe(4);
    });

    it('adds nothing for a kind the system lacks a question for, or in Test mode', () => {
        const store = open(BARE);
        expect(store.addSheetBox('stats')).toBe(-1);
        expect(boxes(store)).toHaveLength(0);
        expect(store.addSheetBox('text')).toBe(0);
        store.setMode('test');
        expect(store.addSheetBox('text')).toBe(-1);
    });

    it('replaces a box whole, keeps it selected, and groups typing into one undo step', () => {
        const store = open();
        store.selectBox(0, 1);
        store.beginGroup();
        store.replaceSheetBox(0, 1, box('b1'));
        store.replaceSheetBox(0, 1, box('b12'));
        store.replaceSheetBox(0, 1, box('b123'));
        store.endGroup();
        expect(titles(store)).toEqual(['a', 'b123', undefined, 'c']);
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 1 });
        store.undo();
        expect(titles(store)[1]).toBe('b');
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 1 });
    });

    it('sets position and size in cells, held on the page', () => {
        const store = open();
        store.setSheetBoxRect(0, 0, { x: 190, y: 3, w: 40, h: 20 });
        expect(boxes(store)[0]).toMatchObject({ x: 0.8, y: 0.015, w: 0.2, h: 0.1 });
        store.setSheetBoxRect(0, 9, { x: 0, y: 0, w: 1, h: 1 });
        expect(boxes(store)).toHaveLength(4);
    });

    it('duplicates onto the end, selects the copy, and ignores a box that is not an object', () => {
        const store = open();
        store.duplicateSheetBox(0, 0);
        expect(titles(store)).toEqual(['a', 'b', undefined, 'c', 'a']);
        expect(boxes(store)[4]).toMatchObject({ x: 0.125, y: 0.125 });
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 4 });
        store.duplicateSheetBox(0, 2);
        expect(boxes(store)).toHaveLength(5);
    });

    it('removes a box, selecting nothing, and undo brings it back', () => {
        const store = open();
        store.selectBox(0, 1);
        store.removeSheetBox(0, 1);
        expect(titles(store)).toEqual(['a', undefined, 'c']);
        expect(store.selection).toBeNull();
        store.undo();
        expect(titles(store)).toEqual(['a', 'b', undefined, 'c']);
        expect(store.selection).toBeNull();
    });

    it('moves a box one place in drawing order and keeps it selected, with no move past an end', () => {
        const store = open();
        store.selectBox(0, 0);
        store.moveSheetBox(0, 0, 1);
        expect(titles(store)).toEqual(['b', 'a', undefined, 'c']);
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 1 });
        store.moveSheetBox(0, 1, -1);
        store.moveSheetBox(0, 0, -1);
        expect(titles(store)).toEqual(['a', 'b', undefined, 'c']);
        store.moveSheetBox(0, 3, 1);
        expect(titles(store)).toEqual(['a', 'b', undefined, 'c']);
        store.undo();
        expect(titles(store)).toEqual(['b', 'a', undefined, 'c']);
    });
});
