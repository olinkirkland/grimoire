<template>
    <span
        ref="root"
        class="popover relative inline-flex"
        @mouseenter="onEnter"
        @mouseleave="onLeave"
        @click.capture="onAnchorClick"
    >
        <!-- The anchor: put one focusable control here and bind `attrs` on it (aria-expanded, aria-controls). -->
        <slot name="anchor" :attrs="anchorAttrs" :open="isOpen"></slot>
        <div
            v-if="isOpen && !narrow"
            :id="panelId"
            ref="panel"
            role="dialog"
            :aria-label="label"
            class="popover__panel absolute z-50"
            data-floating-panel
            :class="`popover__panel--${side}`"
            :style="panelStyle"
        >
            <slot></slot>
        </div>
        <Modal v-if="narrow" :open="isOpen" :title="label" @close="close">
            <div :id="panelId" class="popover__panel popover__panel--modal"><slot></slot></div>
        </Modal>
    </span>
</template>

<script setup lang="ts">
// A sectioned popover in the Ink style. Slots:
//   #anchor  the control that opens it; bind `attrs` from the slot props on that control. A click anywhere on the
//            anchor toggles the popover.
//   default  the content: put each section in its own <section>; sections are split by faint rules, and a last
//            <section class="facts"> sits on a light tint. <strong> is bronze-light, .title is bold and larger, .muted (and <dt>) is muted.
// Opens on click; with `hover` it also opens while the pointer is over it (for information only). Escape, a click
// outside and a second click on the anchor close it. It opens below the anchor, or above when there is no room.
// Under 768px the same content opens as a modal instead (`label` is its title).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { choosePlacement, horizontalOffsets, POPOVER_GAP, type PopoverSide } from '@/utils/popover-placement';
import Modal from './Modal.vue';

const props = defineProps<{ label: string; hover?: boolean; width?: string }>();

const panelId = useId();
const root = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const pinned = ref(false);
const hovered = ref(false);
const narrow = ref(false);
const side = ref<PopoverSide>('below');
const offsets = ref({ left: 0, notch: 0 });

const isOpen = computed(() => pinned.value || hovered.value);

const anchorAttrs = computed(() => ({
    'aria-expanded': isOpen.value,
    'aria-controls': panelId,
    'aria-haspopup': 'dialog' as const
}));

const panelStyle = computed(() => ({
    left: `${offsets.value.left}px`,
    width: props.width ?? '32rem',
    [side.value === 'below' ? 'top' : 'bottom']: `calc(100% + ${POPOVER_GAP}px)`,
    '--notch-x': `${offsets.value.notch}px`
}));

function close() {
    pinned.value = false;
    hovered.value = false;
}

function onAnchorClick(event: MouseEvent) {
    // Clicks inside the panel are not on the anchor.
    if (panel.value && event.target instanceof Node && panel.value.contains(event.target)) return;
    if (isOpen.value) close();
    else pinned.value = true;
}

function onEnter() {
    if (props.hover && !narrow.value) hovered.value = true;
}

function onLeave() {
    hovered.value = false;
}

async function place() {
    await nextTick();
    if (!root.value || !panel.value) return;
    const anchor = root.value.getBoundingClientRect();
    const box = panel.value.getBoundingClientRect();
    side.value = choosePlacement(anchor, box.height, window.innerHeight);
    offsets.value = horizontalOffsets(anchor, box.width, window.innerWidth);
}

function onDocumentClick(event: MouseEvent) {
    if (narrow.value || !root.value || !(event.target instanceof Node) || root.value.contains(event.target)) return;
    close();
}

function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') close();
}

let media: MediaQueryList | null = null;
function onMedia(event: { matches: boolean }) {
    narrow.value = event.matches;
    if (event.matches) hovered.value = false;
}

watch(isOpen, (open) => {
    const method = open ? 'addEventListener' : 'removeEventListener';
    document[method]('click', onDocumentClick as EventListener, true);
    document[method]('keydown', onKey as EventListener);
    if (open) place();
});

onMounted(() => {
    media = window.matchMedia?.('(max-width: 767px)') ?? null;
    if (media) {
        onMedia(media);
        media.addEventListener('change', onMedia);
    }
});

onBeforeUnmount(() => {
    media?.removeEventListener('change', onMedia);
    document.removeEventListener('click', onDocumentClick as EventListener, true);
    document.removeEventListener('keydown', onKey as EventListener);
});
</script>

<style scoped lang="scss">
.popover__panel {
    max-width: calc(100vw - 1.6rem);
    background-color: var(--ink);
    color: var(--background);
    border: 1px solid #000;
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);
    font-size: 1.4rem;
    text-align: left;

    // The notch: a rotated square sharing the panel's fill and border.
    &::before {
        content: '';
        position: absolute;
        left: calc(var(--notch-x, 50%) - 0.6rem);
        width: 1.2rem;
        height: 1.2rem;
        transform: rotate(45deg);
        background: inherit;
        border: inherit;
    }

    &--below::before {
        top: -0.7rem;
        border-right: none;
        border-bottom: none;
    }

    &--above::before {
        bottom: -0.7rem;
        border-left: none;
        border-top: none;
    }

    // Slides in a few px from its side (the #87 transition).
    &--below {
        animation: popover-in-below 0.2s ease-out;
    }

    &--above {
        animation: popover-in-above 0.2s ease-out;
    }

    @media (prefers-reduced-motion: reduce) {
        &--below,
        &--above {
            animation: none;
        }
    }

    :deep(section) {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        padding: 1.2rem 1.6rem;
    }

    :deep(section + section) {
        border-top: 1px solid rgba(237, 234, 227, 0.15);
    }

    :deep(section.facts) {
        background: rgba(237, 234, 227, 0.06);
        border-radius: 0 0 var(--radius) var(--radius);
    }

    :deep(.title) {
        font-weight: bold;
        font-size: 1.6rem;
    }

    :deep(h1),
    :deep(h2),
    :deep(h3),
    :deep(h4),
    :deep(h5),
    :deep(h6),
    :deep(p),
    :deep(li),
    :deep(dd),
    :deep(em) {
        color: var(--background);
    }

    :deep(i),
    :deep(.fas),
    :deep(svg) {
        color: var(--background);
    }

    :deep(a) {
        color: var(--secondary-light);
    }

    :deep(strong) {
        color: var(--secondary-light);
    }

    :deep(.muted),
    :deep(dt) {
        color: var(--surface-dark);
    }
}

// In the modal on mobile: the same sections, no notch, no frame.
.popover__panel--modal {
    width: 100%;
    animation: none;
    box-shadow: none;

    &::before {
        display: none;
    }
}

@keyframes popover-in-below {
    0% {
        transform: translateY(-5px);
        opacity: 0;
    }
    100% {
        transform: translateY(0);
        opacity: 1;
    }
}

@keyframes popover-in-above {
    0% {
        transform: translateY(5px);
        opacity: 0;
    }
    100% {
        transform: translateY(0);
        opacity: 1;
    }
}
</style>
