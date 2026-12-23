import { readFileSync } from 'node:fs';
import type { SortableEvent } from 'sortablejs';
import { describe, expect, it, vi } from 'vitest';
import { rowFits } from '@/utils/designer/canvas-transfer';
import { finishDrop, followAway, matchGhostLook, rowsBefore, standInTile } from './use-sortable';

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

    it('keeps a stand-in that is inert, not a row and not translucent', () => {
        const row = list('a').children[0] as HTMLElement;
        row.classList.add('sortable-chosen', 'sortable-drop');
        const copy = standInTile(row, 'data-row');
        expect(copy.hasAttribute('data-row')).toBe(false);
        expect(copy.className).toBe('');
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

describe('drag preview', () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve));
    const scss = readFileSync('src/assets/scss/sortable.scss', 'utf8');

    it('shows the dragged row itself, translucent and at full size, with no line, tile, pulse or copy', () => {
        expect(scss).toMatch(/\.sortable-drop \{\s*opacity: 0\.35;\s*\}/);
        expect(scss).not.toMatch(/dashed|height: 0|sortable-origin/);
        const frame = readFileSync('src/components/designer/CanvasBlockFrame.vue', 'utf8');
        expect(frame).not.toMatch(/drop-spot|pulse/);
        for (const file of ['CanvasBlockFrame.vue', 'DesignerCanvas.vue', 'ListItemTable.vue'])
            expect(readFileSync(`src/components/designer/${file}`, 'utf8'), file).not.toContain('dropSpot');
    });

    it('leaves no copy in the home list of a dragged row (only palette tiles get a stand-in)', () => {
        const source = readFileSync('src/composables/use-sortable.ts', 'utf8');
        expect(source).toContain('if (!options.standIn) return;');
        expect(source).not.toMatch(/markDropSpot|clearDropSpot|DROP_SPOT|originCopy|sortable-origin/);
    });

    it('keeps the chips as they were: full strength in place, and an invisible pointer copy', () => {
        const chips = readFileSync('src/components/ui/ChipList.vue', 'utf8');
        expect(chips).toContain('sortable-full');
        expect(readFileSync('src/assets/scss/sortable.scss', 'utf8')).toMatch(
            /\.sortable-drop\.sortable-full \{\s*opacity: 1;/
        );
        expect(readFileSync('src/composables/use-sortable.ts', 'utf8')).toContain("setProperty('opacity', '0')");
    });

    it('keeps exactly one visible tile in the palette during and after a drag, back and forth', async () => {
        const palette = list('text', 'frame');
        const canvas = document.createElement('div');
        const visible = () =>
            Array.from(palette.children).filter((child) => (child as HTMLElement).style.display !== 'none');
        const tile = palette.children[0] as HTMLElement;
        const standIn = standInTile(tile, 'data-row');
        tile.after(standIn);
        const stop = followAway(tile, palette);
        // Still in the palette: the real tile is hidden, its stand-in shows.
        expect(visible().map((child) => child.textContent)).toEqual(['text', 'frame']);
        expect(visible()).not.toContain(tile);
        // Over the canvas: the tile shows there, the palette keeps its stand-in.
        canvas.appendChild(tile);
        await flush();
        expect(tile.style.getPropertyValue('display')).toBe('');
        expect(visible().map((child) => child.textContent)).toEqual(['text', 'frame']);
        // Back over the palette: hidden again, still one tile.
        palette.insertBefore(tile, palette.firstChild);
        await flush();
        expect(visible().map((child) => child.textContent)).toEqual(['text', 'frame']);
        // The drag ends (also when canceled): no stand-in is left and the tile looks normal.
        stop();
        standIn.remove();
        expect(tile.getAttribute('style') ?? '').toBe('');
        expect(texts(palette)).toEqual(['text', 'frame']);
    });

    it('stops following once the drag ends', async () => {
        const palette = list('text');
        const tile = palette.children[0] as HTMLElement;
        followAway(tile, palette)();
        palette.appendChild(document.createElement('li'));
        await flush();
        expect(tile.getAttribute('style') ?? '').toBe('');
    });
});
