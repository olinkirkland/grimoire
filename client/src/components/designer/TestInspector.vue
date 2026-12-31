<template>
    <aside
        class="test-inspector flex flex-col gap-3 p-5 min-h-0 overflow-hidden"
        :aria-label="t('Designer.TestInspector.title')"
        data-test-inspector
    >
        <header class="flex items-center justify-between gap-3">
            <h3 class="small-heading">{{ t('Designer.TestInspector.title') }}</h3>
            <div class="flex items-center gap-1">
                <MiniButton :label="t('Designer.TestInspector.copy')" data-action="copy-test" @click="copy">
                    <i class="fas fa-copy" aria-hidden="true"></i>
                </MiniButton>
                <MiniButton
                    :label="t('Designer.TestInspector.reset')"
                    data-action="reset-test"
                    @click="designer.resetTest()"
                >
                    <i class="fas fa-eraser" aria-hidden="true"></i>
                </MiniButton>
            </div>
        </header>
        <p v-if="status" class="muted" role="status">{{ status }}</p>
        <JsonView class="grow" :data="designer.testFields" :label="t('Designer.TestInspector.root')" hide-root />
    </aside>
</template>

<script setup lang="ts">
import JsonView from '@/components/JsonView.vue';
import { useDesignerStore } from '@/store/designer-store';
import { copyText } from '@/utils/storage/file-util';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import MiniButton from '../ui/MiniButton.vue';

// Test mode's right rail, in the place of the properties drawer: the test character's answers as JSON, as they are
// now, under a toolbar with buttons that copy and clear them.
const { t } = useI18n();
const designer = useDesignerStore();
/** Says whether the last copy worked, until the answers change. */
const status = ref('');

watch(
    () => designer.testFields,
    () => (status.value = '')
);

async function copy() {
    const copied = await copyText(JSON.stringify(designer.testFields, null, 4));
    status.value = t(copied ? 'Designer.TestInspector.copied' : 'Designer.TestInspector.copy-failed');
}
</script>

<style scoped lang="scss">
.test-inspector {
    background-color: var(--background);
    border-left: 1px solid var(--surface-border);
}
</style>
