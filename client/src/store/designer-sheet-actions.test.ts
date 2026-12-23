import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import type { WorldDocument } from '@/utils/world/world-library';
import { ref, shallowRef } from 'vue';
import { useDesignerStore } from './designer-store';
import { repairPlace } from './designer-sync';
import type { DesignerPanel, DesignerSelection, DesignerView } from './designer-types';

const BOX = { x: 0, y: 0, w: 0.5, h: 0.5, style: 'plain', title: 'Good **one**', content: { kind: 'write-in' } };
const BROKEN = { x: 5, y: 0, w: 0.5, h: 0.5, style: 'plain', content: { kind: 'write-in' } };
const BASE = { schemaVersion: 1, id: 'mine', name: 'Mine', paths: [], talents: [], steps: [] };
const WITH_SHEET = {
    ...BASE,
    sheet: {
        pages: [
            { orientation: 'portrait', boxes: [BROKEN, BOX] },
            { orientation: 'landscape', boxes: [] }
        ]
    }
};

function open(world: Record<string, unknown>) {
    testStorage.setItem(WORLDS_KEY, JSON.stringify([world]));
    const store = useDesignerStore();
    store.open('mine');
    return store;
}
const sheetOf = (store: ReturnType<typeof useDesignerStore>) => (store.draft as { sheet?: unknown }).sheet;
const orientations = (store: ReturnType<typeof useDesignerStore>) =>
    (sheetOf(store) as { pages: { orientation: string }[] }).pages.map((page) => page.orientation);

describe('designer sheet actions', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    it('adds the first page, making the sheet, and undoes it', () => {
        const store = open(BASE);
        store.setPanel('sheet');
        expect(store.pageIndex).toBe(-1);
        store.addSheetPage();
        expect(sheetOf(store)).toEqual({ pages: [{ orientation: 'portrait', boxes: [] }] });
        expect([store.panel, store.view, store.pageIndex]).toEqual(['sheet', 'sheet', 0]);
        store.undo();
        expect('sheet' in (store.draft ?? {})).toBe(false);
        expect(store.pageIndex).toBe(-1);
        store.redo();
        expect(store.pageIndex).toBe(0);
    });

    it('adds a portrait page after the last one and shows it; one undo step', () => {
        const store = open(WITH_SHEET);
        store.setPanel('sheet');
        store.addSheetPage();
        expect(orientations(store)).toEqual(['portrait', 'landscape', 'portrait']);
        expect(store.pageIndex).toBe(2);
        store.undo();
        expect(orientations(store)).toEqual(['portrait', 'landscape']);
        expect(store.pageIndex).toBe(1);
    });

    it('removes a page, the page shown moving back, and undoes it', () => {
        const store = open(WITH_SHEET);
        store.selectSheetPage(1);
        store.removeSheetPage(1);
        expect(orientations(store)).toEqual(['portrait']);
        expect(store.pageIndex).toBe(0);
        store.undo();
        expect(orientations(store)).toEqual(['portrait', 'landscape']);
    });

    it('removes the sheet with its last page, and undo brings it back', () => {
        const store = open({ ...BASE, sheet: { pages: [{ orientation: 'portrait', boxes: [BOX] }] } });
        store.setPanel('sheet');
        store.removeSheetPage(0);
        expect('sheet' in (store.draft ?? {})).toBe(false);
        expect(store.pageIndex).toBe(-1);
        store.undo();
        expect((sheetOf(store) as { pages: unknown[] }).pages).toHaveLength(1);
        expect(store.pageIndex).toBe(0);
    });

    it('reorders pages, the page shown following, and undoes it', () => {
        const store = open(WITH_SHEET);
        store.setPanel('sheet');
        store.reorderSheetPage(0, 1);
        expect(orientations(store)).toEqual(['landscape', 'portrait']);
        expect(store.pageIndex).toBe(1);
        store.undo();
        expect(orientations(store)).toEqual(['portrait', 'landscape']);
        expect(store.pageIndex).toBe(1);
    });

    it('sets the orientation, keeping the boxes as they are, and undoes it', () => {
        const store = open(WITH_SHEET);
        store.setSheetOrientation(0, 'landscape');
        const pages = (sheetOf(store) as { pages: { orientation: string; boxes: unknown[] }[] }).pages;
        expect(pages[0]).toEqual({ orientation: 'landscape', boxes: [BROKEN, BOX] });
        store.undo();
        expect(orientations(store)).toEqual(['portrait', 'landscape']);
    });

    it('selects a box by its stored place, a broken one before a good one counted', () => {
        const store = open(WITH_SHEET);
        store.selectBox(0, 1);
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 1 });
        expect([store.panel, store.view]).toEqual(['sheet', 'sheet']);
    });

    it('selects nothing in Test mode, and clears the box on a mode, tab or page change', () => {
        const store = open(WITH_SHEET);
        store.selectBox(0, 1);
        store.setMode('test');
        expect(store.selection).toBeNull();
        store.selectBox(1, 0);
        expect(store.pageIndex).toBe(1);
        expect(store.selection).toBeNull();
        store.setMode('edit');
        store.selectBox(0, 0);
        store.selectSheetPage(1);
        expect(store.selection).toBeNull();
        store.selectBox(0, 0);
        store.setPanel('steps');
        expect(store.selection).toBeNull();
        store.selectBox(0, 0);
        store.setPanel('data');
        expect(store.selection).toBeNull();
    });

    it('moves the selection off a box an undo took away, and keeps one that is still there', () => {
        const store = open({ ...WITH_SHEET, sheet: { pages: [{ orientation: 'portrait', boxes: [BOX] }] } });
        store.setPanel('sheet');
        store.addSheetPage();
        store.selectBox(1, 0);
        store.selectBox(0, 0);
        store.undo();
        // The undone page is gone; page 0 and its box are still there.
        expect(store.pageIndex).toBe(0);
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 0 });
        store.setSheetOrientation(0, 'landscape');
        store.undo();
        expect(store.selection).toEqual({ kind: 'box', page: 0, box: 0 });
    });

    it('repairs the place when the draft is replaced: a box or page that is gone is let go', () => {
        const make = (selection: DesignerSelection, pageIndex: number) => ({
            worldId: ref<string | null>('mine'),
            draft: shallowRef<WorldDocument | null>(null),
            savedText: ref(''),
            dirty: ref(false),
            panel: ref<DesignerPanel>('sheet'),
            view: ref<DesignerView>('sheet'),
            stepIndex: ref(-1),
            pageIndex: ref(pageIndex),
            talentIndex: ref(-1),
            selection: ref(selection),
            selectCatalog: () => {},
            clearHistory: () => {}
        });
        const document = WITH_SHEET as unknown as WorldDocument;
        const kept = make({ kind: 'box', page: 0, box: 1 }, 0);
        repairPlace(kept, document, true);
        expect(kept.selection.value).toEqual({ kind: 'box', page: 0, box: 1 });
        for (const selection of [
            { kind: 'box', page: 0, box: 2 },
            { kind: 'box', page: 1, box: 0 },
            { kind: 'box', page: 5, box: 0 }
        ] as const) {
            const place = make(selection, 0);
            repairPlace(place, document, true);
            expect(place.selection.value).toBeNull();
        }
        const moved = make({ kind: 'box', page: 1, box: 0 }, 7);
        repairPlace(moved, document, true);
        expect(moved.pageIndex.value).toBe(1);
        expect(moved.selection.value).toBeNull();
        const none = make(null, 3);
        repairPlace(none, BASE as unknown as WorldDocument, true);
        expect(none.pageIndex.value).toBe(-1);
        // Not kept (another tab saved): the selection goes whatever is there.
        const saved = make({ kind: 'box', page: 0, box: 1 }, 0);
        repairPlace(saved, document, false);
        expect(saved.selection.value).toBeNull();
    });

    it('keeps the page shown valid after an undo of a page move', () => {
        const store = open(WITH_SHEET);
        store.setPanel('sheet');
        store.selectSheetPage(1);
        store.reorderSheetPage(1, 0);
        store.addSheetPage();
        store.undo();
        store.undo();
        expect(store.pageIndex).toBeGreaterThanOrEqual(0);
        expect(store.pageIndex).toBeLessThan(2);
    });

    it('never crashes on a malformed sheet', () => {
        for (const sheet of [null, 7, 'x', [], {}, { pages: 5 }, { pages: {} }, { pages: [null, 3, { boxes: 4 }] }]) {
            setActivePinia(createPinia());
            const store = open({ ...BASE, sheet });
            store.setPanel('sheet');
            store.selectBox(2, 0);
            store.setSheetOrientation(0, 'landscape');
            store.reorderSheetPage(0, 1);
            store.addSheetPage();
            store.removeSheetPage(0);
            store.undo();
            store.undo();
            expect(store.panel).toBe('sheet');
        }
    });
});
