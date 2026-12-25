<template>
    <svg
        class="sheet-dots absolute w-full h-full"
        :viewBox="`0 0 ${size.width} ${size.height}`"
        aria-hidden="true"
        data-sheet-dots
    >
        <path :d="rows" :stroke-dasharray="`0 ${size.width / COUNT}`" />
    </svg>
</template>

<script setup lang="ts">
import { SHEET_GRID, type SheetOrientation } from '@/schema/sheet';
import { SNAP_CELLS } from '@/utils/sheet/sheet-box-drag';
import { DEFAULT_PAPER, PAPERS, pageSize, PX_PER_INCH } from '@/utils/sheet/sheet-paper';
import { computed } from 'vue';

// The dots a dragged box snaps to, drawn on the paper behind the boxes. Each row is a line of zero-length dashes
// with round ends, so the dots sit exactly on the grid at any scale (a repeated background is rounded to whole
// pixels and drifts). The page's edges have none.
const props = defineProps<{ orientation: SheetOrientation }>();

/** Steps along each side of the page. */
const COUNT = SHEET_GRID / SNAP_CELLS;

const size = computed(() => {
    const paper = pageSize(props.orientation, PAPERS[DEFAULT_PAPER]);
    return { width: paper.width * PX_PER_INCH, height: paper.height * PX_PER_INCH };
});
const rows = computed(() => {
    const { width, height } = size.value;
    const [stepX, stepY] = [width / COUNT, height / COUNT];
    return Array.from({ length: COUNT - 1 }, (_, i) => `M${stepX} ${(i + 1) * stepY}H${width - stepX / 2}`).join('');
});
</script>

<style scoped lang="scss">
.sheet-dots {
    inset: 0;
    pointer-events: none;

    path {
        fill: none;
        stroke: var(--sheet-rule);
        stroke-linecap: round;
        // As big on screen at any scale: `--sheet-scale` is how far the page is shrunk.
        stroke-width: calc(1.5px / var(--sheet-scale, 1));
    }
}

@media print {
    .sheet-dots {
        display: none;
    }
}
</style>
