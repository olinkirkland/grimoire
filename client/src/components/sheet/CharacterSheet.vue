<template>
    <div ref="root" class="w-full min-w-0 flex flex-col items-center gap-6" data-sheet>
        <SheetPaper
            v-for="(page, index) in world.sheet?.pages ?? []"
            :key="index"
            :page="page"
            :context="context"
            :available="available"
        />
    </div>
</template>

<script setup lang="ts">
import { useElementWidth } from '@/composables/use-element-width';
import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';
import { computed, ref } from 'vue';
import { sheetContext } from './sheet-context';
import SheetPaper from './SheetPaper.vue';

// A system's printed sheet, filled in from a character's answers; without `fields`, a blank sheet. The fonts are
// those of the theme around it, the colors always black on white.
const props = defineProps<{ world: World; fields?: Readonly<Record<string, FieldValue>> }>();

const context = computed(() => sheetContext(props.world, props.fields));
const root = ref<HTMLElement | null>(null);
const available = useElementWidth(root);
</script>
