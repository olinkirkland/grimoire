<template>
    <section
        class="designer-canvas grow overflow-y-auto overflow-x-hidden p-6"
        :data-canvas-mode="designer.mode"
        data-designer-canvas
    >
        <!-- A new step or talent page slides in like the player flow, the way the rail order goes. -->
        <Transition :name="`step-transition--${direction}`" mode="out-in">
            <div :key="canvasKey">
                <div v-if="!owner" class="flex flex-col items-center gap-3 py-12">
                    <p class="designer-canvas__empty">{{ t('Designer.Canvas.no-step') }}</p>
                </div>
                <TalentPageHeader v-else-if="owner.kind === 'talent' && !hasPage" :index="owner.index" />
                <div v-else class="designer-canvas__page flex flex-col gap-6 mx-auto w-full">
                    <TalentPageHeader v-if="owner.kind === 'talent'" :index="owner.index" />
                    <h2 v-else>{{ stepLabel || t('Designer.Rail.untitled') }}</h2>
                    <!-- Always there in Edit mode, even empty, so palette tiles can be dropped into it. -->
                    <div v-if="designer.mode === 'edit'" ref="blockList" class="flex flex-col gap-6" data-block-list>
                        <CanvasBlockFrame
                            v-for="item in items"
                            :key="item.index"
                            :item="item"
                            :selected="
                                designer.selection?.kind === 'block' &&
                                designer.selection.index === item.index &&
                                designer.selection.inner === undefined
                            "
                            :frame-number="frameNumber(items, item.index)"
                            @select="designer.selectBlock(item.index)"
                        />
                        <p v-if="!items.length" class="designer-canvas__empty" data-canvas-empty>
                            {{ emptyText }}
                        </p>
                    </div>
                    <p v-else-if="!items.length" class="designer-canvas__empty" data-canvas-empty>{{ emptyText }}</p>
                    <template v-else>
                        <BlockList v-if="testBlocks.length" :blocks="testBlocks" />
                        <p v-if="testBlocks.length < items.length" class="designer-canvas__left-out" data-left-out>
                            <i class="fas fa-exclamation-triangle"></i>
                            {{ t('Designer.Canvas.left-out', items.length - testBlocks.length) }}
                        </p>
                    </template>
                    <div v-if="designer.mode === 'edit'" class="flex justify-center">
                        <Button data-action="add-block" @click="designer.clearSelection()">
                            <i class="fas fa-plus"></i>
                            <span>{{ t('Designer.Canvas.add-block') }}</span>
                        </Button>
                    </div>
                </div>
            </div>
        </Transition>
    </section>
</template>

<script setup lang="ts">
import BlockList from '@/components/blocks/player/BlockList.vue';
import { syncTalentPickers } from '@/components/blocks/player/talent-sync';
import { provideFieldContext } from '@/components/blocks/player/use-field';
import Button from '@/components/ui/Button.vue';
import { useDesignerStore } from '@/store/designer-store';
import { hasTalentPage, rawItems } from '@/utils/designer-catalog';
import { CANVAS_GROUP, canvasTransfer } from '@/utils/canvas-transfer';
import { canvasBlocks, frameNumber } from '@/utils/designer-canvas';
import { rawStepId, rawStepLabel } from '@/utils/designer-draft';
import { railPosition } from '@/utils/designer-rail';
import { useStepDirection } from '@/utils/step-direction';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CanvasBlockFrame from './CanvasBlockFrame.vue';
import TalentPageHeader from './TalentPageHeader.vue';
import { useSortableList } from './use-sortable';

// The live canvas (Steps mode; Data mode has none): the selected draft step or talent page rendered with the real
// player blocks (a talent with no page shows only its header, with Add a page). The player views below read
// the draft world and the designer's in-memory answers instead of the character and the active world.
// Edit mode frames each stored block (selectable, not usable; dragged by the grip in its left gutter to reorder, or
// into and out of a frame's panel; palette tiles are dropped into the same lists to add blocks) and ends with Add
// block, which clears the selection so the drawer shows the block palette; Test mode runs the step like the player flow.
const { t } = useI18n();
const designer = useDesignerStore();

const world = computed(() => designer.loaded?.world ?? null);
provideFieldContext({
    fields: computed(() => designer.testFields),
    world,
    write: designer.writeTestField
});

const owner = computed(() => designer.blockOwner);
const stepLabel = computed(() => rawStepLabel(designer.steps[designer.stepIndex]));
const hasPage = computed(
    () => !!designer.draft && !!owner.value && hasTalentPage(rawItems(designer.draft, 'talents')[owner.value.index])
);
const items = computed(() =>
    designer.draft && world.value && owner.value ? canvasBlocks(designer.draft, world.value, owner.value) : []
);
/** The canvas content's identity: a step keeps it when moved up or down, so reordering doesn't slide the canvas. */
const canvasKey = computed(() => {
    if (designer.view === 'catalog') return 'catalog';
    if (designer.view === 'talent') return `talent-${designer.talentIndex}`;
    const id = rawStepId(designer.steps[designer.stepIndex]);
    return id === null ? `step-at-${designer.stepIndex}` : `step-${id}`;
});
const direction = useStepDirection(() => {
    if (!designer.draft) return -1;
    if (designer.view === 'catalog') return railPosition(designer.draft, { view: 'catalog' });
    const index = designer.view === 'talent' ? designer.talentIndex : designer.stepIndex;
    return railPosition(designer.draft, { view: designer.view, index });
});
const blockList = ref<HTMLElement | null>(null);
useSortableList(blockList, {
    rowAttribute: 'data-canvas-block',
    handle: '[data-drag-handle]',
    group: { name: CANVAS_GROUP },
    onReorder: (from, to) => designer.reorderBlock(from, to),
    onTransfer: canvasTransfer(designer.transferBlock),
    dropLine: true
});
const emptyText = computed(() =>
    t(owner.value?.kind === 'talent' ? 'Designer.Canvas.no-page-blocks' : 'Designer.Canvas.no-blocks')
);
const testBlocks = computed(() => items.value.flatMap((item) => (item.block ? [item.block] : [])));

// As in the player flow: talent pickers follow the chosen path.
watch(
    () => [designer.mode, designer.testFields, world.value] as const,
    ([mode, fields, current]) => {
        if (mode === 'test' && current) syncTalentPickers(current, fields, designer.writeTestField);
    },
    { immediate: true }
);
</script>

<style scoped lang="scss">
.designer-canvas__page {
    max-width: 96rem;
}

.designer-canvas__empty {
    font-style: italic;
    color: var(--surface-dark);
}

.designer-canvas__left-out {
    font-size: 1.4rem;
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
