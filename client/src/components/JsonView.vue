<template>
    <div class="json-view flex flex-col gap-3 min-h-0">
        <p v-if="status" class="muted" role="status">{{ status }}</p>
        <JsonTree class="json-view__tree grow p-2" :data="data" :label="label" @copy-path="copyPath" />
    </div>
</template>

<script setup lang="ts">
import JsonTree from '@/components/ui/JsonTree.vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Read-only JSON in a framed tree with a search box, for the JSON inspector (`~`) and the designer's Test mode. It
// copies a node's path to the clipboard and says so above the tree.
defineProps<{ data: unknown; label: string }>();
const { t } = useI18n();
const status = ref('');

async function copyPath(path: string) {
    try {
        await navigator.clipboard.writeText(path);
        status.value = t('Inspector.copied', { path });
    } catch {
        status.value = t('Inspector.copy-failed', { path });
    }
}
</script>

<style scoped lang="scss">
.json-view__tree {
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background-color: var(--surface);
}
</style>
