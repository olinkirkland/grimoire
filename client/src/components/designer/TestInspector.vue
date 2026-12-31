<template>
    <aside
        class="test-inspector flex flex-col gap-3 p-5 min-h-0 overflow-hidden"
        :aria-label="t('Designer.TestInspector.title')"
        data-test-inspector
    >
        <header class="flex items-center justify-between gap-3">
            <h3 class="small-heading">{{ t('Designer.TestInspector.title') }}</h3>
            <div class="flex items-center gap-1">
                <MiniButton
                    :label="t(copied ? 'Designer.TestInspector.copied' : 'Designer.TestInspector.copy')"
                    data-action="copy-test"
                    @click="copy"
                >
                    <i class="fas" :class="copied ? 'fa-check' : 'fa-copy'" aria-hidden="true"></i>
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
        <p v-if="copyFailed" class="muted" role="alert">{{ t('Designer.TestInspector.copy-failed') }}</p>
        <p v-if="designer.testSaveFailed" class="muted" role="alert" data-test-save-failed>
            {{ t('Designer.TestInspector.save-failed') }}
        </p>
        <JsonView class="grow" :data="designer.testFields" :label="t('Designer.TestInspector.root')" hide-root />
    </aside>
</template>

<script setup lang="ts">
import JsonView from '@/components/JsonView.vue';
import { useDesignerStore } from '@/store/designer-store';
import { copyText } from '@/utils/storage/file-util';
import { onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import MiniButton from '../ui/MiniButton.vue';

// Test mode's right rail, in the place of the properties drawer: the test character's answers as JSON, as they are
// now, under a toolbar with buttons that copy and clear them.
const { t } = useI18n();
const designer = useDesignerStore();
/** How long the copy button shows a checkmark after a copy, in ms. */
const COPIED_MS = 2000;
const copied = ref(false);
/** The last copy failed; cleared when the answers change. */
const copyFailed = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;

watch(
    () => designer.testFields,
    () => (copyFailed.value = false)
);

async function copy() {
    const worked = await copyText(JSON.stringify(designer.testFields, null, 4));
    clearTimeout(copiedTimer);
    copied.value = worked;
    copyFailed.value = !worked;
    if (worked) copiedTimer = setTimeout(() => (copied.value = false), COPIED_MS);
}

onUnmounted(() => clearTimeout(copiedTimer));
</script>

<style scoped lang="scss">
.test-inspector {
    background-color: var(--background);
    border-left: 1px solid var(--surface-border);
}
</style>
