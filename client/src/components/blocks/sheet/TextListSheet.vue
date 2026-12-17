<template>
    <div class="text-list-sheet">
        <SheetField v-for="(line, index) in lines" :key="index" :label="index === 0 ? label : ''" :value="line" />
    </div>
</template>

<script setup lang="ts">
import SheetField from '@/components/sheet/SheetField.vue';
import type { TextListBlock } from '@/blocks/text-list';
import { blockLabel, asStrings } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import type { SheetViewProps } from './types';

const props = defineProps<SheetViewProps<TextListBlock>>();
const label = computed(() => blockLabel(props.world, props.block));
// One line per slot, so unfilled slots stay blank to write in
const lines = computed(() => {
    const values = asStrings(props.fields[props.block.bind]);
    return Array.from({ length: Math.max(props.block.count, values.length) }, (_, i) => values[i] ?? '');
});
</script>
