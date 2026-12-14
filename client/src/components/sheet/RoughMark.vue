<template>
    <svg
        ref="svg"
        class="rough-mark"
        :width="size"
        :height="size"
        :viewBox="`0 0 ${size} ${size}`"
        aria-hidden="true"
    ></svg>
</template>

<script setup lang="ts">
import rough from 'roughjs';
import type { Options } from 'roughjs/bin/core';
import { onMounted, ref, watch } from 'vue';

export type MarkShape = 'circle' | 'square' | 'diamond' | 'plus';

const props = withDefaults(
    defineProps<{
        shape?: MarkShape;
        /** Width and height in CSS px. */
        size?: number;
        /** Player's mark: a filled dot (circle) or filled box. */
        filled?: boolean;
        /** Player's "definitely not" mark: a slash through the outline. */
        slashed?: boolean;
        /** Ink color for the player's marks; the printed outline is always black (or gray when faded). */
        color?: string;
        /** Outline drawn in gray, for boxes unlocked later (e.g. growth). */
        faded?: boolean;
        /** Fixed roughjs seed so the same sheet renders the same strokes every time. */
        seed?: number;
    }>(),
    { shape: 'circle', size: 12, filled: false, slashed: false, color: '#000000', faded: false, seed: 1 }
);

const svg = ref<SVGSVGElement | null>(null);

function draw() {
    const el = svg.value;
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);

    const rc = rough.svg(el);
    const { size, seed, color } = props;
    const pad = 1.5;
    const inner = size - pad * 2;
    const mid = size / 2;
    const outline: Options = {
        stroke: props.faded ? '#b0b0b0' : '#111111',
        strokeWidth: 1.1,
        roughness: 0.35,
        bowing: 0.4,
        seed
    };
    const ink: Options = {
        stroke: color,
        fill: color,
        fillStyle: 'solid',
        strokeWidth: 1.4,
        roughness: 1,
        seed: seed + 7
    };

    const nodes: SVGGElement[] = [];
    if (props.shape === 'circle') nodes.push(rc.circle(mid, mid, inner, outline));
    if (props.shape === 'square' || props.shape === 'plus') nodes.push(rc.rectangle(pad, pad, inner, inner, outline));
    if (props.shape === 'diamond')
        nodes.push(
            rc.polygon(
                [
                    [mid, pad],
                    [size - pad, mid],
                    [mid, size - pad],
                    [pad, mid]
                ],
                outline
            )
        );
    if (props.shape === 'plus') {
        const arm = inner * 0.28;
        nodes.push(rc.line(mid - arm, mid, mid + arm, mid, outline));
        nodes.push(rc.line(mid, mid - arm, mid, mid + arm, outline));
    }

    if (props.filled) {
        const dot = inner * 0.72;
        if (props.shape === 'circle') nodes.push(rc.circle(mid, mid, dot, ink));
        else if (props.shape === 'diamond')
            nodes.push(
                rc.polygon(
                    [
                        [mid, mid - dot / 2],
                        [mid + dot / 2, mid],
                        [mid, mid + dot / 2],
                        [mid - dot / 2, mid]
                    ],
                    ink
                )
            );
        else nodes.push(rc.rectangle(mid - dot / 2, mid - dot / 2, dot, dot, ink));
    }

    if (props.slashed) nodes.push(rc.line(pad, size - pad, size - pad, pad, { ...ink, strokeWidth: 1.8 }));

    for (const node of nodes) el.appendChild(node);
}

onMounted(draw);
watch(props, draw);
</script>

<style scoped lang="scss">
.rough-mark {
    display: inline-block;
    flex-shrink: 0;
    overflow: visible;
    vertical-align: middle;
}
</style>
