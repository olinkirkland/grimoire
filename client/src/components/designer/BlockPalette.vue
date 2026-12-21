<template>
    <section :aria-label="t('Designer.Palette.title')" data-block-palette>
        <ul ref="tileList" class="flex flex-col gap-2">
            <li v-for="type in types" :key="type" class="block-palette__tile relative" :data-add-block="type">
                <ListButton :aria-label="t('Designer.Palette.tile', { name: t(`Designer.Blocks.${type}.name`) })">
                    <BlockSkeleton :type="type" />
                    <span class="flex flex-col gap-1">
                        <strong>{{ t(`Designer.Blocks.${type}.name`) }}</strong>
                        <span class="block-palette__description">{{ t(`Designer.Blocks.${type}.description`) }}</span>
                    </span>
                </ListButton>
                <span
                    class="block-palette__overlay absolute inset-0 flex items-center justify-center gap-2 p-3"
                    aria-hidden="true"
                    data-palette-hint
                >
                    <i class="fas fa-hand-pointer"></i>
                    <span>{{ t('Designer.Palette.drag-hint') }}</span>
                </span>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import BlockSkeleton from '@/components/ui/BlockSkeleton.vue';
import ListButton from '@/components/ui/ListButton.vue';
import { blockTypes } from '@/blocks/registry';
import { useDesignerStore } from '@/store/designer-store';
import { CANVAS_GROUP, listFrame } from '@/utils/canvas-transfer';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from './use-sortable';

// The block palette: every block type with a skeleton preview and a short description. A tile adds its type's
// default block only by being dragged onto the canvas (the page or a frame's panel) and dropped at the drop spot;
// the new block is then selected, so its form opens. A click does nothing.
const { t } = useI18n();
const designer = useDesignerStore();
const types = blockTypes.map((blockType) => blockType.type);

const tileList = ref<HTMLElement | null>(null);
useSortableList(tileList, {
    rowAttribute: 'data-add-block',
    // Tiles leave the palette for the canvas lists; nothing comes back in and they don't reorder.
    group: { name: CANVAS_GROUP, accepts: () => false },
    sort: false,
    targetRow: '[data-canvas-block]',
    dropSpot: true,
    onReorder: () => {},
    onTransfer: (_fromList, from, toList, to) => {
        const type = types[from];
        if (type) designer.dropBlock(type, { frame: listFrame(toList), index: to });
    }
});
</script>

<style scoped lang="scss">
.block-palette__tile {
    cursor: grab;
}

.block-palette__description {
    font-size: 1.2rem;
    color: var(--surface-dark);
}

// Says how to add the block while the tile is hovered; never on the copies a drag makes.
.block-palette__overlay {
    border-radius: var(--radius);
    background-color: var(--primary);
    color: var(--background);
    font-weight: bold;
    text-align: center;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.12s;

    i {
        color: inherit;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
}

.block-palette__tile:hover .block-palette__overlay {
    opacity: 0.92;
}

.sortable-chosen .block-palette__overlay,
.sortable-fallback .block-palette__overlay,
.sortable-origin .block-palette__overlay {
    opacity: 0;
}
</style>
