<template>
    <section
        class="card-deck relative w-full"
        :aria-label="t('HomeDeck.label')"
        @keydown="onKeydown"
        @focusin="onFocusIn"
    >
        <ul
            class="stage relative w-full"
            @wheel="onWheel"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerEnd"
            @pointercancel="onPointerEnd"
            @click.capture="onStageClick"
        >
            <li
                v-for="(summary, i) in summaries"
                :key="summary.id"
                class="slot absolute"
                :class="{ 'slot--center': i === index, 'slot--hidden': Math.abs(i - index) > VISIBLE }"
                :style="slotStyle(i)"
                :inert="Math.abs(i - index) > VISIBLE"
                :data-offset="i - index"
                @click.capture="onCardClick($event, i)"
            >
                <CharacterCard :summary="summary" @open="emit('open', $event)" />
            </li>
        </ul>
        <nav v-if="summaries.length > 1" class="pager">
            <Button
                class="pager__button pager__button--previous"
                square
                :disabled="index === 0"
                :aria-label="t('HomeDeck.previous')"
                @click="move(-1)"
            >
                <i class="fas fa-chevron-left"></i>
            </Button>
            <Button
                class="pager__button pager__button--next"
                square
                :disabled="index === summaries.length - 1"
                :aria-label="t('HomeDeck.next')"
                @click="move(1)"
            >
                <i class="fas fa-chevron-right"></i>
            </Button>
        </nav>
    </section>
</template>

<script setup lang="ts">
import type { CharacterSummary } from '@/utils/character-summary';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import CharacterCard from './CharacterCard.vue';

const props = defineProps<{ summaries: CharacterSummary[] }>();
const emit = defineEmits<{ open: [id: string] }>();
const { t } = useI18n();

// Neighbours fanned out on each side; further cards wait invisibly behind the outer ones.
const VISIBLE = 2;
const DRAG_START = 6; // px before a press counts as a drag
const DRAG_STEP = 70; // px of drag per card
const WHEEL_COOLDOWN = 250; // ms; one wheel flick moves one card

const index = ref(0);

function setIndex(next: number) {
    index.value = Math.min(Math.max(next, 0), props.summaries.length - 1);
}
function move(by: number) {
    setIndex(index.value + by);
}
watch(
    () => props.summaries.length,
    () => setIndex(index.value)
);

function slotStyle(i: number) {
    const offset = Math.max(-VISIBLE - 1, Math.min(VISIBLE + 1, i - index.value));
    return { '--offset': offset, '--abs': Math.abs(offset), zIndex: 10 - Math.abs(offset) };
}

function onKeydown(event: KeyboardEvent) {
    const by = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!by) return;
    event.preventDefault();
    move(by);
}

// Tabbing onto a side card centres it. A mouse press also focuses, but then the click does the centring.
function onFocusIn(event: FocusEvent) {
    const target = event.target as Element;
    const slot = target.closest('.slot');
    if (!slot) return;
    let keyboard = false;
    try {
        keyboard = target.matches(':focus-visible');
    } catch {
        keyboard = false;
    }
    if (!keyboard) return;
    const i = Array.from(slot.parentElement?.children ?? []).indexOf(slot);
    if (i >= 0) setIndex(i);
}

let lastWheel = 0;
function onWheel(event: WheelEvent) {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const by = delta > 0 ? 1 : delta < 0 ? -1 : 0;
    const target = index.value + by;
    // At either end the wheel falls through, so the page can still scroll.
    if (!by || target < 0 || target >= props.summaries.length) return;
    event.preventDefault();
    const now = Date.now();
    if (now - lastWheel < WHEEL_COOLDOWN) return;
    lastWheel = now;
    setIndex(target);
}

// Dragging: every DRAG_STEP px of travel moves one card. A drag swallows the click that ends it.
let pressX: number | null = null;
let dragging = false;
let swallowClick = false;

function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pressX = event.clientX;
    dragging = false;
    swallowClick = false;
}
function onPointerMove(event: PointerEvent) {
    if (pressX === null) return;
    const dx = event.clientX - pressX;
    if (!dragging) {
        if (Math.abs(dx) < DRAG_START) return;
        dragging = true;
        swallowClick = true;
        try {
            (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
        } catch {
            // The pointer is already gone; the drag simply carries on without capture.
        }
    }
    // Dragging right pulls earlier cards in, like moving the cards themselves.
    if (Math.abs(dx) >= DRAG_STEP) {
        move(dx > 0 ? -1 : 1);
        pressX = event.clientX;
    }
}
function onPointerEnd() {
    pressX = null;
    dragging = false;
    // The click, if any, follows right after; clear the flag in case none comes.
    if (swallowClick) setTimeout(() => (swallowClick = false), 0);
}
function onStageClick(event: MouseEvent) {
    if (!swallowClick) return;
    swallowClick = false;
    event.stopPropagation();
    event.preventDefault();
}
// A side card is centred by a click; only the centred card opens.
function onCardClick(event: MouseEvent, i: number) {
    if (swallowClick || i === index.value) return;
    event.stopPropagation();
    event.preventDefault();
    setIndex(i);
}
</script>

<style scoped lang="scss">
.stage {
    --step: 14.5rem;
    height: 35rem;
    list-style: none;
    touch-action: pan-y;
    user-select: none;
    // Clip far cards at the edges, but leave room so shadows and tilted corners aren't cut.
    overflow: clip;
    overflow-clip-margin: 4rem;
}

.slot {
    top: 4rem;
    left: 50%;
    width: 22rem;
    height: 27rem;
    transform: translateX(calc(-50% + var(--offset) * var(--step))) translateY(calc(var(--abs) * 1.2rem))
        rotate(calc(var(--offset) * 3deg));
    transition:
        transform 0.35s ease-in-out,
        opacity 0.35s ease-in-out;

    &--hidden {
        opacity: 0;
        pointer-events: none;
    }

    > :deep(.character-card) {
        height: 100%;
    }

    &--center > :deep(.character-card) {
        border-color: var(--primary-dark);
        box-shadow: var(--shadow-md);
    }
}

// The chevrons sit over the tilted neighbours, level with the middle of the centred card.
.pager__button {
    position: absolute;
    top: 17.5rem; // slot top (4rem) + half the card height
    z-index: 20;
    transform: translate(-50%, -50%);

    &--previous {
        left: calc(50% - var(--pager-step));
    }

    &--next {
        left: calc(50% + var(--pager-step));
    }
}

.card-deck {
    --pager-step: 14.5rem;
}

@media (max-width: 767.98px) {
    .stage {
        --step: 9rem;
    }

    .card-deck {
        --pager-step: 9rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .slot {
        transition: none;
    }
}
</style>
