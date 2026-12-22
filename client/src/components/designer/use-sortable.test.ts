import { readFileSync } from 'node:fs';
import type { SortableEvent } from 'sortablejs';
import { describe, expect, it, vi } from 'vitest';
import { rowFits } from '@/utils/canvas-transfer';
import {
    clearDropSpot,
    DROP_SPOT_ATTRIBUTE,
    finishDrop,
    markDropSpot,
    matchGhostLook,
    ORIGIN_CLASS,
    originCopy,
    followAwaySpot,
    rowsBefore
} from './use-sortable';

function list(...names: string[]): HTMLElement {
    const element = document.createElement('ol');
    for (const name of names) {
        const row = document.createElement('li');
        row.textContent = name;
        if (!name.startsWith('page')) row.setAttribute('data-row', '');
        element.appendChild(row);
    }
    return element;
}

const texts = (element: HTMLElement) => Array.from(element.children).map((child) => child.textContent);

describe('use-sortable', () => {
    it('puts a dropped row back where it was and reports the move among the rows that move', () => {
        const element = list('a', 'b', 'page', 'c');
        const item = element.children[0] as HTMLElement;
        // SortableJS moved "a" after "c": "a" was row 0 and is now row 2 (the talent page doesn't count).
        element.appendChild(item);
        const onReorder = vi.fn();
        const event = { item, from: element, oldIndex: 0, oldDraggableIndex: 0, newDraggableIndex: 2 };
        finishDrop(event as unknown as SortableEvent, onReorder);
        expect(texts(element)).toEqual(['a', 'b', 'page', 'c']);
        expect(onReorder).toHaveBeenCalledWith(0, 2);
    });

    it('reports nothing when a row is dropped where it was', () => {
        const element = list('a', 'b');
        const onReorder = vi.fn();
        const event = {
            item: element.children[1],
            from: element,
            oldIndex: 1,
            oldDraggableIndex: 1,
            newDraggableIndex: 1
        };
        finishDrop(event as unknown as SortableEvent, onReorder);
        expect(onReorder).not.toHaveBeenCalled();
        expect(texts(element)).toEqual(['a', 'b']);
    });

    it('leaves an inert, translucent copy that is not a row', () => {
        const row = list('a').children[0] as HTMLElement;
        row.classList.add('sortable-chosen');
        const copy = originCopy(row, 'data-row');
        expect(copy.hasAttribute('data-row')).toBe(false);
        expect(copy.classList.contains(ORIGIN_CLASS)).toBe(true);
        expect(copy.classList.contains('sortable-chosen')).toBe(false);
        expect(copy.getAttribute('aria-hidden')).toBe('true');
        expect(copy.textContent).toBe('a');
    });
});

describe('ghost look', () => {
    const look = {
        width: 200,
        height: 48,
        backgroundColor: 'rgb(1, 2, 3)',
        border: '1px solid red',
        borderRadius: '4px'
    };

    it('locks the ghost to the tile box and keeps its background and border', () => {
        const ghost = document.createElement('div');
        ghost.classList.add('sortable-drop');
        matchGhostLook(ghost, look);
        expect(ghost.style.width).toBe('200px');
        expect(ghost.style.height).toBe('48px');
        expect(ghost.style.backgroundColor).toBe('rgb(1, 2, 3)');
        expect(ghost.classList.contains('sortable-drop')).toBe(false);
    });

    it('falls back to the page background for a transparent tile', () => {
        const ghost = document.createElement('div');
        matchGhostLook(ghost, { ...look, backgroundColor: 'rgba(0, 0, 0, 0)' });
        expect(ghost.style.backgroundColor).toBe('var(--background)');
    });
});

describe('canvas sortable', () => {
    it('drags blocks only by the handle', () => {
        const source = readFileSync('src/components/designer/DesignerCanvas.vue', 'utf8');
        expect(source).toMatch(/rowAttribute: 'data-canvas-block',\s*handle: '\[data-drag-handle\]'/);
    });
});

describe('palette drop', () => {
    it('counts the target list rows a tile from another list lands among', () => {
        const palette = list('text', 'frame');
        const canvas = document.createElement('div');
        for (const name of ['a', 'b', 'c']) {
            const row = document.createElement('div');
            row.setAttribute('data-canvas-block', name);
            canvas.appendChild(row);
        }
        const tile = palette.children[1] as HTMLElement;
        // SortableJS moved the "frame" tile between "a" and "b" of the canvas.
        canvas.insertBefore(tile, canvas.children[1]);
        const onTransfer = vi.fn();
        const event = {
            item: tile,
            from: palette,
            to: canvas,
            oldIndex: 1,
            oldDraggableIndex: 1,
            newDraggableIndex: 0
        };
        finishDrop(event as unknown as SortableEvent, vi.fn(), onTransfer, '[data-canvas-block]');
        expect(onTransfer).toHaveBeenCalledWith(palette, 1, canvas, 1);
        // The tile is back in the palette and the canvas is as Vue left it.
        expect(texts(palette)).toEqual(['text', 'frame']);
        expect(canvas.children).toHaveLength(3);
    });

    it('counts only the rows that match', () => {
        const parent = document.createElement('div');
        parent.innerHTML = '<p data-row></p><p></p><p data-row></p><span id="item"></span>';
        expect(rowsBefore(parent.querySelector('#item') as HTMLElement, '[data-row]')).toBe(2);
    });

    it('lets frames into frames only while they would not nest too deep', () => {
        const row = (attributes: Record<string, string>) => {
            const element = document.createElement('div');
            for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
            return element;
        };
        const tile = row({ 'data-add-block': 'frame' });
        const block = row({ 'data-canvas-block': '0' });
        const tall = row({ 'data-canvas-block': '1', 'data-frame-height': '2' });
        expect([[0], [0, 1], [0, 1, 2]].map((list) => rowFits(tile, list))).toEqual([true, true, false]);
        expect(rowFits(block, [0, 1, 2])).toBe(true);
        expect([[0], [0, 1]].map((list) => rowFits(tall, list))).toEqual([true, false]);
        expect(rowFits(row({ 'data-add-block': 'text' }), [0, 1, 2])).toBe(true);
    });
});

describe('drop spot', () => {
    it('draws the dragged row as a solid tile with no border, overriding its own outline, and gives its look back', () => {
        const row = document.createElement('div');
        row.innerHTML = '<span class="drag-handle"></span><div class="panel"></div>';
        markDropSpot(row);
        expect(row.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(true);
        expect(row.style.getPropertyValue('height')).toBe('2rem');
        expect(row.style.getPropertyPriority('height')).toBe('important');
        expect(row.style.getPropertyValue('padding-top')).toBe('0px');
        // No dashed edges, outline or picture: only the tile's color.
        for (const side of ['top', 'right', 'bottom', 'left'])
            expect(row.style.getPropertyValue(`border-${side}-style`), side).toBe('none');
        expect(row.style.getPropertyValue('outline-style') || row.style.getPropertyValue('outline')).toMatch(/none/);
        expect(row.style.getPropertyValue('background-image')).toBe('none');
        clearDropSpot(row);
        expect(row.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(false);
        expect(row.getAttribute('style') ?? '').toBe('');
    });

    it('hides everything inside the drop spot and pulses it, on every canvas list and the palette', () => {
        const frame = readFileSync('src/components/designer/CanvasBlockFrame.vue', 'utf8');
        expect(frame).toMatch(/> \* \{\s*display: none !important;/);
        expect(frame).toMatch(/opacity: 0\.1;[\s\S]*opacity: 0\.25;/);
        expect(frame).toMatch(
            /prefers-reduced-motion: reduce\) \{\s*animation: none !important;\s*opacity: 0\.25 !important;/
        );
        expect(frame).not.toContain('dashed var(--primary)');
        for (const file of ['CanvasBlockFrame.vue', 'DesignerCanvas.vue'])
            expect(readFileSync(`src/components/designer/${file}`, 'utf8'), file).toContain('dropSpot: true');
    });
});

describe('away drop spot (palette tiles)', () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve));

    it('hides the tile in its own list and draws the drop spot only in another, back and forth', async () => {
        const palette = list('text', 'frame');
        const canvas = document.createElement('div');
        const tile = palette.children[0] as HTMLElement;
        const stop = followAwaySpot(tile, palette);
        // Still in the palette: hidden (its translucent copy stands in), no drop spot.
        expect(tile.style.getPropertyValue('display')).toBe('none');
        expect(tile.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(false);
        // Over the canvas: the drop spot.
        canvas.appendChild(tile);
        await flush();
        expect(tile.style.getPropertyValue('display')).toBe('');
        expect(tile.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(true);
        // Back in the palette (SortableJS reverts it there without an event): hidden again.
        palette.insertBefore(tile, palette.firstChild);
        await flush();
        expect(tile.style.getPropertyValue('display')).toBe('none');
        expect(tile.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(false);
        stop();
        expect(tile.getAttribute('style') ?? '').toBe('');
        expect(tile.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(false);
    });

    it('stops following once the drag ends', async () => {
        const palette = list('text');
        const tile = palette.children[0] as HTMLElement;
        followAwaySpot(tile, palette)();
        document.createElement('div').appendChild(tile);
        await flush();
        expect(tile.hasAttribute(DROP_SPOT_ATTRIBUTE)).toBe(false);
    });
});
