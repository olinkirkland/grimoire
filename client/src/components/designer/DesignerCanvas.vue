<template>
    <section
        class="designer-canvas world-page grow flex flex-col overflow-y-auto overflow-x-hidden p-6"
        :data-theme="theme"
        :data-canvas-mode="designer.mode"
        data-designer-canvas
    >
        <!-- A new step or talent page slides in like the player flow, the way the rail order goes. -->
        <Transition :name="`step-transition--${direction}`" mode="out-in">
            <div :key="canvasKey" class="grow shrink-0 flex flex-col">
                <div v-if="!owner" class="flex flex-col items-center gap-3 py-12">
                    <p class="designer-canvas__empty">{{ t('Designer.Canvas.no-step') }}</p>
                </div>
                <TalentPageHeader v-else-if="owner.kind === 'talent' && !hasPage" :index="owner.index" />
                <div v-else class="designer-canvas__page grow flex flex-col gap-6 mx-auto w-full">
                    <TalentPageHeader v-if="owner.kind === 'talent'" :index="owner.index" />
                    <h2 v-else>{{ stepLabel || t('Designer.Rail.untitled') }}</h2>
                    <!-- Always there in Edit mode, even empty, and down to the canvas's bottom edge (over its padding),
                         so a tile or block dropped anywhere below the last block lands at the end. -->
                    <div
                        v-if="designer.mode === 'edit'"
                        ref="blockList"
                        class="grow flex flex-col gap-6 -mb-6 pb-6"
                        data-block-list
                    >
                        <CanvasBlockFrame
                            v-for="item in items"
                            :key="item.path[0]"
                            :item="item"
                            :selected="
                                designer.selection?.kind === 'block' && samePlace(designer.selection.path, item.path)
                            "
                            :page-blocks="items"
                            @select="designer.selectBlock(item.path)"
                        />
                        <p v-if="!items.length" class="designer-canvas__empty" data-canvas-empty>
                            {{ emptyText }}
                        </p>
                    </div>
                    <p v-else-if="!items.length" class="designer-canvas__empty" data-canvas-empty>{{ emptyText }}</p>
                    <template v-else>
                        <BlockList v-if="testBlocks.length" :key="designer.testRun" :blocks="testBlocks" />
                        <p
                            v-if="testBlocks.length < items.length"
                            class="designer-canvas__left-out secondary"
                            data-left-out
                        >
                            <i class="fas fa-exclamation-triangle"></i>
                            {{ t('Designer.Canvas.left-out', items.length - testBlocks.length) }}
                        </p>
                    </template>
                </div>
            </div>
        </Transition>
    </section>
</template>

<script setup lang="ts">
import BlockList from '@/components/blocks/player/BlockList.vue';
import { syncTalentPickers } from '@/components/blocks/player/talent-sync';
import { provideFieldContext } from '@/components/blocks/player/use-field';
import { useDesignerStore } from '@/store/designer-store';
import { hasTalentPage, rawItems } from '@/utils/designer/designer-catalog';
import { CANVAS_GROUP, canvasTransfer } from '@/utils/designer/canvas-transfer';
import { canvasBlocks, samePlace } from '@/utils/designer/designer-canvas';
import { rawStepId, rawStepLabel } from '@/utils/designer/designer-draft';
import { railPosition } from '@/utils/designer/designer-rail';
import { useStepDirection } from '@/utils/character/step-direction';
import { DEFAULT_THEME, documentTheme } from '@/utils/ui/theme';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CanvasBlockFrame from './CanvasBlockFrame.vue';
import TalentPageHeader from './TalentPageHeader.vue';
import { useSortableList } from '@/composables/use-sortable';

// The live canvas (Steps mode; Data mode has none): the selected draft step or talent page rendered with the real
// player blocks (a talent with no page shows only its header, with Add a page). The player views below read
// the draft world and the designer's in-memory answers instead of the character and the active world.
// Edit mode frames each stored block (selectable, not usable; dragged by the grip in its left gutter to reorder, or
// into and out of a frame's panel; palette tiles are dropped into the same lists to add blocks; closing a block's
// drawer brings the palette back); Test mode runs the step like the player flow.
const { t } = useI18n();
const designer = useDesignerStore();

const world = computed(() => designer.loaded?.world ?? null);
provideFieldContext({
    fields: computed(() => designer.testFields),
    world,
    write: designer.writeTestField
});

// The world's own theme paints the canvas only; the rest of the designer stays Grimwild Light.
const theme = computed(() => (designer.draft ? documentTheme(designer.draft) : DEFAULT_THEME));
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
    return railPosition(designer.draft, { view: designer.view === 'talent' ? 'talent' : 'step', index });
});
const blockList = ref<HTMLElement | null>(null);
useSortableList(blockList, {
    rowAttribute: 'data-canvas-block',
    handle: '[data-drag-handle]',
    group: { name: CANVAS_GROUP },
    nests: '[data-canvas-frame]',
    onReorder: (from, to) => designer.reorderBlock(from, to),
    onTransfer: canvasTransfer(designer.transferBlock)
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
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
