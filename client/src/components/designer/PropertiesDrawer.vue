<template>
    <aside
        class="properties-drawer flex flex-col gap-5 p-5 overflow-y-auto"
        :aria-label="t('Designer.Drawer.label')"
        data-properties-drawer
    >
        <PathForm
            v-if="designer.selection?.kind === 'path'"
            :key="`path-${designer.selection.index}`"
            :index="designer.selection.index"
        />
        <TalentForm
            v-else-if="designer.selection?.kind === 'talent'"
            :key="`talent-${designer.selection.index}`"
            :index="designer.selection.index"
        />
        <TableProperties
            v-else-if="designer.selection?.kind === 'table'"
            :key="`table-${designer.selection.id}`"
            :table-id="designer.selection.id"
        />
        <template v-else-if="selectedBlock">
            <div class="flex items-center justify-between gap-3">
                <h3 class="properties-drawer__title">{{ t('Designer.Drawer.block') }}</h3>
                <div class="flex items-center gap-1.5">
                    <BlockActions :index="selectedBlock.index" :type-label="typeLabel" />
                    <CloseButton @click="designer.clearSelection()" />
                </div>
            </div>
            <p class="properties-drawer__type" data-block-type>{{ typeLabel }}</p>
            <component
                :is="form"
                v-if="form"
                :key="`${ownerKey}-${selectedBlock.index}`"
                :block="selectedBlock.raw"
                @update="onUpdate"
            />
            <p v-else class="properties-drawer__note" data-no-form>{{ t('Designer.Drawer.no-form') }}</p>
            <BlockProblems :issues="blockIssues(selectedBlock.raw)" />
            <details class="properties-drawer__details" data-block-json-section>
                <summary class="properties-drawer__summary">{{ t('Designer.Drawer.json') }}</summary>
                <pre class="properties-drawer__json mt-2.5 p-3 overflow-auto" data-block-json>{{ json }}</pre>
            </details>
        </template>
        <template v-else>
            <StepProperties
                v-if="designer.view === 'step' && designer.stepIndex !== -1"
                :key="`step-${designer.stepIndex}`"
                :index="designer.stepIndex"
            />
            <p class="properties-drawer__hint" data-drawer-hint>{{ t(hint) }}</p>
            <BlockPalette v-if="designer.blockOwner && hasBlocks" />
        </template>
    </aside>
</template>

<script setup lang="ts">
import { designerFormFor } from '@/components/blocks/designer';
import { useDesignerStore } from '@/store/designer-store';
import { blockIssues } from '@/utils/block-fields';
import { hasTalentPage, rawItems } from '@/utils/designer-catalog';
import { canvasBlocks } from '@/utils/designer-canvas';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockActions from './BlockActions.vue';
import BlockPalette from './BlockPalette.vue';
import BlockProblems from './BlockProblems.vue';
import CloseButton from './DrawerCloseButton.vue';
import PathForm from './PathForm.vue';
import StepProperties from './StepProperties.vue';
import TableProperties from './TableProperties.vue';
import TalentForm from './TalentForm.vue';

// The properties drawer: a path's or talent's form, or a table (read-only); or the selected block's designer form,
// with its remove action, its own problems and its stored JSON (collapsed); or, with nothing selected, the step's
// properties (for a step) and the block palette for the step or talent page on the canvas.
const { t } = useI18n();
const designer = useDesignerStore();

const blocks = computed(() =>
    designer.draft && designer.loaded && designer.blockOwner
        ? canvasBlocks(designer.draft, designer.loaded.world, designer.blockOwner)
        : []
);
const ownerKey = computed(() => `${designer.blockOwner?.kind}-${designer.blockOwner?.index}`);
/** Whether the canvas holds a block list blocks can be added to: a step, or a talent page that was started. */
const hasBlocks = computed(() => {
    const owner = designer.blockOwner;
    if (!owner || !designer.draft) return false;
    return owner.kind === 'step' || hasTalentPage(rawItems(designer.draft, 'talents')[owner.index]);
});
const hint = computed(() => {
    if (designer.view === 'catalog') return 'Designer.Data.hint';
    return hasBlocks.value ? 'Designer.Drawer.hint-add' : 'Designer.Drawer.hint';
});
const selectedBlock = computed(() => {
    const selection = designer.selection;
    return selection?.kind === 'block' ? (blocks.value[selection.index] ?? null) : null;
});
const form = computed(() => designerFormFor(selectedBlock.value?.type ?? null));
const typeLabel = computed(() => {
    const type = selectedBlock.value?.type;
    return type && form.value ? t(`Designer.Blocks.${type}.name`) : (type ?? t('Designer.unknown-type'));
});
const json = computed(() => JSON.stringify(selectedBlock.value?.raw, null, 4));

/** A form's new block replaces the stored one in the draft. */
function onUpdate(block: unknown) {
    if (designer.selection?.kind === 'block') designer.updateBlock(designer.selection.index, block);
}
</script>

<style scoped lang="scss">
.properties-drawer {
    background-color: var(--background);
    border-left: 1px solid var(--surface-border);
}

.properties-drawer__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.properties-drawer__type {
    font-weight: bold;
    color: var(--primary-dark);
}

.properties-drawer__note,
.properties-drawer__hint {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}

.properties-drawer__summary {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
    cursor: pointer;
}

.properties-drawer__json {
    font-family: monospace;
    font-size: 1.2rem;
    background-color: var(--overlay);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}
</style>
