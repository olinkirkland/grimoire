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

function pointer(
    target: Element,
    type: string,
    x: number,
    y: number,
    more: MouseEventInit & { pointerType?: string } = {}
) {
    const { pointerType = 'mouse', ...init } = more;
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, ...init });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
}
const alt = (type: string) => {
    const event = new KeyboardEvent(type, { key: 'Alt', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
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

describe('the dots of the sheet canvas', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            const size = this.classList.contains('sheet-canvas__page') ? 1000 : 0;
            return { left: 0, top: 0, right: size, bottom: size, width: size, height: size, x: 0, y: 0 } as DOMRect;
        });
    });
    afterEach(() => vi.restoreAllMocks());

    const surface = () => find('.sheet-canvas__page') as HTMLElement;

    it('draws the dots in Edit mode only', async () => {
        await open();
        expect(find('[data-sheet-dots]')).not.toBeNull();
        expect(find('[data-sheet-snap-hint]')).not.toBeNull();
        useDesignerStore().setMode('test');
        await nextTick();
        expect(find('[data-sheet-dots]')).toBeNull();
        expect(find('[data-sheet-snap-hint]')).toBeNull();
    });

    it('snaps to the dots, and to single cells while Alt is held', async () => {
        await open();
        await selectC();
        pointer(drawn(1), 'pointerdown', 600, 600);
        pointer(surface(), 'pointermove', 600 + 8 * CELL, 600);
        await nextTick();
        expect(drawn(1).style.left).toBe('55%');
        expect(alt('keydown').defaultPrevented).toBe(true);
        await nextTick();
        expect(drawn(1).style.left).toBe('54%');
        expect(alt('keyup').defaultPrevented).toBe(true);
        await nextTick();
        expect(drawn(1).style.left).toBe('55%');
        pointer(surface(), 'pointermove', 600 + 8 * CELL, 600, { altKey: true });
        pointer(surface(), 'pointerup', 600 + 8 * CELL, 600, { altKey: true });
        expect(stored()[2].x).toBe(0.54);
        expect(alt('keydown').defaultPrevented).toBe(false);
    });

    it('drags a box that is not selected with a mouse, and selects it', async () => {
        await open();
        await selectC();
        pointer(drawn(0), 'pointerdown', 200, 200);
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 0 });
        pointer(surface(), 'pointermove', 200 + 10 * CELL, 200);
        pointer(surface(), 'pointerup', 200 + 10 * CELL, 200);
        expect(stored()[0].x).toBe(0.15);
        expect(stored()[2].x).toBe(0.5);
    });

    it.each([
        ['touch', { pointerType: 'touch' }],
        ['the right button', { button: 2 }]
    ])('neither selects nor drags an unselected box with %s', async (_name, init) => {
        await open();
        pointer(drawn(0), 'pointerdown', 200, 200, init);
        await nextTick();
        pointer(surface(), 'pointermove', 300, 200, init);
        pointer(surface(), 'pointerup', 300, 200, init);
        expect(useDesignerStore().selection).toBeNull();
        expect(stored()[0].x).toBe(0.1);
    });
});
