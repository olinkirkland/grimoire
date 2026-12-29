<template>
    <aside
        class="properties-drawer flex flex-col gap-8 p-5"
        :class="testing ? 'inactive overflow-hidden' : 'overflow-y-auto'"
        :inert="testing || undefined"
        :aria-label="t('Designer.Drawer.label')"
        data-properties-drawer
    >
        <SheetProperties v-if="designer.panel === 'sheet'" />
        <DataProperties
            v-else-if="designer.selection?.kind === 'path' || designer.selection?.kind === 'talent'"
            :key="`${designer.selection.kind}-${designer.selection.index}`"
            :kind="designer.selection.kind"
            :at="designer.selection.index"
        />
        <ListItemProperties
            v-else-if="designer.selection?.kind === 'list' && designer.selection.item !== undefined"
            :key="`list-${designer.selection.id}-item`"
            :list-id="designer.selection.id"
            :index="designer.selection.item"
        />
        <DataProperties
            v-else-if="designer.selection?.kind === 'list'"
            :key="`list-${designer.selection.id}`"
            kind="list"
            :at="designer.selection.id"
        />
        <template v-else-if="selectedBlock">
            <div class="flex items-center justify-between gap-3">
                <h3 class="small-heading" data-block-type>{{ typeLabel }}</h3>
                <MiniButton @click="designer.clearSelection()" />
            </div>
            <div
                v-if="selectedBlock.path.length > 1"
                class="properties-drawer__frame panel secondary flex items-center justify-between gap-3 p-2.5 pl-5"
                data-inside-frame
            >
                <span class="muted">{{ t('Designer.Frame.inside', { n: frameNumber(blocks, parentPath) }) }}</span>
                <Button data-action="select-frame" @click="designer.selectBlock(parentPath)">
                    <i class="fas fa-border-all"></i>
                    <span>{{ t('Designer.Frame.select', frameNumber(blocks, parentPath)) }}</span>
                </Button>
            </div>
            <component
                :is="form"
                v-if="form"
                :key="`${ownerKey}-${selectedBlock.path.join('.')}`"
                :block="selectedBlock.raw"
                @update="onUpdate"
            />
            <EmptyMessage v-else data-no-form>{{ t('Designer.Drawer.no-form') }}</EmptyMessage>
            <BlockProblems :issues="blockIssues(selectedBlock.raw)" />
            <!-- <details class="properties-drawer__details" data-block-json-section>
                <summary class="properties-drawer__summary small-heading">{{ t('Designer.Drawer.json') }}</summary>
                <pre class="properties-drawer__json panel mt-2.5 p-3 overflow-auto" data-block-json>{{ json }}</pre>
            </details> -->
            <BlockActions :path="selectedBlock.path" :type-label="typeLabel" class="mt-auto" />
        </template>
        <template v-else>
            <StepProperties
                v-if="designer.view === 'step' && designer.stepIndex !== -1"
                :key="`step-${designer.stepIndex}`"
                :index="designer.stepIndex"
            />
            <div v-else-if="designer.blockOwner?.kind === 'talent' && talentExists" class="flex flex-col gap-2.5">
                <EmptyMessage data-talent-page-note>{{ t('Designer.Canvas.page-intro') }}</EmptyMessage>
                <Button
                    full-width
                    data-action="talent-properties"
                    @click="designer.openTalentProperties(designer.blockOwner.index)"
                >
                    <i class="fas fa-sliders-h"></i>
                    <span>{{ t('Designer.Canvas.talent-properties') }}</span>
                </Button>
            </div>
            <template v-if="designer.blockOwner && hasBlocks">
                <hr class="properties-drawer__rule" data-drawer-rule />
                <BlockPalette />
            </template>
        </template>
    </aside>
</template>

<script setup lang="ts">
import { designerFormFor } from '@/components/blocks/designer';
import Button from '@/components/ui/Button.vue';
import EmptyMessage from '@/components/ui/EmptyMessage.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockIssues } from '@/utils/block-fields';
import { canvasBlockAt, canvasBlocks, frameNumber } from '@/utils/designer/designer-canvas';
import { hasTalentPage, rawItems } from '@/utils/designer/designer-catalog';
import { isRecord } from '@/utils/record';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import MiniButton from '../ui/MiniButton.vue';
import BlockActions from './BlockActions.vue';
import BlockPalette from './BlockPalette.vue';
import BlockProblems from './BlockProblems.vue';
import DataProperties from './DataProperties.vue';
import ListItemProperties from './ListItemProperties.vue';
import SheetProperties from './SheetProperties.vue';
import StepProperties from './StepProperties.vue';

// The properties drawer: on the Sheet tab, the box's or the page's (`SheetProperties`); else the selected path's, talent's or list's Properties (name, id, remove; the rest of its form
// is on the Data canvas), or the selected list item's (`ListItemProperties`); or the selected block's designer form,
// headed by its type's name, with its remove action, its own problems and its stored JSON (collapsed), and, for a block inside a frame, a bar
// naming the frame with a button that selects it; or, with nothing selected, the step's
// properties (for a step) or a note on when players see it and a button that opens the talent's properties in Data mode (for a talent page), then a
// rule and the block palette for the step or talent page on the canvas. In Test mode it only shows: it can't be clicked,
// scrolled or tabbed into.
const { t } = useI18n();
const designer = useDesignerStore();
const testing = computed(() => designer.mode === 'test');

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
/** Whether the talent page on the canvas still has its talent (a removed one leaves nothing to open). */
const talentExists = computed(() => {
    const owner = designer.blockOwner;
    if (owner?.kind !== 'talent' || !designer.draft) return false;
    return isRecord(rawItems(designer.draft, 'talents')[owner.index]);
});
const selectedBlock = computed(() => {
    const selection = designer.selection;
    return selection?.kind === 'block' ? canvasBlockAt(blocks.value, selection.path) : null;
});
/** The place of the frame the selected block is inside. */
const parentPath = computed(() => selectedBlock.value?.path.slice(0, -1) ?? []);
const form = computed(() => designerFormFor(selectedBlock.value?.type ?? null));
const typeLabel = computed(() => {
    const block = selectedBlock.value;
    const type = block?.type;
    if (block && type === 'frame') return t('Designer.Frame.name', { n: frameNumber(blocks.value, block.path) });
    return type && form.value ? t(`Designer.Blocks.${type}.name`) : (type ?? t('Designer.unknown-type'));
});
const json = computed(() => JSON.stringify(selectedBlock.value?.raw, null, 4));

/** A form's new block replaces the stored one in the draft. */
function onUpdate(block: unknown) {
    const selection = designer.selection;
    if (selection?.kind === 'block') designer.updateBlock(selection.path, block);
}
</script>

<style scoped lang="scss">
.properties-drawer {
    background-color: var(--background);
    border-left: 1px solid var(--surface-border);
}

.properties-drawer__rule {
    border: 0;
    border-top: 1px solid var(--surface-border);
}

.properties-drawer__frame {
    background-color: var(--overlay);
}

.properties-drawer__summary {
    cursor: pointer;
}

.properties-drawer__json {
    font-family: monospace;
    background-color: var(--overlay);
}
</style>
