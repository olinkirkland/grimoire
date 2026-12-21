<template>
    <div
        class="canvas-block drag-host relative p-3"
        :class="{ 'canvas-block--selected': selected, 'canvas-block--broken': !item.block }"
        :data-canvas-block="item.inner === undefined ? item.index : `${item.index}.${item.inner}`"
        :data-canvas-frame="item.children ? item.index : undefined"
        @click.stop="emit('select')"
    >
        <!-- Outside the block, in the left gutter, centerd; the only place a block is grabbed. -->
        <DragHandle class="canvas-block__handle" :label="t('Designer.Rail.drag')" />
        <!-- A frame: its panel, holding its own blocks, each selectable and dragged into, out of or within it. -->
        <div
            v-if="item.children"
            class="canvas-block__frame flex flex-col gap-3 p-3"
            :class="{ 'canvas-block__frame--glass': frameStyle === 'glass' }"
        >
            <p class="canvas-block__frame-label flex items-center gap-2">
                <i class="fas fa-border-all"></i>
                <span>{{ t('Designer.Frame.name', { n: frameNumber }) }}</span>
                <span v-if="!item.block" class="canvas-block__problem" data-broken-block>
                    {{ t('Designer.Canvas.broken', { type: typeLabel }) }}
                </span>
            </p>
            <div ref="innerList" class="canvas-block__inner flex flex-col gap-6 pl-10" :data-frame-list="item.index">
                <CanvasBlockFrame
                    v-for="child in item.children"
                    :key="child.inner"
                    :item="child"
                    :selected="isSelected(child)"
                    @select="designer.selectBlock(child.index, child.inner)"
                />
                <p v-if="!item.children.length" class="canvas-block__drop-hint" data-frame-empty>
                    {{ t('Designer.Frame.drop-here') }}
                </p>
            </div>
        </div>
        <!-- The player view, shown but not usable: a click anywhere on it selects the block. -->
        <div
            v-else
            class="canvas-block__view"
            :class="{ 'canvas-block__view--bare': item.inner !== undefined }"
            data-canvas-view
            inert
        >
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
import { getBlockType } from '@/blocks/registry';
import DragHandle from '@/components/ui/DragHandle.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord } from '@/utils/block-fields';
import { CANVAS_GROUP, canvasTransfer } from '@/utils/canvas-transfer';
import type { CanvasBlock } from '@/utils/designer-canvas';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from './use-sortable';

// One block on the Edit mode canvas: a dashed outline around its player view. A block the draft world leaves out
// (it has problems) shows a note in its place, so it can still be selected. A frame shows its panel ("Frame N")
// with the blocks stored inside it, which share the canvas's drag group so blocks move into and out of it.
const props = defineProps<{ item: CanvasBlock; selected: boolean; frameNumber?: number }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const typeLabel = computed(() => {
    const type = props.item.type;
    if (!type) return t('Designer.unknown-type');
    return getBlockType(type) ? t(`Designer.Blocks.${type}.name`) : type;
});
const frameStyle = computed(() => blockRecord(props.item.raw).style);

function isSelected(child: CanvasBlock): boolean {
    const selection = designer.selection;
    return selection?.kind === 'block' && selection.index === child.index && selection.inner === child.inner;
}

const innerList = ref<HTMLElement | null>(null);
useSortableList(innerList, {
    rowAttribute: 'data-canvas-block',
    handle: '[data-drag-handle]',
    // A frame never goes inside a frame: neither a frame of the canvas nor the palette's frame tile.
    group: {
        name: CANVAS_GROUP,
        accepts: (row) => !row.hasAttribute('data-canvas-frame') && row.getAttribute('data-add-block') !== 'frame'
    },
    onReorder: (from, to) =>
        designer.transferBlock({ frame: props.item.index, index: from }, { frame: props.item.index, index: to }),
    onTransfer: canvasTransfer(designer.transferBlock),
    dropSpot: true
});
</script>

<style lang="scss">
// A row drawn as the drop spot (`markDropSpot` in use-sortable.ts sets its size, color and no border inline): a
// tile that pulses calmly between 10% and 25% opacity, steady at 25% for reduced motion. Nothing inside or around
// it takes room or paints.
[data-drop-spot] {
    animation: drop-spot-pulse 1.2s ease-in-out infinite alternate !important;

    @media (prefers-reduced-motion: reduce) {
        animation: none !important;
        opacity: 0.25 !important;
    }

    > * {
        display: none !important;
    }

    &::before,
    &::after {
        content: none !important;
    }
}

@keyframes drop-spot-pulse {
    from {
        opacity: 0.1;
    }

    to {
        opacity: 0.25;
    }
}
</style>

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

// A block inside a frame drops its own panel (its root card), as in Test mode: the frame is the panel.
.canvas-block__view--bare > :deep(.card) {
    padding: 0;
    background: none;
    border: none;
    box-shadow: none;
}

.canvas-block__problem {
    font-style: italic;
    color: var(--color-gold);

    i {
        color: inherit;
    }
}

.canvas-block__frame {
    border-radius: var(--radius);
    background-color: var(--background);
    border: 1px solid var(--surface-border);
}

.canvas-block__frame--glass {
    background-color: rgb(255, 255, 255, 0.1);
    backdrop-filter: blur(2px);
}

.canvas-block__frame-label {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);

    i {
        color: inherit;
    }
}

.canvas-block__inner {
    min-height: 6rem;
}

.canvas-block__drop-hint {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
