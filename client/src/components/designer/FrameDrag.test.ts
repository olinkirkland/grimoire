import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { mountComponent } from '@/test/mount-component-test-helper';
import { testStorage } from '@/test/test-storage';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import testWorld from '@/worlds/test-world.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

// Real SortableJS drags on the Edit mode canvas. jsdom has no layout, so these tests give the canvas a simple one:
// blocks are 100 px high and 20 px apart, and a frame adds 40 px above its list and 20 px below.
type Box = { x: number; y: number; width: number; height: number };
type Point = readonly [x: number, y: number];
const ROW = '[data-canvas-block]';
const LIST = '[data-block-list], [data-frame-list]';
/** Empty canvas below the last block, which the page's own list also covers. */
const ROOM_BELOW = 400;

const rows = (list: Element) => Array.from(list.children).filter((child) => child.matches(ROW));
function rowHeight(row: Element): number {
    const inner = row.querySelector('[data-frame-list]');
    return inner ? listHeight(inner) + 60 : 100;
}
function listHeight(list: Element): number {
    return Math.max(
        100,
        rows(list).reduce((sum, row) => sum + rowHeight(row) + 20, -20)
    );
}
function boxOf(element: Element): Box | null {
    const parent = element.parentElement;
    if (element.matches('[data-block-list]'))
        return { x: 100, y: 100, width: 1000, height: listHeight(element) + ROOM_BELOW };
    if (element.matches('[data-frame-list]')) {
        const frame = element.closest(ROW);
        const box = frame && boxOf(frame);
        return box && { x: box.x + 40, y: box.y + 40, width: box.width - 60, height: listHeight(element) };
    }
    const list = parent?.matches(LIST) && element.matches(ROW) ? boxOf(parent) : null;
    if (!parent || !list) return null;
    const before = rows(parent).slice(0, rows(parent).indexOf(element));
    const y = before.reduce((sum, row) => sum + rowHeight(row) + 20, list.y);
    return { x: list.x, y, width: list.width, height: rowHeight(element) };
}
function elementAt(x: number, y: number): Element {
    let found: Element = document.body;
    for (const element of document.querySelectorAll(`${LIST}, ${ROW}`)) {
        const box = boxOf(element);
        const inside = box && x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
        if (inside && found.contains(element)) found = element;
    }
    return found;
}
function middle(element: Element): Point {
    const box = boxOf(element);
    if (!box) throw new Error('not on the canvas');
    return [box.x + box.width / 2, box.y + box.height / 2];
}

const find = (selector: string) => document.querySelector(selector) as Element;
const frameList = () => find('[data-frame-list]');
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function point(target: EventTarget, name: 'down' | 'move' | 'up', [x, y]: Point) {
    for (const kind of ['pointer', 'mouse'])
        target.dispatchEvent(
            new MouseEvent(`${kind}${name}`, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 })
        );
}

/** Drags the block at `path` slowly to `to` (read again as the canvas shifts) and drops it. */
function drag(path: string, to: () => Point) {
    const row = `[data-canvas-block="${path}"]`;
    return dragFrom(find(`${row} > [data-drag-handle]`), middle(find(row)), to);
}

/** Presses on `grip` at `start`, moves slowly to `to` and lets go there. */
async function dragFrom(grip: Element, start: Point, to: () => Point) {
    let at = start;
    point(grip, 'down', at);
    await wait(10);
    // Held still at the end for longer than the rows take to slide (180 ms), as a hand would.
    for (let i = 0, still = 0; i < 120 && still < 6; i++) {
        const target = to();
        const left = target[1] - at[1];
        still = left ? 0 : still + 1;
        at = [target[0], at[1] + Math.sign(left) * Math.min(15, Math.abs(left))];
        point(document, 'move', at);
        // SortableJS looks under the pointer every 50 ms.
        await wait(55);
    }
    point(document, 'up', at);
    await wait(50);
}

type Stored = { type: string; text?: string; blocks?: Stored[] };
const describeBlock = (block: Stored): string =>
    block.type === 'frame' ? `[${(block.blocks ?? []).map(describeBlock).join(' ')}]` : (block.text ?? block.type);
function page(): string {
    const { steps } = useDesignerStore().draft as unknown as { steps: { blocks: Stored[] }[] };
    return steps[0].blocks.map(describeBlock).join(' ');
}
const text = (value: string) => ({ type: 'text', text: value });

describe('dragging blocks in and out of a frame', () => {
    let unmount: () => void;

    async function open(...blocks: unknown[]) {
        const world = { ...testWorld, id: 'drag', name: 'Drag', steps: [{ ...testWorld.steps[0], blocks }] };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([world]));
        await router.push('/');
        const mounted = mountComponent(() => h(RouterView), { pinia: true, router });
        unmount = mounted.unmount;
        await router.push('/designer/drag');
        await nextTick();
        useDesignerStore().selectStep(0);
        await nextTick();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    }

    beforeEach(() => {
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            const { x, y, width, height } = boxOf(this) ?? { x: 0, y: 0, width: 0, height: 0 };
            return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height } as DOMRect;
        });
        document.elementFromPoint = elementAt;
    });
    afterEach(() => {
        unmount();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const below = (): Point => [600, 100 + listHeight(find('[data-block-list]')) - 1];
    // Just off the center: SortableJS leaves a row alone when the pointer is exactly on its middle.
    const inFrame = (): Point => [middle(frameList())[0], middle(frameList())[1] + 3];
    const shown = () => Array.from(document.querySelectorAll(ROW), (row) => row.getAttribute('data-canvas-block'));

    it('takes a block into a frame that has blocks, coming from below', async () => {
        await open({ type: 'frame', style: 'plain', layout: 'vertical', blocks: [text('A'), text('B')] }, text('C'));
        await drag('1', inFrame);
        expect(page()).toMatch(/^\[.*C.*\]$/);
    });

    it('fills a frame again after it was emptied', async () => {
        await open({ type: 'frame', style: 'plain', layout: 'vertical', blocks: [text('A'), text('B')] });
        await drag('0.0', below);
        await drag('0.0', below);
        expect(page()).toBe('[] A B');
        await drag('1', inFrame);
        expect(page()).toBe('[A] B');
        await drag('1', inFrame);
        expect(page()).toMatch(/^\[(A B|B A)\]$/);
    });

    // Well below the last block, near the bottom of the canvas.
    const farBelow = (): Point => [600, below()[1] + ROOM_BELOW - 20];

    it('puts a block dropped anywhere below the last one at the end', async () => {
        await open(text('A'), { type: 'frame', style: 'plain', layout: 'vertical', blocks: [text('B')] }, text('C'));
        await drag('0', farBelow);
        expect(page()).toBe('[B] C A');
        await drag('0.0', farBelow);
        expect(page()).toBe('[] C A B');
    });

    it('adds a palette tile dropped anywhere below the last block, also on an empty page', async () => {
        await open();
        const tile = (type: string) => dragFrom(find(`[data-add-block="${type}"]`), [0, 0], farBelow);
        await tile('tracker');
        expect(page()).toBe('tracker');
        useDesignerStore().clearSelection();
        await nextTick();
        await tile('stats');
        expect(page()).toBe('tracker stats');
    });

    it('keeps the canvas in the stored order after the last block is dragged', async () => {
        await open({ type: 'frame', style: 'plain', layout: 'vertical', blocks: [] }, text('A'), text('B'), text('C'));
        await drag('2', inFrame);
        expect(page()).toBe('[B] A C');
        await drag('1', inFrame);
        await drag('0.0', below);
        await drag('2', below);
        await drag('1', inFrame);
        await drag('0.0', below);
        expect(shown()).toEqual([...shown()].sort());
    });
});
