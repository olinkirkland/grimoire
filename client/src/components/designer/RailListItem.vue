<template>
    <li
        class="rail-item flex items-center"
        :class="{ 'rail-item--current': current, 'rail-item--indent px-5': indent }"
    >
        <button
            class="rail-item__select flex items-center gap-2 grow min-w-0 px-3 py-2"
            :class="{ 'rail-item__select--handled': handle }"
            :aria-current="current ? ariaCurrent : undefined"
            :aria-label="ariaLabel"
            :data-action="selectAction"
            @click="emit('select')"
        >
            <slot name="icon"></slot>
            <span class="rail-item__label grow">{{ label }}</span>
            <slot name="end"></slot>
        </button>
        <span
            v-if="handle"
            class="rail-item__handle flex items-center justify-center px-5"
            :title="handleLabel"
            data-drag-handle
        >
            <i class="fas fa-ellipsis-v" aria-hidden="true"></i>
        </span>
    </li>
</template>

<script setup lang="ts">
// One row of the designer's left panel, shared by steps, talent pages and data items: a single rounded shape
// (olive when current) with a full-bleed select button. With `handle` (steps) a ⋮ grip on its left drags it to a
// new place; the list does the dragging (`use-sortable`).
withDefaults(
    defineProps<{
        label: string;
        current: boolean;
        handle?: boolean;
        handleLabel?: string;
        indent?: boolean;
        ariaCurrent?: 'step' | 'page' | 'true';
        ariaLabel?: string;
        selectAction: string;
    }>(),
    { ariaCurrent: 'step', ariaLabel: undefined, handleLabel: undefined }
);
const emit = defineEmits<{ select: [] }>();
</script>

<style scoped lang="scss">
.rail-item {
    border-radius: var(--radius);
    border: 1px solid transparent;
    color: var(--surface-dark);

    &:hover {
        background-color: var(--overlay);
    }
}

.rail-item--indent::before {
    content: '\00B7\00B7';
    letter-spacing: 3px;
    margin-right: -3px;
    line-height: 1;
    flex-shrink: 0;
    opacity: 50%;
}

.rail-item--current {
    background-color: var(--primary-light);
    border-color: var(--primary);
    color: var(--primary-dark);

    &:hover {
        background-color: var(--primary-light);
    }
}

.rail-item__handle {
    color: inherit;
    touch-action: none;

    i {
        color: inherit;
    }
}

.rail-item__select {
    text-align: left;
    color: inherit;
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
