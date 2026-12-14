<template>
    <div
        class="input-group relative flex items-center! gap-0! w-full"
        :class="{ 'is-append-slot-empty': isAppendSlotEmpty }"
    >
        <div
            class="prepend flex shrink-0 gap-4 items-center! px-5 mr-2.5 h-full"
            :class="{ 'is-prepend-slot-empty': isPrependSlotEmpty }"
        >
            <slot></slot>
        </div>
        <input
            v-bind="attrs"
            class="block w-full overflow-hidden h-full pl-1.5"
            :value="modelValue"
            @input="onInput"
            @keydown.enter="onPressEnterKey"
            ref="input"
            autocomplete="off"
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
import { computed, defineEmits, defineProps, ref, useAttrs, useSlots } from 'vue';

const props = defineProps<{
    modelValue: string;
}>();

const input = ref<HTMLInputElement | null>(null);

const showClearButton = ref(false);

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
}>();

const attrs: Record<string, unknown> = useAttrs();
const slots: Record<string, unknown> = useSlots();

function onBlur() {
    // Wait for the next frame to hide the clear button
    // This is a workaround for the issue where the button is hidden immediately after clicking it (iOS)
    requestAnimationFrame(() => {
        showClearButton.value = false;
    });
}

const isPrependSlotEmpty = computed(() => {
    //@ts-ignore
    const defaultSlot = slots.default?.();
    const children = defaultSlot?.filter((v: any) => v.type !== Comment && v.type !== Text) ?? [];
    if (children.length === 0) return true;
    const firstChild = children[0];
    return firstChild?.children?.length === 0;
});

const isAppendSlotEmpty = computed(() => {
    //@ts-ignore
    const appendSlot = slots.append?.();
    const children = appendSlot?.filter((v: any) => v.type !== Comment && v.type !== Text) ?? [];
    return children.length === 0;
});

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
    border-radius: 5px;
    height: 3.2rem;
    min-height: 3.2rem;
    background-color: var(--background);
    border: 1px solid var(--surface-alt);
    outline: none;

    &:focus-within {
        outline: 2px solid var(--primary-alt);
        outline-offset: 0.2rem;
        > .prepend * {
            color: var(--primary-alt);
        }
    }

    > .prepend {
        background-color: var(--surface);
        border-right: 1px solid var(--surface-alt);
        white-space: nowrap;
        border-top-left-radius: 5px;
        border-bottom-left-radius: 5px;
    }

    > .append {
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

        &:focus {
            outline: none;
        }
        &::placeholder {
            opacity: 0.5;
            font-style: italic;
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
