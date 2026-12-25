import { SHEET_GRID } from '@/schema/sheet';
import { dragCells, keyCells, sameCells, SNAP_CELLS, type DragHandle } from '@/utils/sheet/sheet-box-drag';
import type { Cells } from '@/utils/sheet/sheet-box-edit';
import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

/** How far the pointer must go, in screen px, before a press is a drag and not a click. */
export const DRAG_THRESHOLD = 4;

export interface SheetBoxDragOptions {
    /** The element the size of the page on screen. */
    surface: Ref<HTMLElement | null>;
    /** The selected box's rectangle in cells, or null when no box is selected. */
    rect: () => Cells | null;
    /** Whether boxes can be dragged at all (Edit mode). */
    enabled: () => boolean;
    /** Writes the final rectangle. Called once per drag, and once per key press that changes the box. */
    commit: (rect: Cells) => void;
    /** Puts focus back on the selected box, so the arrow keys go on from there after a drag. */
    focusBox?: () => void;
    /** A drag ends without a write when any of these change. */
    watched: () => unknown[];
}

interface Drag {
    handle: DragHandle;
    start: Cells;
    pointerId: number;
    /** Where the press began: in screen px, and as a fraction of the page's size. */
    x0: number;
    y0: number;
    fx0: number;
    fy0: number;
    /** The last pointer position, so a scroll can redo the math. */
    x: number;
    y: number;
    /** Alt is held: one-cell steps instead of the dots. */
    fine: boolean;
    moved: boolean;
}

const TEXT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const isTextField = (target: EventTarget | null) =>
    target instanceof HTMLElement && (TEXT_TAGS.has(target.tagName) || target.isContentEditable);

/**
 * Moving and resizing the selected box on the sheet canvas. A drag is shown live (`live`) from local state and
 * written once, on release; Escape, a lost pointer or a change of what is shown (`watched`) cancels it. Pointer
 * movement is turned into cells through the page's size on screen, measured on every move, so the page's scale and
 * the canvas scrolling both count. A drag snaps to the canvas's dots, or to single cells while Alt is held. Arrow
 * keys on the focused box move (or with Shift resize) it one cell.
 */
export function useSheetBoxDrag(options: SheetBoxDragOptions) {
    const live = ref<Cells | null>(null);
    let drag: Drag | null = null;
    let swallow = false;

    function fractions(x: number, y: number): { fx: number; fy: number } | null {
        const rect = options.surface.value?.getBoundingClientRect();
        if (!rect?.width || !rect.height) return null;
        return { fx: (x - rect.left) / rect.width, fy: (y - rect.top) / rect.height };
    }

    function update() {
        if (!drag || !drag.moved) return;
        const now = fractions(drag.x, drag.y);
        if (!now) return;
        live.value = dragCells(
            drag.start,
            drag.handle,
            (now.fx - drag.fx0) * SHEET_GRID,
            (now.fy - drag.fy0) * SHEET_GRID,
            drag.fine ? 1 : SNAP_CELLS
        );
    }

    function onMove(event: PointerEvent) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        drag.x = event.clientX;
        drag.y = event.clientY;
        drag.fine = event.altKey;
        if (!drag.moved && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < DRAG_THRESHOLD) return;
        if (!drag.moved) options.surface.value?.setPointerCapture?.(drag.pointerId);
        drag.moved = true;
        update();
    }

    function onUp(event: PointerEvent) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const done = live.value;
        const start = drag.start;
        const { moved, handle } = drag;
        // The click that ends a real drag is not a click on the page.
        if (moved) {
            swallow = true;
            setTimeout(() => (swallow = false), 0);
        }
        const refocus = moved || handle !== 'move';
        stop(refocus);
        if (done && !sameCells(done, start)) options.commit(done);
    }

    function onCancel(event: PointerEvent) {
        if (drag && event.pointerId === drag.pointerId) stop(drag.moved || drag.handle !== 'move');
    }

    // In the capture phase on the window, so the Designer's own Escape (which clears the selection) never hears it.
    function onEscape(event: KeyboardEvent) {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopImmediatePropagation();
        stop(true);
    }

    /** Pressing or letting go of Alt counts at once, without moving. Prevented, or Windows opens the browser's menu. */
    function onAlt(event: KeyboardEvent) {
        if (!drag || event.key !== 'Alt') return;
        event.preventDefault();
        drag.fine = event.type === 'keydown';
        update();
    }

    const onScroll = () => update();

    function stop(refocus = false) {
        const surface = options.surface.value;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        if (drag && surface?.hasPointerCapture?.(drag.pointerId)) surface.releasePointerCapture(drag.pointerId);
        window.removeEventListener('keydown', onEscape, true);
        window.removeEventListener('keydown', onAlt, true);
        window.removeEventListener('keyup', onAlt, true);
        window.removeEventListener('scroll', onScroll, true);
        const had = drag !== null;
        drag = null;
        live.value = null;
        if (had && refocus) options.focusBox?.();
    }

    /** Starts a drag from a press on the box (`move`) or on one of its handles. */
    function start(event: PointerEvent, handle: DragHandle) {
        const surface = options.surface.value;
        const from = options.rect();
        if (drag || !surface || !from || !options.enabled()) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const at = fractions(event.clientX, event.clientY);
        if (!at) return;
        drag = {
            handle,
            start: from,
            pointerId: event.pointerId,
            x0: event.clientX,
            y0: event.clientY,
            fx0: at.fx,
            fy0: at.fy,
            x: event.clientX,
            y: event.clientY,
            fine: event.altKey,
            moved: false
        };
        // On the window, so a fast move out of the box is heard. The surface captures the pointer only once the press
        // is a drag: capture would send the click of a plain press to the surface instead of the box pressed.
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
        window.addEventListener('keydown', onEscape, true);
        window.addEventListener('keydown', onAlt, true);
        window.addEventListener('keyup', onAlt, true);
        window.addEventListener('scroll', onScroll, true);
    }

    /** Arrow keys on the focused box. Keys typed in a text field are left alone. */
    function keydown(event: KeyboardEvent) {
        if (!options.enabled() || isTextField(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
        const from = options.rect();
        const next = from && keyCells(from, event.key, event.shiftKey);
        if (!from || !next) return;
        // The canvas must not scroll, even when the box can't go any further.
        event.preventDefault();
        if (drag) return;
        if (!sameCells(next, from)) options.commit(next);
    }

    watch(options.watched, () => stop());
    onBeforeUnmount(() => stop());

    /** True for the click that follows a drag, so it can be ignored. */
    const consumeClick = () => swallow;

    return { live, dragging: () => drag !== null, start, keydown, consumeClick };
}
