<template>
    <div class="json-view flex flex-col min-h-0">
        <JsonTree class="json-view__tree grow p-2" :data="data" :label="label" :hide-root="hideRoot" />
    </div>
</template>

<script setup lang="ts">
import JsonTree from '@/components/ui/JsonTree.vue';

// Read-only JSON in a framed tree with a search box, for the JSON inspector (`~`) and the designer's Test mode.
defineProps<{ data: unknown; label: string; hideRoot?: boolean }>();
</script>

<style scoped lang="scss">
.json-view__tree {
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background-color: var(--surface);
}
</style>
