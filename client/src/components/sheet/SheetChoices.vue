<template>
    <ul class="sheet-choices grid" :style="layout">
        <li
            v-for="choice in choices"
            :key="choice.id"
            class="relative flex items-center gap-1 min-w-0"
            :data-choice="choice.state"
            data-sheet-item
        >
            <Bubble :state="BUBBLES[choice.state]" :size="12" color="#000000" />
            <span>{{ choice.label }}</span>
            <span v-if="choice.state !== 'open'" class="sr-only">{{ t(`Sheet.${choice.state}`) }}</span>
        </li>
    </ul>
</template>

<script setup lang="ts">
import Bubble, { type BubbleState } from '@/components/ui/Bubble.vue';
import type { SheetContentOf } from '@/schema/sheet';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { sheetChoices, type ChoiceState, type SheetContext } from './sheet-context';

// Every option of a choice with a circle: filled when picked, crossed when rejected. Options run down each column.
const props = defineProps<{ content: SheetContentOf<'choices'>; context: SheetContext }>();
const { t } = useI18n();

const BUBBLES: Record<ChoiceState, BubbleState> = { open: 'empty', picked: 'filled', rejected: 'marked' };

const choices = computed(() => sheetChoices(props.context, props.content.bind));

const layout = computed(() => {
    const columns = props.content.columns ?? 1;
    return {
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${Math.max(1, Math.ceil(choices.value.length / columns))}, auto)`
    };
});
</script>

<style scoped lang="scss">
.sheet-choices {
    grid-auto-flow: column;
    gap: 2pt 6pt;
}
</style>
