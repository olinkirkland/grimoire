<template>
    <section
        class="sheet-box absolute overflow-hidden"
        :class="[
            `sheet-box--${box.style}`,
            { 'sheet-box--filled': box.fill, 'sheet-box--selectable': selectable, 'sheet-box--selected': selected }
        ]"
        :style="{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }"
        :data-sheet-box="box.content.kind"
        :data-sheet-box-selected="selected ? '' : undefined"
        :tabindex="selectable ? 0 : undefined"
        :role="selectable ? 'button' : undefined"
        :aria-pressed="selectable ? !!selected : undefined"
        :aria-label="selectable ? label : undefined"
        @click="onClick"
        @keydown="onKeydown"
    >
        <h2 v-if="box.title" class="sheet-box__title shrink-0">
            <RichText :text="box.title" tag="span" :variable="(path) => answerText(context, path)" empty="" />
        </h2>
        <div
            ref="body"
            class="sheet-box__body grow min-h-0 overflow-hidden"
            :style="{ fontSize: shownPt ? `${shownPt}pt` : undefined }"
            data-sheet-body
        >
            <div
                v-if="flows(box.content.kind)"
                class="overflow-hidden"
                :style="shownSlice ? { height: `${shownSlice.end - shownSlice.start}px` } : {}"
                data-sheet-fit
            >
                <div ref="content" :style="shownSlice ? { marginTop: `${-shownSlice.start}px` } : {}">
                    <component :is="views[box.content.kind]" :content="box.content" :context="context" />
                </div>
            </div>
            <!-- Fixed-size content fills the body itself (its lines and images are as tall as the body) -->
            <component :is="views[box.content.kind]" v-else :content="box.content" :context="context" />
        </div>
    </section>
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';
import { useSheetFit, type BoxFit } from '@/composables/use-sheet-fit';
import type { SheetBox, SheetContentKind } from '@/schema/sheet';
import { flows, type Slice } from '@/utils/sheet-fit';
import { computed, ref, type Component } from 'vue';
import { answerText, type SheetContext } from './sheet-context';
import SheetAnswer from './SheetAnswer.vue';
import SheetChoices from './SheetChoices.vue';
import SheetImage from './SheetImage.vue';
import SheetMarks from './SheetMarks.vue';
import SheetStats from './SheetStats.vue';
import SheetTalents from './SheetTalents.vue';
import SheetText from './SheetText.vue';
import SheetWriteIn from './SheetWriteIn.vue';

// One box of a page: its place, title, frame and fill, around the view of its content. Content too long for the box
// shrinks, then goes on extra pages (`fit` tells the sheet how; an extra page's box is `fixed` to its part of it).
const props = defineProps<{
    box: SheetBox;
    context: SheetContext;
    /** Height of the page in CSS px. */
    pageHeight: number;
    fixed?: { pt: number | null; slice: Slice };
    /** The Designer's editing: the box can be picked (by click, Enter or Space), and shows when it is. Off when printing. */
    selectable?: boolean;
    selected?: boolean;
    /** What a picked box is called to assistive technology. */
    label?: string;
}>();
const emit = defineEmits<{ fit: [fit: BoxFit]; select: [] }>();

function onClick(event: MouseEvent) {
    if (!props.selectable) return;
    // Not the page behind it: the box on top takes the click.
    event.stopPropagation();
    emit('select');
}

function onKeydown(event: KeyboardEvent) {
    if (!props.selectable || event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' '))
        return;
    event.preventDefault();
    emit('select');
}

const body = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const fitted = useSheetFit({
    box: () => props.box,
    pageHeight: () => props.pageHeight,
    watched: () => [props.box, props.context, props.pageHeight],
    body,
    content,
    enabled: () => !props.fixed,
    onFit: (fit) => emit('fit', fit)
});
const shownPt = computed(() => (props.fixed ? props.fixed.pt : fitted.pt.value));
const shownSlice = computed(() => (props.fixed ? props.fixed.slice : fitted.slice.value));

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

// Picking is drawn with outlines (they take no room, so nothing moves) kept inside the box (so the page edge
// doesn't clip them), as thick on screen at any scale: `--sheet-scale` is how far the page is shrunk. They are only
// there when the Designer makes the box selectable, so neither the sheet page nor print has them.
.sheet-box--selectable {
    --pick: calc(1px / var(--sheet-scale, 1));

    cursor: pointer;

    &:hover {
        outline: calc(2 * var(--pick)) solid var(--primary);
        outline-offset: calc(-2 * var(--pick));
    }

    &:focus-visible {
        outline: calc(3 * var(--pick)) solid var(--primary-dark);
        outline-offset: calc(-3 * var(--pick));
    }
}

// A light tint of the primary color over the box, to stand out from the black borders. It takes no clicks.
.sheet-box--selected,
.sheet-box--selected:hover {
    outline: calc(3 * var(--pick)) solid var(--primary);
    outline-offset: calc(-3 * var(--pick));
    // The picked box is dragged by hand (touch drags it too; the canvas scrolls from the rest of the page).
    cursor: move;
    touch-action: none;

    &::after {
        content: '';
        position: absolute;
        inset: 0;
        background-color: color-mix(in srgb, var(--primary) 18%, transparent);
        pointer-events: none;
    }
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
