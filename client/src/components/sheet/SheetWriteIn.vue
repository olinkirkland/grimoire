<template>
    <div class="sheet-write-in h-full flex flex-col" data-write-in>
        <div v-for="line in content.lines ?? 0" :key="line" class="sheet-write-in__line grow" data-line></div>
    </div>
</template>

<script setup lang="ts">
import type { SheetContentOf } from '@/schema/sheet';
import type { SheetContext } from './sheet-context';

// Room for pencil: ruled lines spread over the box, or an empty area. White, so it stands out in a gray box.
defineProps<{ content: SheetContentOf<'write-in'>; context: SheetContext }>();
</script>

<style scoped lang="scss">
.sheet-write-in {
    padding: 0 4pt;
    border-radius: 2pt;
    background-color: var(--sheet-paper);
}

.sheet-write-in__line:not(:last-child) {
    border-bottom: 0.75pt solid var(--sheet-rule);
}
</style>
