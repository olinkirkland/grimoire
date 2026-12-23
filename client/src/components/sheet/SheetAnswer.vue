<template>
    <p v-if="text" class="sheet-answer" data-answer>{{ text }}</p>
    <div v-else class="sheet-answer sheet-answer--blank" data-blank></div>
</template>

<script setup lang="ts">
import type { SheetContentOf } from '@/schema/sheet';
import { computed } from 'vue';
import { answerText, type SheetContext } from './sheet-context';

// One creation answer, as typed or by its option's name. Unanswered, a blank line to write on.
const props = defineProps<{ content: SheetContentOf<'answer'>; context: SheetContext }>();
const text = computed(() => answerText(props.context, props.content.bind));
</script>

<style scoped lang="scss">
.sheet-answer {
    // 11pt at the sheet's 8pt, and smaller when the box shrinks its text
    font-size: 1.375em;
    line-height: 1.3;
}

.sheet-answer--blank {
    height: 1.6em;
    border-bottom: 0.75pt solid var(--sheet-ink);
}
</style>
