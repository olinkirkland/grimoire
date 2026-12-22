<template>
    <Teleport to="body">
        <div
            v-if="anchor && text"
            :id="id"
            ref="panel"
            role="tooltip"
            class="tooltip fixed px-3 py-1.5"
            :class="[`tooltip--${side}`, { 'tooltip--multiline': multiline }]"
            :style="style"
            :data-theme="theme"
            data-tooltip-panel
        >
            {{ text }}
        </div>
    </Teleport>
</template>

<script setup lang="ts">
// A one-line hint in the Popover's Ink look (dark fill, notch toward the control). Presentational: `anchor` is the
// control it points at and `text` what it says; the v-tooltip directive (directives/tooltip.ts) decides when.
// It is teleported to the body, so it shows Grimwild Light unless the anchor's page has a theme that needs its own
// tooltips (`tooltipTheme`). It opens below the anchor, or above when there is no room, and stays inside the viewport.
import { ref, watch, nextTick, computed } from 'vue';
import { choosePlacement, horizontalOffsets, POPOVER_GAP, type PopoverSide } from '@/utils/popover-placement';
import { tooltipTheme } from '@/utils/theme';

const props = defineProps<{ id: string; text: string; anchor: HTMLElement | null }>();

const panel = ref<HTMLElement | null>(null);
const side = ref<PopoverSide>('below');
const position = ref({ left: 0, top: 0, notch: 0 });
const placed = ref(false);
const multiline = ref(false);
const theme = computed(() => tooltipTheme(props.anchor));

const style = computed(() => ({
    left: `${position.value.left}px`,
    top: `${position.value.top}px`,
    '--notch-x': `${position.value.notch}px`,
    visibility: placed.value ? undefined : ('hidden' as const)
}));

async function place() {
    placed.value = false;
    multiline.value = props.text.includes('\n');
    await nextTick();
    if (!props.anchor || !panel.value) return;
    if (!multiline.value) {
        // A long single line that wraps reads better left-aligned too
        const css = getComputedStyle(panel.value);
        const oneLine = parseFloat(css.lineHeight) + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
        if (panel.value.getBoundingClientRect().height > oneLine * 1.5) {
            multiline.value = true;
            await nextTick();
        }
    }
    const anchor = props.anchor.getBoundingClientRect();
    const box = panel.value.getBoundingClientRect();
    side.value = choosePlacement(anchor, box.height, window.innerHeight);
    const { left, notch } = horizontalOffsets(anchor, box.width, window.innerWidth);
    const top = side.value === 'below' ? anchor.bottom + POPOVER_GAP : anchor.top - POPOVER_GAP - box.height;
    position.value = { left: anchor.left + left, top: Math.max(0, top), notch };
    placed.value = true;
}

watch(
    () => [props.anchor, props.text] as const,
    ([anchor, text]) => {
        if (anchor && text) place();
    }
);
</script>

<style scoped lang="scss">
.tooltip {
    white-space: pre-line;
    z-index: 1000;
    max-width: min(32rem, calc(100vw - 1.6rem));
    background-color: var(--ink);
    color: var(--background);
    border: 1px solid #000;
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);
    font-size: 1.3rem;
    line-height: 1.4;
    text-align: center;
    pointer-events: none;

    &--multiline {
        text-align: left;
    }

    // The notch: a rotated square sharing the fill and border, as on the Popover.
    &::before {
        content: '';
        position: absolute;
        left: calc(var(--notch-x, 50%) - 0.5rem);
        width: 1rem;
        height: 1rem;
        transform: rotate(45deg);
        background: inherit;
        border: inherit;
    }

    &--below::before {
        top: -0.6rem;
        border-right: none;
        border-bottom: none;
    }

    &--above::before {
        bottom: -0.6rem;
        border-left: none;
        border-top: none;
    }

    &--below {
        animation: tooltip-in 0.15s ease-out;
    }

    &--above {
        animation: tooltip-in 0.15s ease-out;
    }

    @media (prefers-reduced-motion: reduce) {
        &--below,
        &--above {
            animation: none;
        }
    }
}

@keyframes tooltip-in {
    0% {
        opacity: 0;
    }
    100% {
        opacity: 1;
    }
}
</style>
