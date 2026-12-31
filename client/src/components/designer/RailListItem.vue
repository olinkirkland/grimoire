<template>
    <li
        class="rail-item flex items-center"
        :class="{
            'rail-item--current': current,
            'rail-item--indent px-5': indent,
            'rail-item--compact': compact,
            'drag-host': handle,
            'hover-fill': !current
        }"
    >
        <button
            class="rail-item__select flex items-center gap-2 grow min-w-0 px-3"
            :class="[compact ? 'self-stretch' : 'py-2', { 'rail-item__select--handled': handle }]"
            :aria-current="current ? ariaCurrent : undefined"
            :aria-label="ariaLabel"
            :data-action="selectAction"
            @click="emit('select')"
        >
            <slot name="icon"></slot>
            <span class="rail-item__label grow">{{ label }}</span>
            <slot name="end"></slot>
        </button>
        <DragHandle v-if="handle" class="rail-item__handle px-5" />
    </li>
</template>

<script setup lang="ts">
// One row of the designer's left panel, shared by steps, talent pages and data items (`indent` adds dot leaders, for a row under another): a single rounded shape
// (olive when current) with a full-bleed select button. With `handle` (steps) a grip, shown on hover, drags it to a
// new place; the list does the dragging (`use-sortable`).
import DragHandle from '@/components/ui/DragHandle.vue';

withDefaults(
    defineProps<{
        label: string;
        current: boolean;
        handle?: boolean;
        indent?: boolean;
        /** As high as a button (Data Tree rows). */
        compact?: boolean;
        ariaCurrent?: 'step' | 'page' | 'true';
        ariaLabel?: string;
        selectAction: string;
    }>(),
    { ariaCurrent: 'step', ariaLabel: undefined }
);
const emit = defineEmits<{ select: [] }>();
</script>

<style scoped lang="scss">
.rail-item {
    border-radius: var(--radius);
    border: 1px solid transparent;
    color: var(--surface-dark);
}

.rail-item--compact {
    min-height: var(--control-height);
}

.rail-item--indent::before {
    content: '\00B7\00B7';
    letter-spacing: 3px;
    margin-right: -3px;
    line-height: 1;
    flex-shrink: 0;
    color: color-mix(in srgb, currentColor 50%, transparent); // half as strong as the text
}

.rail-item--current {
    background-color: var(--primary-light);
    border-color: var(--primary);
    color: var(--primary-dark);
}

.rail-item__handle {
    align-self: stretch;
    color: inherit;
    touch-action: none;
}

.rail-item__select {
    text-align: left;
    color: var(--text);
    background: transparent;
    border-radius: var(--radius);
    overflow: hidden;
}

.rail-item__label {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}

.rail-item--current .rail-item__label {
    white-space: normal;
    overflow-wrap: anywhere;
}
</style>
