<template>
    <SheetField
        :label="block.label"
        :value="typeof fields[block.bind] === 'string' ? String(fields[block.bind]) : ''"
    />
</template>

<script setup lang="ts">
import SheetField from '@/components/sheet/SheetField.vue';
import type { TextFieldBlock } from '@/blocks/text-field';
import type { SheetViewProps } from './types';

defineProps<SheetViewProps<TextFieldBlock>>();
</script>
