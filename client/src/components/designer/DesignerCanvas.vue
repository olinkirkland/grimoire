<template>
    <section class="designer-canvas grow overflow-y-auto p-6" :data-canvas-mode="designer.mode" data-designer-canvas>
        <div v-if="designer.stepIndex === -1" class="flex flex-col items-center gap-3 py-12">
            <p class="designer-canvas__empty">{{ t('Designer.Canvas.no-step') }}</p>
        </div>
        <div v-else class="designer-canvas__page flex flex-col gap-6 mx-auto w-full">
            <h2>{{ stepLabel || t('Designer.Rail.untitled') }}</h2>
            <p v-if="!items.length" class="designer-canvas__empty" data-canvas-empty>
                {{ t('Designer.Canvas.no-blocks') }}
            </p>
            <template v-else-if="designer.mode === 'edit'">
                <CanvasBlockFrame
                    v-for="item in items"
                    :key="item.index"
                    :item="item"
                    :selected="designer.selection?.kind === 'block' && designer.selection.index === item.index"
                    @select="designer.selectBlock(item.index)"
                />
            </template>
            <template v-else>
                <BlockList v-if="testBlocks.length" :blocks="testBlocks" />
                <p v-if="testBlocks.length < items.length" class="designer-canvas__left-out" data-left-out>
                    <i class="fas fa-exclamation-triangle"></i>
                    {{ t('Designer.Canvas.left-out', items.length - testBlocks.length) }}
                </p>
            </template>
            <div v-if="designer.mode === 'edit'" class="flex justify-center">
                <Button mini data-action="add-block" @click="designer.clearSelection()">
                    <i class="fas fa-plus"></i>
                    <span>{{ t('Designer.Canvas.add-block') }}</span>
                </Button>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import BlockList from '@/components/blocks/player/BlockList.vue';
import { syncTalentPickers } from '@/components/blocks/player/talent-sync';
import { provideFieldContext } from '@/components/blocks/player/use-field';
import Button from '@/components/ui/Button.vue';
import { useDesignerStore } from '@/store/designer-store';
import { canvasBlocks } from '@/utils/designer-canvas';
import { rawStepLabel } from '@/utils/designer-draft';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CanvasBlockFrame from './CanvasBlockFrame.vue';

// The live canvas: the selected draft step rendered with the real player blocks. The player views below read
// the draft world and the designer's in-memory answers instead of the character and the active world.
// Edit mode frames each stored block (selectable, not usable) and ends with Add block, which clears the selection
// so the drawer shows the block palette; Test mode runs the step like the player flow.
const { t } = useI18n();
const designer = useDesignerStore();

const world = computed(() => designer.loaded?.world ?? null);
provideFieldContext({
    fields: computed(() => designer.testFields),
    world,
    write: designer.writeTestField
});

const stepLabel = computed(() => rawStepLabel(designer.steps[designer.stepIndex]));
const items = computed(() =>
    designer.draft && world.value ? canvasBlocks(designer.draft, world.value, designer.stepIndex) : []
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
