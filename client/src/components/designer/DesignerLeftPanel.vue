<template>
    <nav class="left-panel flex flex-col overflow-hidden" :aria-label="t('Designer.Panel.label')" data-step-rail>
        <div class="p-3">
            <ButtonBar full-width data-panel-modes>
                <Button
                    v-for="mode in MODES"
                    :key="mode"
                    :pressed="designer.panel === mode"
                    :aria-pressed="designer.panel === mode"
                    :data-panel="mode"
                    @click="designer.setPanel(mode)"
                >
                    <i :class="ICONS[mode]" aria-hidden="true"></i>
                    <span>{{ t(`Designer.Panel.${mode}`) }}</span>
                </Button>
            </ButtonBar>
        </div>
        <StepRail v-if="designer.panel === 'steps'" />
        <DataPanel v-else />
    </nav>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import { useDesignerStore, type DesignerPanel } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';
import DataPanel from './DataPanel.vue';
import StepRail from './StepRail.vue';

// The designer's left panel: Steps / Data at the top, then the steps (with talent pages) or the world's paths,
// talents and tables. Each list scrolls between its fixed head and its Add button pinned at the bottom.
const { t } = useI18n();
const designer = useDesignerStore();

const MODES: DesignerPanel[] = ['steps', 'data'];
const ICONS: Record<DesignerPanel, string> = { steps: 'fas fa-list-ol', data: 'fas fa-database' };
</script>

<style scoped lang="scss">
.left-panel {
    background-color: var(--background);
    border-right: 1px solid var(--surface-border);
}
</style>
