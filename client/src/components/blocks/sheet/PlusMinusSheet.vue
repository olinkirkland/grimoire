<template>
    <div class="plus-minus-sheet">
        <SheetField :label="plusLabel" :value="names(value?.plus)" />
        <SheetField :label="minusLabel" :value="names(value?.minus)" />
    </div>
</template>

<script setup lang="ts">
import SheetField from '@/components/sheet/SheetField.vue';
import type { PlusMinusBlock } from '@/blocks/plus-minus';
import { asStrings, blockLabel, optionLabel } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import type { SheetViewProps } from './types';

const props = defineProps<SheetViewProps<PlusMinusBlock>>();
const value = computed(() => {
    const raw: unknown = props.fields[props.block.bind];
    return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
        ? (raw as { plus?: unknown; minus?: unknown })
        : undefined;
});
const base = computed(() => blockLabel(props.world, props.block));
const plusLabel = computed(() => props.block.plusLabel ?? `${base.value} +`);
const minusLabel = computed(() => props.block.minusLabel ?? `${base.value} −`);
const names = (ids: unknown) => asStrings(ids).map((id) => optionLabel(props.world, props.block.source, id));
</script>
