<template>
    <p class="text-sheet">
        <strong v-if="block.title">{{ block.title }}: </strong><SheetText :text="block.body" />
    </p>
</template>

<script setup lang="ts">
import SheetText from '@/components/sheet/SheetText.vue';
import type { TextBlock } from '@/blocks/text';
import type { SheetViewProps } from './types';

defineProps<SheetViewProps<TextBlock>>();
</script>

<style scoped lang="scss">
.text-sheet {
    font-size: 11px;
    line-height: 1.35;
}
</style>
