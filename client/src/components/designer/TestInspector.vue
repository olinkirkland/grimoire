<template>
    <aside
        class="test-inspector flex flex-col gap-3 p-5 min-h-0 overflow-hidden"
        :aria-label="t('Designer.TestInspector.title')"
        data-test-inspector
    >
        <header class="flex items-center justify-between gap-3">
            <h3 class="small-heading">{{ t('Designer.TestInspector.title') }}</h3>
            <MiniButton
                v-tooltip="t('Designer.TestInspector.reset')"
                :aria-label="t('Designer.TestInspector.reset')"
                data-action="reset-test"
                @click="designer.resetTest()"
            >
                <i class="fas fa-eraser" aria-hidden="true"></i>
            </MiniButton>
        </header>
        <JsonView class="grow" :data="designer.testFields" :label="t('Designer.TestInspector.root')" />
    </aside>
</template>

<script setup lang="ts">
import JsonView from '@/components/JsonView.vue';
import Button from '@/components/ui/Button.vue';
import { vTooltip } from '@/directives/tooltip';
import { useDesignerStore } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';
import MiniButton from '../ui/MiniButton.vue';

// Test mode's right rail, in the place of the properties drawer: the test character's answers as JSON, as they are
// now, under a toolbar with a button that clears them.
const { t } = useI18n();
const designer = useDesignerStore();
</script>

<style scoped lang="scss">
.test-inspector {
    background-color: var(--background);
    border-left: 1px solid var(--surface-border);
}
</style>
