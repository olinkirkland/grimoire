<template>
    <SheetField :label="label" :value="names" />
</template>

<script setup lang="ts">
import SheetField from '@/components/sheet/SheetField.vue';
import type { TalentPickerBlock } from '@/blocks/talent-picker';
import { asStrings } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import type { SheetViewProps } from './types';

const props = defineProps<SheetViewProps<TalentPickerBlock>>();
const label = computed(() => props.block.label ?? '');
const names = computed(() =>
    asStrings(props.fields[props.block.bind]).map(
        (id) => props.world.talents.find((talent) => talent.id === id)?.name ?? id
    )
);
</script>
