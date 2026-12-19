import { readFileSync } from 'node:fs';
import type { SortableEvent } from 'sortablejs';
import { describe, expect, it, vi } from 'vitest';
import { finishDrop, matchGhostLook, ORIGIN_CLASS, originCopy } from './use-sortable';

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
