<template>
    <FieldShell :label="label" :label-for="inputId" :hint="hint" :hide-label="hideLabel">
        <div class="combo-box relative" data-combo-box @focusout="onFocusOut">
            <div class="combo-box__field flex flex-wrap items-center gap-1.5 px-1.5 py-0.5" @click="focusInput">
                <ChipList
                    :chips="chips"
                    :remove-label="removeLabel ?? ''"
                    :chip-action="chipAction"
                    @remove="remove"
                    @move="(from, to) => update(combo.moveValue(values, from, to))"
                    @select="emit('select', $event)"
                />
                <input
                    :id="inputId"
                    ref="input"
                    v-model="draft"
                    class="combo-box__input secondary flex-1 px-1"
                    role="combobox"
                    aria-autocomplete="list"
                    :aria-expanded="isOpen"
                    :aria-controls="listboxId"
                    :aria-activedescendant="activeId"
                    :placeholder="placeholder"
                    :data-field="name"
                    v-bind="NO_AUTOFILL"
                    @focus="open = true"
                    @input="onInput"
                    @keydown="onKeydown"
                />
            </div>
            <ul
                v-show="isOpen"
                :id="listboxId"
                ref="listbox"
                role="listbox"
                :aria-label="label"
                class="combo-box__listbox absolute z-50 overflow-auto py-1"
                data-combo-options
            >
                <!-- mousedown is stopped so the input keeps focus while an option is clicked -->
                <li
                    v-for="(option, index) in matches"
                    :id="optionId(index)"
                    :key="option.value"
                    role="option"
                    class="combo-box__option px-3 py-1.5"
                    :class="{ 'combo-box__option--active': index === active }"
                    :aria-selected="index === active"
                    :data-option="option.value"
                    @mousedown.prevent
                    @mouseenter="active = index"
                    @click="choose(option.value)"
                >
                    <code v-if="code">{{ option.label }}</code>
                    <template v-else>{{ option.label }}</template>
                </li>
            </ul>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import { useListbox } from '@/composables/use-listbox';
import { removeAt } from '@/utils/array';
import { stringsValue } from '@/utils/block-fields';
import * as combo from '@/utils/ui/combo-box';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { computed, ref, useId } from 'vue';
import ChipList from './ChipList.vue';
import FieldShell from './FieldShell.vue';

// A multi-value combobox: the chosen values are chips inside the field before the text cursor (× removes one,
// dragging reorders), and typing shows a listbox of the options not yet chosen that match. Arrows move
// through it, Enter or a click adds, Escape closes it, Backspace in an empty input removes the last chip. With
// `allowCustom`, Enter also adds typed text no option offers. Options may carry labels: chips and the listbox show
// labels, the emitted list holds values. With `chipAction`, a chip's name is a button that emits `select`. `code` shows
// the options as code, for ids such as binds.
const props = defineProps<{
    label: string;
    value: unknown;
    options: readonly (string | combo.ComboOption)[];
    allowCustom?: boolean;
    name?: string;
    hint?: string;
    placeholder?: string;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    code?: boolean;
    /** Names the chips' remove buttons; not needed where nothing stays chosen. */
    removeLabel?: string;
    chipAction?: string;
}>();
const emit = defineEmits<{ update: [values: string[]]; select: [value: string] }>();

const inputId = useId();
const listboxId = useId();
const input = ref<HTMLInputElement | null>(null);
const listbox = ref<HTMLElement | null>(null);
const draft = ref('');
const open = ref(false);

const allOptions = computed(() => combo.normalizeOptions(props.options));
const values = computed(() => stringsValue(props.value).filter(Boolean));
const chips = computed(() => values.value.map((value) => ({ value, label: combo.labelOf(value, allOptions.value) })));
const matches = computed(() => combo.matchingOptions(allOptions.value, values.value, draft.value));
const isOpen = computed(() => open.value && matches.value.length > 0);
const { active, activeId, optionId, onListboxKeydown } = useListbox({
    id: listboxId,
    listbox,
    isOpen,
    count: () => matches.value.length,
    step: combo.wrapIndex,
    pick: onEnter,
    close: () => (open.value = false)
});

/** With custom values a plain Enter adds what was typed, so nothing starts highlighted; otherwise the first match. */
function resetActive() {
    active.value = props.allowCustom ? -1 : 0;
}

function focusInput() {
    input.value?.focus();
}

function onInput() {
    open.value = true;
    resetActive();
}

function onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (!next || !(event.currentTarget as HTMLElement).contains(next)) open.value = false;
}

function update(next: string[]) {
    if (next.join('\u0000') !== values.value.join('\u0000')) emit('update', next);
}

function choose(value: string | null) {
    draft.value = '';
    update(combo.addValue(values.value, value));
    resetActive();
}

function remove(index: number) {
    update(removeAt(values.value, index));
    focusInput();
}

/** Enter adds the highlighted option, else what the typed text stands for. */
function onEnter(index: number) {
    const highlighted = isOpen.value && index >= 0 ? matches.value[index] : undefined;
    choose(highlighted ? highlighted.value : combo.valueForText(draft.value, allOptions.value, !!props.allowCustom));
}

function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Backspace') {
        if (!draft.value && values.value.length) update(removeAt(values.value, values.value.length - 1));
        return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        // The arrows also open the list, and never move the text cursor, even with nothing to highlight.
        event.preventDefault();
        open.value = true;
    }
    onListboxKeydown(event);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;
@use '@/assets/scss/focus-ring' as *;

.combo-box__field {
    @include designer-input;
    min-height: var(--control-height); // Grows as its chips wrap
    cursor: text;

    &:focus-within {
        @include focus-ring;
    }
}

.combo-box__input {
    min-width: 12rem;
    color: inherit;
    background: none;
    border: none;
    outline: none;
}

.combo-box__listbox {
    top: calc(100% + 0.4rem);
    left: 0;
    right: 0;
    @include designer-listbox;
}

.combo-box__option {
    @include designer-option;

    code {
        font-family: monospace;
        color: var(--primary-dark);
        overflow-wrap: anywhere;
    }
}
</style>
