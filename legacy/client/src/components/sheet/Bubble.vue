<template>
    <span
        class="bubble"
        :class="[`bubble--${shape}`, `bubble--${state}`, { 'bubble--faded': faded }]"
        :style="{ '--bubble-size': `${size}px`, '--bubble-ink': color }"
        aria-hidden="true"
    >
        <span class="bubble__shape"></span>
    </span>
</template>

<script setup lang="ts">
export type BubbleShape = 'round' | 'square' | 'diamond';
export type BubbleState = 'empty' | 'filled' | 'marked';

// A printed tick box: one geometric outline, heavier along the bottom (and right) edge like an inked stamp.
// Filled is a solid shape; marked is an X inside it.
withDefaults(
    defineProps<{
        shape?: BubbleShape;
        state?: BubbleState;
        /** Width and height of the box the shape sits in, in CSS px (96 per inch). */
        size?: number;
        /** Ink for the filled shape and the X: the player's sheet color. The outline always prints black. */
        color?: string;
        /** Gray outline, for boxes unlocked later (e.g. growth). */
        faded?: boolean;
    }>(),
    { shape: 'round', state: 'empty', size: 12, color: '#111111', faded: false }
);
</script>

<style scoped lang="scss">
.bubble {
    --bubble-line: #111111;

    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--bubble-size);
    height: var(--bubble-size);
    vertical-align: middle;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
}

.bubble--faded {
    --bubble-line: #b0b0b0;
}

.bubble__shape {
    position: relative;
    box-sizing: border-box;
    flex-shrink: 0;
    background-color: white;
    border: 1px solid var(--bubble-line);
    border-bottom-width: 2px;
}

// Round: a ring with a thin white gap inside, so a filled bubble reads as a dot in its ring
.bubble--round .bubble__shape {
    width: calc(var(--bubble-size) * 0.86);
    height: calc(var(--bubble-size) * 0.86);
    padding: max(1px, calc(var(--bubble-size) * 0.08));
    border-radius: 50%;
    background-clip: content-box;
}

.bubble--square .bubble__shape {
    width: calc(var(--bubble-size) * 0.82);
    height: calc(var(--bubble-size) * 0.82);
    border-right-width: 2px;
    border-radius: 2px;
}

// Turned 45°: the heavy bottom and right edges end up along the bottom, like the round one
.bubble--diamond .bubble__shape {
    width: calc(var(--bubble-size) * 0.64);
    height: calc(var(--bubble-size) * 0.64);
    border-right-width: 2px;
    border-radius: 2px;
    transform: rotate(45deg);
}

.bubble--filled .bubble__shape {
    background-color: var(--bubble-ink);
}

// Marked: two strokes crossing in the middle
.bubble--marked .bubble__shape::before,
.bubble--marked .bubble__shape::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 100%;
    height: clamp(1.5px, calc(var(--bubble-size) * 0.12), 3px);
    background-color: var(--bubble-ink);
    border-radius: 1px;
    transform: translate(-50%, -50%) rotate(45deg);
}

.bubble--marked .bubble__shape::after {
    transform: translate(-50%, -50%) rotate(-45deg);
}

.bubble--round.bubble--marked .bubble__shape::before,
.bubble--round.bubble--marked .bubble__shape::after {
    width: 85%;
}

// The diamond is already turned 45°: strokes along its own axes show as an X
.bubble--diamond.bubble--marked .bubble__shape::before {
    width: 75%;
    transform: translate(-50%, -50%);
}

.bubble--diamond.bubble--marked .bubble__shape::after {
    width: 75%;
    transform: translate(-50%, -50%) rotate(90deg);
}
</style>
