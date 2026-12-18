<template>
    <aside
        class="properties-drawer flex flex-col gap-5 p-5 overflow-y-auto"
        :aria-label="t('Designer.Drawer.label')"
        data-properties-drawer
    >
        <template v-if="designer.selection?.kind === 'settings'">
            <div class="flex items-center justify-between gap-3">
                <h3 class="properties-drawer__title">{{ t('Designer.Rail.settings') }}</h3>
                <CloseButton @click="designer.clearSelection()" />
            </div>
            <WorldSettingsForm />
        </template>
        <template v-else-if="selectedBlock">
            <div class="flex items-center justify-between gap-3">
                <h3 class="properties-drawer__title">{{ t('Designer.Drawer.block') }}</h3>
                <CloseButton @click="designer.clearSelection()" />
            </div>
            <p class="properties-drawer__type" data-block-type>
                {{ selectedBlock.type ?? t('Designer.unknown-type') }}
            </p>
            <!-- #64 fills `designerForms`; a type with a form gets it here instead of the JSON. -->
            <component :is="form" v-if="form" :block="selectedBlock.raw" @update="onUpdate" />
            <template v-else>
                <p class="properties-drawer__note">{{ t('Designer.Drawer.forms-later') }}</p>
                <pre class="properties-drawer__json p-3 overflow-auto" data-block-json>{{ json }}</pre>
            </template>
        </template>
        <p v-else class="properties-drawer__hint" data-drawer-hint>{{ t('Designer.Drawer.hint') }}</p>
    </aside>
</template>

<script setup lang="ts">
import { designerFormFor } from '@/components/blocks/designer';
import { useDesignerStore } from '@/store/designer-store';
import { canvasBlocks } from '@/utils/designer-canvas';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';
import WorldSettingsForm from './WorldSettingsForm.vue';

// The properties drawer: World Settings, or the selected block's designer form. Until #64 brings the forms,
// a block shows its type and its stored config as read-only JSON.
const { t } = useI18n();
const designer = useDesignerStore();

const selectedBlock = computed(() => {
    const selection = designer.selection;
    if (selection?.kind !== 'block' || !designer.draft || !designer.loaded) return null;
    return canvasBlocks(designer.draft, designer.loaded.world, designer.stepIndex)[selection.index] ?? null;
});
const form = computed(() => designerFormFor(selectedBlock.value?.type ?? null));
const json = computed(() => JSON.stringify(selectedBlock.value?.raw, null, 4));

/** The seam for #64: a form's new block replaces the stored one in the draft. */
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

.properties-drawer__json {
    font-family: monospace;
    font-size: 1.2rem;
    background-color: var(--overlay);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}
</style>
