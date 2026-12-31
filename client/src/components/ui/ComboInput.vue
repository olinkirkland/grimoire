<template>
    <!-- The list hangs from this box, so it is as wide as the whole field. -->
    <div class="relative" data-combo-input @focusout="open = false">
        <FieldShell :label="label" :label-for="inputId" inline>
            <div class="flex items-center">
                <input
                    :id="inputId"
                    class="combo-input grow px-2.5"
                    role="combobox"
                    aria-autocomplete="list"
                    :aria-expanded="isOpen"
                    :aria-controls="listboxId"
                    :aria-activedescendant="activeId"
                    :value="value"
                    :placeholder="placeholder"
                    :data-field="name"
                    v-bind="NO_AUTOFILL"
                    @focus="show"
                    @click="show"
                    @input="onInput"
                    @keydown="onKeydown"
                />
                <slot name="end"></slot>
            </div>
        </FieldShell>
        <ul
            v-show="isOpen"
            :id="listboxId"
            ref="listbox"
            role="listbox"
            :aria-label="label"
            class="combo-input__listbox absolute z-50 overflow-auto py-1"
            data-combo-options
        >
            <!-- mousedown is stopped so the input keeps focus while an option is clicked -->
            <li
                v-for="(option, index) in matches"
                :id="optionId(index)"
                :key="option"
                role="option"
                class="combo-input__option px-3 py-1.5"
                :class="{ 'combo-input__option--active': index === active }"
                :aria-selected="index === active"
                :data-option="option"
                @mousedown.prevent
                @mouseenter="active = index"
                @click="pick(index)"
            >
                <code>{{ option }}</code>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import { useListbox } from '@/composables/use-listbox';
import { matchingOptions, normalizeOptions, wrapIndex } from '@/utils/ui/combo-box';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { computed, ref, useId } from 'vue';
import FieldShell from './FieldShell.vue';

// A text field that suggests codes, such as binds: its text is the value, and a listbox shows the options that contain
// it. The arrows move through the options, and Enter or a click fills one in; any other text is fine too. Escape closes
// the list. Enter with nothing highlighted is left to the form around the field. The `end` slot sits at the end of the
// input. (For several values, shown as chips, use ComboBox.)
const props = defineProps<{
    label: string;
    value: string;
    options: readonly string[];
    name?: string;
    placeholder?: string;
}>();
const emit = defineEmits<{ update: [value: string] }>();

const inputId = useId();
const listboxId = useId();
const listbox = ref<HTMLElement | null>(null);
const open = ref(false);

const matches = computed(() =>
    matchingOptions(normalizeOptions(props.options), [], props.value).map((option) => option.value)
);
/** Closed when there is nothing left to suggest: no match, or only the text itself. */
const isOpen = computed(() => open.value && matches.value.some((option) => option !== props.value.trim()));
const { active, activeId, optionId, onListboxKeydown } = useListbox({
    id: listboxId,
    listbox,
    isOpen,
    count: () => matches.value.length,
    step: wrapIndex,
    pick,
    close: () => (open.value = false),
    scroll: { block: 'nearest' }
});

function show() {
    if (open.value) return;
    open.value = true;
    active.value = -1;
}

function onInput(event: Event) {
    open.value = true;
    active.value = -1;
    emit('update', (event.target as HTMLInputElement).value);
}

function pick(index: number) {
    open.value = false;
    emit('update', matches.value[index]);
}

function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !activeId.value) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        // The arrows also open the list, and never move the text cursor, even with nothing to highlight.
        event.preventDefault();
        show();
    }
    onListboxKeydown(event);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.combo-input {
    @include designer-input;
    height: var(--control-height);
}

.combo-input__listbox {
    top: calc(100% + 0.4rem);
    left: 0;
    right: 0;
    @include designer-listbox;
}

.combo-input__option {
    @include designer-option;

    code {
        font-family: monospace;
        color: var(--primary-dark);
        overflow-wrap: anywhere;
    }
}
</style>
