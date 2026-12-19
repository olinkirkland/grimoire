<template>
    <div
        class="canvas-block drag-host relative p-3"
        :class="{ 'canvas-block--selected': selected, 'canvas-block--broken': !item.block }"
        :data-canvas-block="item.index"
        @click="emit('select')"
    >
        <!-- Outside the block, in the left gutter, centred; the only place a block is grabbed. -->
        <DragHandle class="canvas-block__handle" :label="t('Designer.Rail.drag')" />
        <!-- The player view, shown but not usable: a click anywhere on it selects the block. -->
        <div class="canvas-block__view" inert>
            <component :is="playerViews[item.block.type]" v-if="item.block" :block="item.block" />
            <p v-else class="canvas-block__problem flex items-center gap-2.5" data-broken-block>
                <i class="fas fa-exclamation-triangle"></i>
                <span>{{ t('Designer.Canvas.broken', { type: typeLabel }) }}</span>
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { playerViews } from '@/components/blocks/player';
import type { CanvasBlock } from '@/utils/designer-canvas';
import DragHandle from '@/components/ui/DragHandle.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// One block on the Edit mode canvas: a dashed outline around its player view. A block the
// draft world leaves out (it has problems) shows a note in its place, so it can still be selected.
const props = defineProps<{ item: CanvasBlock; selected: boolean }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();

const typeLabel = computed(() => props.item.type ?? t('Designer.unknown-type'));
</script>

<style scoped lang="scss">
.canvas-block {
    border: 2px dashed var(--surface-dark);
    border-radius: var(--radius);
    cursor: pointer;

    &:hover {
        border-style: solid;
        border-color: var(--primary);
    }
}

.canvas-block__handle {
    position: absolute;
    top: 50%;
    left: -2.4rem;
    width: 2rem;
    transform: translateY(-50%);
    padding: 0.8rem 0;
    color: var(--surface-dark);
    touch-action: none;
}

.canvas-block--selected,
.canvas-block--selected:hover {
    border-style: solid;
    border-color: var(--primary-dark);
}

.canvas-block--broken {
    border-color: var(--color-gold);
}

.canvas-block__problem {
    font-style: italic;
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
