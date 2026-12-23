<template>
    <section
        class="sheet-box absolute overflow-hidden"
        :class="[`sheet-box--${box.style}`, { 'sheet-box--filled': box.fill }]"
        :style="{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }"
        :data-sheet-box="box.content.kind"
    >
        <h2 v-if="box.title" class="sheet-box__title shrink-0">
            <RichText :text="box.title" tag="span" :variable="(path) => answerText(context, path)" empty="" />
        </h2>
        <div class="sheet-box__body grow min-h-0 overflow-hidden" data-sheet-body>
            <component :is="views[box.content.kind]" :content="box.content" :context="context" />
        </div>
    </section>
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';
import type { SheetBox, SheetContentKind } from '@/schema/sheet';
import type { Component } from 'vue';
import { answerText, type SheetContext } from './sheet-context';
import SheetAnswer from './SheetAnswer.vue';
import SheetChoices from './SheetChoices.vue';
import SheetImage from './SheetImage.vue';
import SheetMarks from './SheetMarks.vue';
import SheetStats from './SheetStats.vue';
import SheetTalents from './SheetTalents.vue';
import SheetText from './SheetText.vue';
import SheetWriteIn from './SheetWriteIn.vue';

// One box of a page: its place, title, frame and fill, around the view of its content. What doesn't fit is cut off.
defineProps<{ box: SheetBox; context: SheetContext }>();

/** The view of each kind of content. Each takes `content` and `context`. */
const views: Record<SheetContentKind, Component> = {
    text: SheetText,
    answer: SheetAnswer,
    'write-in': SheetWriteIn,
    choices: SheetChoices,
    stats: SheetStats,
    marks: SheetMarks,
    talents: SheetTalents,
    image: SheetImage
};

/** Rounded, since `0.07 * 100` isn't exactly 7. */
function percent(fraction: number): string {
    return `${Number((fraction * 100).toFixed(3))}%`;
}
</script>

<style scoped lang="scss">
.sheet-box {
    display: flex;
    flex-direction: column;
    gap: 0;
}

.sheet-box--bar,
.sheet-box--outlined {
    border: 1pt solid var(--sheet-ink);
    border-radius: 3pt;

    .sheet-box__body {
        padding: 4pt 5pt;
    }
}

.sheet-box--filled {
    background-color: var(--sheet-fill);

    &.sheet-box--plain {
        padding: 4pt 5pt;
    }
}

.sheet-box__title {
    width: 100%;
    font-family: var(--title);
    font-size: 11pt;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: 0.03em;
    color: var(--text);
    filter: none;
}

.sheet-box--outlined .sheet-box__title {
    padding: 3pt 5pt 0;
}

.sheet-box--plain .sheet-box__title {
    padding-bottom: 2pt;
}

.sheet-box--bar .sheet-box__title {
    --text: var(--sheet-paper);

    padding: 2pt 5pt;
    background-color: var(--sheet-ink);
}
</style>
