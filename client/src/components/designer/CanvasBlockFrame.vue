<template>
    <div
        class="canvas-block drag-host relative p-3"
        :class="{ 'canvas-block--selected': selected, 'canvas-block--broken': !item.block }"
        :data-canvas-block="placeKey(item.path)"
        :data-canvas-frame="item.children ? placeKey(item.path) : undefined"
        :data-frame-height="item.children ? rawFrameHeight(item.raw) : undefined"
        @click.stop="emit('select')"
    >
        <!-- Outside the block, in the left gutter, centered; the only place a block is grabbed. -->
        <DragHandle class="canvas-block__handle" :item="handleItem" />
        <!-- A frame: its panel (or none), holding its own blocks (frames too), each selectable and dragged into, out
             of or within it, laid out as the frame says. -->
        <div
            v-if="item.children"
            class="canvas-block__frame frame-container flex flex-col gap-3 p-3"
            :class="`canvas-block__frame--${panel ? frameStyle : 'none'}`"
            :data-layout="layout"
        >
            <p class="canvas-block__frame-label flex items-center gap-2">
                <i class="fas fa-border-all"></i>
                <span>{{ t('Designer.Frame.name', { n: frameNumber(pageBlocks, item.path) }) }}</span>
                <span v-if="!item.block" class="canvas-block__problem" data-broken-block>
                    {{ t('Designer.Canvas.broken', { type: typeLabel }) }}
                </span>
            </p>
            <div
                ref="innerList"
                class="canvas-block__inner gap-6 pl-10"
                :class="layoutClasses"
                :data-frame-list="placeKey(item.path)"
            >
                <CanvasBlockFrame
                    v-for="child in item.children"
                    :key="placeKey(child.path)"
                    :item="child"
                    :selected="isSelected(child)"
                    :bare="innerBare"
                    :page-blocks="pageBlocks"
                    @select="designer.selectBlock(child.path)"
                />
                <p v-if="!item.children.length" class="canvas-block__drop-hint" data-frame-empty>
                    {{ t('Designer.Frame.drop-here') }}
                </p>
            </div>
        </div>
        <!-- The player view, shown but not usable: a click anywhere on it selects the block. -->
        <div v-else class="canvas-block__view" :class="{ 'canvas-block__view--bare': bare }" data-canvas-view inert>
            <component :is="playerViews[item.block.type]" v-if="item.block" :block="item.block" />
            <p v-else class="canvas-block__problem flex items-center gap-2.5" data-broken-block>
                <i class="fas fa-exclamation-triangle"></i>
                <span>{{ t('Designer.Canvas.broken', { type: typeLabel }) }}</span>
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { rawFrameHeight } from '@/blocks/frame';
import { playerViews } from '@/components/blocks/player';
import { getBlockType } from '@/blocks/registry';
import DragHandle from '@/components/ui/DragHandle.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord } from '@/utils/block-fields';
import { CANVAS_GROUP, canvasTransfer, placeKey, rowFits } from '@/utils/canvas-transfer';
import { frameNumber, samePlace, type CanvasBlock } from '@/utils/designer-canvas';
import { childrenBare, frameLayoutClasses, framePanel } from '@/utils/frame-layout';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from '@/composables/use-sortable';

// One block on the Edit mode canvas: a dashed outline around its player view. A block the draft world leaves out
// (it has problems) shows a note in its place, so it can still be selected. A frame shows its panel ("Frame N",
// numbered in page order) with the blocks stored inside it, frames too, laid out vertically or in columns; its
// list shares the canvas's drag group so blocks move into and out of it. `bare` says the block sits inside a frame's
// panel, where it drops its own (a frame with style `none` leaves its blocks their panels). `pageBlocks` are all the
// page's canvas blocks, for frame numbers.
const props = withDefaults(
    defineProps<{ item: CanvasBlock; selected: boolean; pageBlocks: readonly CanvasBlock[]; bare?: boolean }>(),
    { bare: false }
);
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const typeLabel = computed(() => {
    const type = props.item.type;
    if (!type) return t('Designer.unknown-type');
    return getBlockType(type) ? t(`Designer.Blocks.${type}.name`) : type;
});
// What the grip calls the block ("Reorder Frame 2", "Reorder Choice").
const handleItem = computed(() =>
    props.item.children
        ? t('Designer.Frame.name', { n: frameNumber(props.pageBlocks, props.item.path) })
        : typeLabel.value
);
const frameStyle = computed(() => blockRecord(props.item.raw).style);
const layout = computed(() => (blockRecord(props.item.raw).layout === 'horizontal' ? 'horizontal' : 'vertical'));
const panel = computed(() => framePanel(frameStyle.value, props.bare));
const innerBare = computed(() => childrenBare(frameStyle.value, props.bare));
const layoutClasses = computed(() => frameLayoutClasses(layout.value));

function isSelected(child: CanvasBlock): boolean {
    const selection = designer.selection;
    return selection?.kind === 'block' && samePlace(selection.path, child.path);
}

const innerList = ref<HTMLElement | null>(null);
useSortableList(innerList, {
    rowAttribute: 'data-canvas-block',
    handle: '[data-drag-handle]',
    // A frame (of the canvas, or the palette's frame tile) comes in only while it wouldn't nest too deep.
    group: { name: CANVAS_GROUP, accepts: (row) => rowFits(row, props.item.path) },
    onReorder: (from, to) =>
        designer.transferBlock({ list: props.item.path, index: from }, { list: props.item.path, index: to }),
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
}

.canvas-block__frame--plain,
.canvas-block__frame--glass {
    background-color: var(--background);
    border: 1px solid var(--card-edge);
    box-shadow: var(--card-shadow);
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

// Columns leave room for each block's grip in the gutter on its left.
.canvas-block__inner.frame-layout--horizontal {
    column-gap: 3.6rem;
}

.canvas-block__drop-hint {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
