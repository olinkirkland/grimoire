<template>
    <div
        ref="tooltip"
        class="tooltip relative w-max flex flex-col items-stretch! gap-0! overflow-hidden"
        :style="{ left: x, top: y }"
        :class="`tooltip--${position}`"
    >
        <div
            class="tooltip__content flex flex-col items-stretch! gap-0! w-max py-3 px-5 flex-1 max-w-full overflow-x-hidden overflow-y-auto"
        >
            <slot name="content"></slot>
        </div>
        <div class="tooltip__background absolute -z-1 top-0 left-0 w-full h-full"></div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{
    target: HTMLElement;
    position?: 'top' | 'bottom' | 'left' | 'right';
    offset?: number;
}>();

const tooltip = ref<HTMLElement | null>(null);

const offset = computed(() => {
    return props.offset || 7;
});

const tooltipWidth = computed(() => {
    if (tooltip.value) return Math.round(tooltip.value.getBoundingClientRect().width);
    return 0;
});

const tooltipHeight = computed(() => {
    if (tooltip.value) return Math.round(tooltip.value.getBoundingClientRect().height);
    return 0;
});

const x = computed(() => {
    // Use target's x position to set the tooltip's x position
    let tooltipX = Math.round(props.target.getBoundingClientRect().x);
    tooltipX += props.target.getBoundingClientRect().width / 2;
    switch (props.position) {
        case 'left':
            tooltipX -= tooltipWidth.value + props.target.getBoundingClientRect().width / 2 + offset.value;
            break;
        case 'right':
            tooltipX += props.target.getBoundingClientRect().width / 2 + offset.value;
            break;
        default:
            tooltipX -= tooltipWidth.value / 2;
    }
    return tooltipX + 'px';
});

const y = computed(() => {
    // Use target's y position to set the tooltip's y position
    let tooltipY = Math.round(props.target.getBoundingClientRect().y);
    tooltipY += props.target.getBoundingClientRect().height / 2;
    switch (props.position) {
        case 'top':
            tooltipY -= tooltipHeight.value + props.target.getBoundingClientRect().height / 2 + offset.value;
            break;
        case 'bottom':
            tooltipY += props.target.getBoundingClientRect().height / 2 + offset.value;
            break;
        default:
            tooltipY -= tooltipHeight.value / 2;
    }
    return tooltipY + 'px';
});
</script>

<style lang="scss" scoped>
.tooltip {
    color: var(--surface);
    box-shadow: var(--shadow-sm);
    border-radius: 5px;

    * {
        color: var(--surface);
    }

    .tooltip__background {
        background-color: rgba(0, 0, 0, 0.8);
        opacity: 0.9;
    }
}

.tooltip {
    &--top::before {
        width: 100%;
        height: 2rem;
        transform: translateY(-100%);
    }

    &--right::before {
        width: 4rem;
        height: 100%;
    }

    &--bottom::before {
        width: 100%;
        height: 2rem;
        transform: translateY(-100%);
    }

    &--left::before {
        width: 4rem;
        height: 100%;
    }
}

:deep(.tooltip__content > *) {
    width: 100%;
}
</style>
