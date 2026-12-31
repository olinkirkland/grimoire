<template>
    <section :aria-label="t('Designer.Palette.title')" data-block-palette>
        <ul ref="tileList" class="flex flex-col gap-2">
            <template v-for="(group, i) in PALETTE_GROUPS" :key="i">
                <li v-if="i > 0" class="py-3" role="none"><hr class="block-palette__rule w-full" /></li>
                <li v-for="type in group" :key="type" class="block-palette__tile" :data-add-block="type">
                    <ListButton :aria-label="t('Designer.Palette.tile', { name: t(`Designer.Blocks.${type}.name`) })">
                        <BlockSkeleton :type="type" />
                        <span class="flex flex-col gap-1">
                            <strong>{{ t(`Designer.Blocks.${type}.name`) }}</strong>
                            <small class="block-palette__description">{{
                                t(`Designer.Blocks.${type}.description`)
                            }}</small>
                        </span>
                    </ListButton>
                </li>
            </template>
        </ul>
    </section>
</template>

<script setup lang="ts">
import BlockSkeleton from '@/components/ui/BlockSkeleton.vue';
import ListButton from '@/components/ui/ListButton.vue';
import { useDesignerStore } from '@/store/designer-store';
import { PALETTE_GROUPS } from '@/utils/designer/palette-groups';
import { CANVAS_GROUP, listFrame } from '@/utils/designer/canvas-transfer';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from '@/composables/use-sortable';

// The block palette: every block type with a skeleton preview and a short description, in groups with a rule between
// them. A tile adds its type's default block only by being dragged onto the canvas (the page or a frame's panel) and
// dropped at the drop spot; the new block is then selected, so its form opens. A click does nothing.
const { t } = useI18n();
const designer = useDesignerStore();
const types = PALETTE_GROUPS.flat();

const tileList = ref<HTMLElement | null>(null);
useSortableList(tileList, {
    rowAttribute: 'data-add-block',
    // Tiles leave the palette for the canvas lists; nothing comes back in and they don't reorder.
    group: { name: CANVAS_GROUP, accepts: () => false },
    sort: false,
    targetRow: '[data-canvas-block]',
    standIn: true,
    onReorder: () => {},
    onTransfer: (_fromList, from, toList, to) => {
        const type = types[from];
        if (type) designer.dropBlock(type, { list: listFrame(toList), index: to });
    }
});
</script>

<style scoped lang="scss">
.block-palette__tile {
    cursor: grab;
}

.block-palette__rule {
    border: 0;
    border-top: 1px solid var(--surface-border);
}

.block-palette__description {
    color: var(--surface-dark);
}
</style>
