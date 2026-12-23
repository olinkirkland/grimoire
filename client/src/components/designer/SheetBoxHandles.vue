<template>
    <div class="sheet-handles absolute" data-sheet-handles aria-hidden="true">
        <span
            v-for="handle in shown"
            :key="handle"
            class="sheet-handles__handle absolute"
            :class="`sheet-handles__handle--${handle}`"
            :style="place(handle)"
            :data-sheet-handle="handle"
        ></span>
    </div>
</template>

<script setup lang="ts">
import { SHEET_GRID } from '@/schema/sheet';
import { RESIZE_HANDLES, type DragHandle } from '@/utils/sheet/sheet-box-drag';
import type { Cells } from '@/utils/sheet/sheet-box-edit';
import { computed, type StyleValue } from 'vue';

// The grips of the selected box: a square on each corner and on the middle of each edge, drawn over the page (the
// box itself clips what is inside it). They are 12 screen px at any scale. On a box too small to leave room, the edge
// grips are left out and the corner ones sit just outside the corners, so the box itself can still be grabbed.
// Presses on them are heard by the canvas, which reads `data-sheet-handle`.
const props = defineProps<{
    /** The box, in cells. */
    rect: Cells;
    /** The page's size on screen, in px (0 or null when not measured). */
    width: number | null;
    height: number | null;
}>();

const SIZE = 12;
const screen = computed(() => ({
    w: ((props.width ?? 0) * props.rect.w) / SHEET_GRID,
    h: ((props.height ?? 0) * props.rect.h) / SHEET_GRID
}));
// Not measured yet: assume there is room.
const crowded = computed(
    () => !!props.width && !!props.height && (screen.value.w < 3 * SIZE || screen.value.h < 3 * SIZE)
);
const shown = computed(() => (crowded.value ? RESIZE_HANDLES.filter((handle) => handle.length === 2) : RESIZE_HANDLES));

const percent = (cells: number) => `${(cells / SHEET_GRID) * 100}%`;

function place(handle: DragHandle): StyleValue {
    const { x, y, w, h } = props.rect;
    const sx = handle.includes('w') ? -1 : handle.includes('e') ? 1 : 0;
    const sy = handle.includes('n') ? -1 : handle.includes('s') ? 1 : 0;
    const out = crowded.value ? SIZE / 2 : 0;
    return {
        left: percent(x + (sx === 1 ? w : sx === 0 ? w / 2 : 0)),
        top: percent(y + (sy === 1 ? h : sy === 0 ? h / 2 : 0)),
        transform: `translate(${-SIZE / 2 + sx * out}px, ${-SIZE / 2 + sy * out}px)`
    };
}
</script>

<style scoped lang="scss">
.sheet-handles {
    inset: 0;
    z-index: 2;
    pointer-events: none;
}

.sheet-handles__handle {
    width: 12px;
    height: 12px;
    box-sizing: border-box;
    border: 2px solid var(--primary-dark);
    border-radius: 2px;
    background-color: #ffffff;
    pointer-events: auto;
    touch-action: none;

    &--n,
    &--s {
        cursor: ns-resize;
    }

    &--e,
    &--w {
        cursor: ew-resize;
    }

    &--nw,
    &--se {
        cursor: nwse-resize;
    }

    &--ne,
    &--sw {
        cursor: nesw-resize;
    }
}
</style>
