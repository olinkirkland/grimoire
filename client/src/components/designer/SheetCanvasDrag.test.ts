import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { mountComponent } from '@/test/mount-component-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

// The page is 1000 x 1000 px on screen in these tests (jsdom has no layout), so one cell (1/200) is 5 px.
const CELL = 5;
const box = (title: string, x: number, y: number) => ({
    x,
    y,
    w: 0.2,
    h: 0.2,
    style: 'outlined',
    title,
    content: { kind: 'write-in', lines: 3 }
});
// Stored: A, a broken box (left out of the drawing), then C. C is the second box drawn but the third stored.
const WORLD = {
    ...testWorld,
    id: 'drag',
    name: 'Drag',
    sheet: { pages: [{ orientation: 'portrait', boxes: [box('A', 0.1, 0.1), { x: 'left' }, box('C', 0.5, 0.5)] }] }
};

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const stored = () =>
    (useDesignerStore().draft as unknown as { sheet: { pages: { boxes: Record<string, number>[] }[] } }).sheet.pages[0]
        .boxes;

function pointer(target: Element, type: string, x: number, y: number) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    target.dispatchEvent(event);
}
const key = (target: Element, name: string, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
};
const drawn = (index: number) => document.body.querySelectorAll<HTMLElement>('[data-sheet-box]')[index];

async function open() {
    mountComponent(() => h(RouterView), { pinia: true, router });
    await router.push('/designer/drag');
    await nextTick();
    find('[data-panel="sheet"]')?.click();
    await nextTick();
}
async function selectC() {
    useDesignerStore().selectShownBox(2);
    await nextTick();
}

describe('dragging and resizing boxes on the sheet canvas', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            const size = this.classList.contains('sheet-canvas__page') ? 1000 : 0;
            return { left: 0, top: 0, right: size, bottom: size, width: size, height: size, x: 0, y: 0 } as DOMRect;
        });
    });
    afterEach(() => vi.restoreAllMocks());

    /** Gives the page a measured size, as the browser would. */
    function measure() {
        for (const name of ['clientWidth', 'clientHeight'] as const) {
            vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
                return this.classList.contains('sheet-canvas__page') ? 1000 : 0;
            });
        }
    }

    it('moves the selected box, shows it live, and writes once on release to the stored index', async () => {
        await open();
        await selectC();
        const designer = useDesignerStore();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 600 + 10 * CELL, 600 + 5 * CELL);
        await nextTick();
        expect(drawn(1).style.left).toBe('55%');
        expect(drawn(1).style.top).toBe('52.5%');
        expect(write).not.toHaveBeenCalled();
        expect(stored()[2].x).toBe(0.5);
        pointer(surface, 'pointermove', 600 + 20 * CELL, 600 + 5 * CELL);
        pointer(surface, 'pointerup', 600 + 20 * CELL, 600 + 5 * CELL);
        await nextTick();
        expect(write).toHaveBeenCalledTimes(1);
        expect(write).toHaveBeenCalledWith(0, 2, { x: 120, y: 105, w: 40, h: 40 });
        expect(stored()[2]).toMatchObject({ x: 0.6, y: 0.525 });
        expect(stored()[0].x).toBe(0.1);
        expect(designer.selection).toEqual({ kind: 'box', page: 0, box: 2 });
    });

    it('drags a selected box that another box covers, and keeps it selected', async () => {
        await open();
        const designer = useDesignerStore();
        designer.setSheetBoxRect(0, 0, { x: 100, y: 100, w: 40, h: 40 }); // A now lies under C
        designer.selectShownBox(0);
        await nextTick();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600); // C is on top there
        pointer(surface, 'pointermove', 600 + 10 * CELL, 600);
        pointer(surface, 'pointerup', 600 + 10 * CELL, 600);
        drawn(1).click();
        await nextTick();
        expect(write).toHaveBeenCalledTimes(1);
        expect(write).toHaveBeenCalledWith(0, 0, { x: 110, y: 100, w: 40, h: 40 });
        expect(designer.selection).toEqual({ kind: 'box', page: 0, box: 0 });
    });

    it('selects the box on top for an unmoved press on a covered selected box', async () => {
        await open();
        const designer = useDesignerStore();
        designer.setSheetBoxRect(0, 0, { x: 100, y: 100, w: 40, h: 40 });
        designer.selectShownBox(0);
        await nextTick();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointerup', 600, 600);
        drawn(1).click();
        await nextTick();
        expect(write).not.toHaveBeenCalled();
        expect(designer.selection).toEqual({ kind: 'box', page: 0, box: 2 });
    });

    it('focuses the selected box after a handle resize', async () => {
        await open();
        await selectC();
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(find('[data-sheet-handle="se"]') as HTMLElement, 'pointerdown', 700, 700);
        pointer(surface, 'pointermove', 750, 750);
        pointer(surface, 'pointerup', 750, 750);
        await nextTick();
        expect(document.activeElement).toBe(drawn(1));
    });

    it('treats a press that barely moves as a click and writes nothing', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 602, 601);
        pointer(surface, 'pointerup', 602, 601);
        expect(write).not.toHaveBeenCalled();
    });

    it('writes nothing for a drag that ends where it began', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 700, 700);
        pointer(surface, 'pointermove', 600, 600);
        pointer(surface, 'pointerup', 600, 600);
        expect(write).not.toHaveBeenCalled();
    });

    it('resizes from a handle and keeps the opposite corner', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        const grip = find('[data-sheet-handle="nw"]') as HTMLElement;
        pointer(grip, 'pointerdown', 500, 500);
        pointer(surface, 'pointermove', 500 - 10 * CELL, 500 - 10 * CELL);
        pointer(surface, 'pointerup', 500 - 10 * CELL, 500 - 10 * CELL);
        expect(write).toHaveBeenCalledTimes(1);
        expect(write).toHaveBeenCalledWith(0, 2, { x: 90, y: 90, w: 50, h: 50 });
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 2 });
    });

    it('has eight handles on a normal box, and only corners on a tiny one', async () => {
        measure();
        await open();
        await selectC();
        expect(document.body.querySelectorAll('[data-sheet-handle]')).toHaveLength(8);
        useDesignerStore().setSheetBoxRect(0, 2, { x: 100, y: 100, w: 2, h: 2 });
        await nextTick();
        expect(document.body.querySelectorAll('[data-sheet-handle]')).toHaveLength(4);
    });

    it('cancels on Escape without writing, and keeps the selection', async () => {
        await open();
        await selectC();
        const designer = useDesignerStore();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 700, 700);
        await nextTick();
        expect(drawn(1).style.left).not.toBe('50%');
        key(document.body, 'Escape');
        await nextTick();
        expect(drawn(1).style.left).toBe('50%');
        pointer(surface, 'pointerup', 700, 700);
        expect(write).not.toHaveBeenCalled();
        expect(designer.selection).toEqual({ kind: 'box', page: 0, box: 2 });
    });

    it('cancels on pointercancel', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 700, 700);
        pointer(surface, 'pointercancel', 700, 700);
        await nextTick();
        pointer(surface, 'pointerup', 700, 700);
        expect(write).not.toHaveBeenCalled();
        expect(drawn(1).style.left).toBe('50%');
    });

    it('cancels when the selection changes during a drag', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 700, 700);
        useDesignerStore().selectShownBox(0);
        await nextTick();
        pointer(surface, 'pointerup', 700, 700);
        expect(write).not.toHaveBeenCalled();
    });

    it('moves with the arrow keys and resizes with Shift, one write each', async () => {
        await open();
        await selectC();
        const write = vi.spyOn(useDesignerStore(), 'setSheetBoxRect');
        const picked = drawn(1);
        expect(key(picked, 'ArrowRight').defaultPrevented).toBe(true);
        expect(write).toHaveBeenLastCalledWith(0, 2, { x: 101, y: 100, w: 40, h: 40 });
        key(picked, 'ArrowDown', true);
        expect(write).toHaveBeenLastCalledWith(0, 2, { x: 101, y: 100, w: 40, h: 41 });
        key(picked, 'ArrowLeft', true);
        expect(write).toHaveBeenLastCalledWith(0, 2, { x: 101, y: 100, w: 39, h: 41 });
        expect(write).toHaveBeenCalledTimes(3);
    });

    it('prevents scrolling at a bound without writing, and leaves other keys and text fields alone', async () => {
        await open();
        await selectC();
        const designer = useDesignerStore();
        designer.setSheetBoxRect(0, 2, { x: 0, y: 0, w: 1, h: 1 });
        await nextTick();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        expect(key(drawn(1), 'ArrowLeft').defaultPrevented).toBe(true);
        expect(key(drawn(1), 'a').defaultPrevented).toBe(false);
        const input = document.createElement('input');
        drawn(1).appendChild(input);
        expect(key(input, 'ArrowRight').defaultPrevented).toBe(false);
        expect(write).not.toHaveBeenCalled();
    });

    it('shows no handles and takes no drag in Test mode', async () => {
        await open();
        await selectC();
        const designer = useDesignerStore();
        designer.setMode('test');
        await nextTick();
        expect(find('[data-sheet-handles]')).toBeNull();
        const write = vi.spyOn(designer, 'setSheetBoxRect');
        const surface = find('.sheet-canvas__page') as HTMLElement;
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface, 'pointermove', 700, 700);
        pointer(surface, 'pointerup', 700, 700);
        expect(write).not.toHaveBeenCalled();
    });

    it('shows no handles with nothing selected', async () => {
        await open();
        expect(find('[data-sheet-handles]')).toBeNull();
    });
});
