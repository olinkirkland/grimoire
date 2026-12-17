<template>
    <SheetField :label="label" :value="names" />
</template>

<script setup lang="ts">
import SheetField from '@/components/sheet/SheetField.vue';
import type { ChoiceBlock } from '@/blocks/choice';
import { asStrings, blockLabel, optionLabel } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import type { SheetViewProps } from './types';

const props = defineProps<SheetViewProps<ChoiceBlock>>();
const label = computed(() => blockLabel(props.world, props.block));
const names = computed(() =>
    asStrings(props.fields[props.block.bind]).map((id) => optionLabel(props.world, props.block.source, id))
);
</script>
