import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { ANNOUNCE_DELAY, liveRegion } from '@/utils/announcer';
import { handleReorderKey, sortableRows } from './sortable-keys';

// A list of rows with grips, like a canvas page; row "b" holds a nested list (a frame) of its own rows.
function mountList(): HTMLElement {
    document.body.innerHTML = `
        <ol id="list">
            <li data-row="a"><span data-grip tabindex="0"></span></li>
            <li class="origin">not a row</li>
            <li data-row="b"><span data-grip tabindex="0"></span>
                <ol id="nested"><li data-row="b1"><span data-grip tabindex="0"></span></li><li data-row="b2"></li></ol>
            </li>
            <li data-row="c"><span data-grip tabindex="0"></span><button data-other></button></li>
        </ol>`;
    return document.getElementById('list') as HTMLElement;
}

function press(target: Element, key: string, altKey = true): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, altKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
}

/** Wires the list like `useSortableList` does, moving the DOM rows as the world would. */
function wire(list: HTMLElement, handle?: string) {
    const moves: [number, number][] = [];
    const onReorder = (from: number, to: number) => {
        moves.push([from, to]);
        const rows = sortableRows(list, 'data-row');
        const [row] = rows.splice(from, 1);
        if (row) list.insertBefore(row, rows[to] ?? null);
    };
    list.addEventListener('keydown', (event) =>
        handleReorderKey(event, list, { rowAttribute: 'data-row', handle, onReorder })
    );
    return moves;
}

const order = (list: HTMLElement) => sortableRows(list, 'data-row').map((row) => row.getAttribute('data-row'));
const grip = (row: string) => document.querySelector(`[data-row="${row}"] > [data-grip]`) as HTMLElement;

describe('sortable-keys', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('moves the row whose grip has focus one place, keeps focus on its grip and announces it', async () => {
        const list = mountList();
        const moves = wire(list, '[data-grip]');
        grip('a').focus();
        const event = press(grip('a'), 'ArrowDown');
        expect(event.defaultPrevented).toBe(true);
        expect(moves).toEqual([[0, 1]]);
        expect(order(list)).toEqual(['b', 'a', 'c']);
        (document.activeElement as HTMLElement | null)?.blur();
        await nextTick();
        expect(document.activeElement).toBe(grip('a'));
        vi.advanceTimersByTime(ANNOUNCE_DELAY);
        expect(liveRegion().textContent).toBe('Moved to position 2 of 3');
        press(grip('a'), 'ArrowUp');
        expect(order(list)).toEqual(['a', 'b', 'c']);
    });

    it('does nothing at the ends, but still keeps the key from the browser', () => {
        const list = mountList();
        const moves = wire(list, '[data-grip]');
        expect(press(grip('a'), 'ArrowUp').defaultPrevented).toBe(true);
        press(grip('c'), 'ArrowRight');
        expect(moves).toEqual([]);
    });

    it('ignores keys without Alt and keys pressed off the grip', () => {
        const list = mountList();
        const moves = wire(list, '[data-grip]');
        press(grip('a'), 'ArrowDown', false);
        press(document.querySelector('[data-other]') as Element, 'ArrowUp');
        expect(moves).toEqual([]);
    });

    it('leaves a nested list’s rows to that list (moves stay within their container)', () => {
        const list = mountList();
        const nested = document.getElementById('nested') as HTMLElement;
        const outer = wire(list, '[data-grip]');
        const inner = wire(nested, '[data-grip]');
        press(grip('b1'), 'ArrowDown');
        expect(inner).toEqual([[0, 1]]);
        expect(outer).toEqual([]);
        expect(order(nested)).toEqual(['b2', 'b1']);
    });

    it('without a handle, moves from any control in the row and keeps focus on that control', async () => {
        const list = mountList();
        const moves = wire(list);
        const other = document.querySelector('[data-other]') as HTMLElement;
        press(other, 'ArrowLeft');
        expect(moves).toEqual([[2, 1]]);
        await nextTick();
        expect(document.activeElement).toBe(other);
    });
});
