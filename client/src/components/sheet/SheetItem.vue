<template>
    <ChosenTalents v-if="item === CHOSEN_TALENTS" :world="world" :fields="fields" />
    <component :is="view" v-else-if="block && view" :block="block" :world="world" :fields="fields" />
</template>

<script setup lang="ts">
import { sheetViews } from '@/components/blocks/sheet';
import type { FieldValue } from '@/schema/character';
import type { Block } from '@/blocks/registry';
import { CHOSEN_TALENTS, type SheetItem as SheetItemData, type World } from '@/schema/world';
import { findBlockByBind } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import ChosenTalents from './ChosenTalents.vue';

/** One entry of a region: `"chosen-talents"`, a bind path (shown through its block's view) or a sheet-only block. */
const props = defineProps<{
    item: SheetItemData | Block;
    world: World;
    fields: Readonly<Record<string, FieldValue>>;
}>();

const block = computed(() => (typeof props.item === 'string' ? findBlockByBind(props.world, props.item) : props.item));
const view = computed(() => (block.value ? sheetViews[block.value.type] : undefined));
</script>
