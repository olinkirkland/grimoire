<template>
    <div
        class="input-group relative flex items-center gap-0 w-full"
        :class="{ 'is-append-slot-empty': isAppendSlotEmpty }"
    >
        <div
            class="prepend flex shrink-0 items-center px-5 mr-2.5 h-full gap-4"
            :class="{ 'is-prepend-slot-empty': isPrependSlotEmpty }"
        >
            <slot></slot>
        </div>
        <input
            class="block w-full overflow-hidden h-full pl-1.5"
            :value="modelValue"
            @input="onInput"
            @keydown.enter="onPressEnterKey"
            ref="input"
            v-bind="{ ...attrs, ...NO_AUTOFILL }"
            @focus="showClearButton = true"
            @blur="onBlur"
        />
        <button
            class="clear h-full"
            @mousedown="onClickClear"
            :class="{ show: showClearButton && modelValue.length > 0 }"
            tabindex="-1"
        >
            <i class="fas fa-times-circle"></i>
        </button>
        <div class="append relative -right-px">
            <slot name="append"></slot>
        </div>
    </div>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { computed, ref, useAttrs, useSlots } from 'vue';

defineProps<{
    modelValue: string;
}>();

const input = ref<HTMLInputElement | null>(null);

const showClearButton = ref(false);

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
}>();

const attrs = useAttrs();
const slots = useSlots();

function onBlur() {
    // Wait for the next frame to hide the clear button
    // This is a workaround for the issue where the button is hidden immediately after clicking it (iOS)
    requestAnimationFrame(() => {
        showClearButton.value = false;
    });
}

// Same check as legacy: a slot counts as empty when it renders nothing, or its first node has no children
const isPrependSlotEmpty = computed(() => {
    const firstChild = slots.default?.()[0];
    return !firstChild || firstChild.children?.length === 0;
});

const isAppendSlotEmpty = computed(() => (slots.append?.() ?? []).length === 0);

function onInput(event: Event) {
    const target = event.target as HTMLInputElement;
    emit('update:modelValue', target.value);
}

function onClickClear() {
    // Focus the input before clearing because on iOS the input will lose focus
    // and the cursor will be removed when the input is cleared
    emit('update:modelValue', '');
    requestAnimationFrame(() => {
        if (input.value) input.value.focus();
    });
}

function onPressEnterKey() {
    if (input.value) input.value.blur();
}
</script>

<style scoped lang="scss">
.input-group {
    border-radius: var(--radius);
    height: 3.2rem;
    min-height: 3.2rem;
    background-color: var(--input-fill);
    border: 1px solid var(--input-edge);
    outline: none;

    &:hover {
        border-color: var(--input-edge-hover);
    }

    &:focus-within {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.2rem;
        > .prepend * {
            color: var(--primary-dark);
        }
    }

    > .prepend {
        background-color: var(--surface);
        border-right: 1px solid var(--input-edge);
        white-space: nowrap;
        border-top-left-radius: var(--radius);
        border-bottom-left-radius: var(--radius);
    }

    // A button at the end takes the input's corners, whatever shape the theme gives buttons
    > .append {
        --button-radius: var(--radius);

        :deep(.btn:first-of-type > .btn__content) {
            border-top-left-radius: 0;
            border-bottom-left-radius: 0;
        }
    }

    .is-prepend-slot-empty {
        padding: 0;
        border: none;
        background: none;
    }

    > input {
        background-color: transparent;
        color: var(--primary);
        font-style: var(--input-font-style);

        &:focus {
            outline: none;
        }
        &::placeholder {
            opacity: var(--muted-opacity);
            font-style: italic;
            color: var(--text);
        }
    }

    > button.clear {
        background: transparent;
        border: none;
        color: var(--primary);
        cursor: pointer;
        font-size: 1.2rem;
        min-width: 3.2rem;
        width: 3.2rem;
        display: none;

        &.show {
            display: unset;
        }
    }
}
</style>
