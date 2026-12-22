<template>
    <FieldShell :label="label" :label-for="inputId" :optional="optional" :hint="hint">
        <div class="combo-box relative" data-combo-box @focusout="onFocusOut">
            <div class="combo-box__field flex flex-wrap items-center gap-1.5 px-1.5 py-1.5" @click="focusInput">
                <ul v-if="chips.length" ref="chipList" class="flex flex-wrap items-center gap-1.5" data-chips>
                    <li
                        v-for="(chip, index) in chips"
                        :key="chip.value"
                        class="combo-box__chip inline-flex items-center gap-1 py-1 pl-3 pr-1.5"
                        data-chip-row
                        :data-chip="chip.value"
                        @keydown.alt.left.prevent="moveByKey(index, -1)"
                        @keydown.alt.right.prevent="moveByKey(index, 1)"
                    >
                        <button
                            v-if="chipAction"
                            type="button"
                            class="combo-box__chip-name"
                            :aria-label="`${chipAction}: ${chip.label}`"
                            data-chip-name
                            @click.stop="emit('select', chip.value)"
                        >
                            {{ chip.label }}
                        </button>
                        <span v-else class="combo-box__chip-name" data-chip-name>{{ chip.label }}</span>
                        <button
                            type="button"
                            class="combo-box__remove inline-flex items-center justify-center"
                            :aria-label="`${removeLabel} ${chip.label}`"
                            :data-remove="chip.value"
                            @click.stop="remove(index)"
                        >
                            <i class="fas fa-times"></i>
                        </button>
                    </li>
                </ul>
                <input
                    :id="inputId"
                    ref="input"
                    v-model="draft"
                    class="combo-box__input flex-1 px-1 py-1"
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
                    {{ option.label }}
                </li>
            </ul>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import { useSortableList } from '@/components/designer/use-sortable';
import { stringsValue } from '@/utils/block-fields';
import * as combo from '@/utils/combo-box';
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { computed, nextTick, ref, useId } from 'vue';
import FieldShell from './FieldShell.vue';

// A multi-value combobox: the chosen values are chips inside the field before the text cursor (× removes one,
// dragging or Alt+←/→ reorders), and typing shows a listbox of the options not yet chosen that match. Arrows move
// through it, Enter or a click adds, Escape closes it, Backspace in an empty input removes the last chip. With
// `allowCustom`, Enter also adds typed text no option offers. Options may carry labels: chips and the listbox show
// labels, the emitted list holds values. With `chipAction`, a chip's name is a button that emits `select`.
const props = defineProps<{
    label: string;
    value: unknown;
    options: readonly (string | combo.ComboOption)[];
    allowCustom?: boolean;
    name?: string;
    optional?: boolean;
    hint?: string;
    placeholder?: string;
    removeLabel: string;
    chipAction?: string;
}>();
const emit = defineEmits<{ update: [values: string[]]; select: [value: string] }>();

const inputId = useId();
const listboxId = useId();
const input = ref<HTMLInputElement | null>(null);
const listbox = ref<HTMLElement | null>(null);
const chipList = ref<HTMLElement | null>(null);
const draft = ref('');
const open = ref(false);
/** The highlighted option's place in `matches`; -1 for none. */
const active = ref(-1);

const allOptions = computed(() => combo.normalizeOptions(props.options));
const values = computed(() => stringsValue(props.value).filter(Boolean));
const chips = computed(() => values.value.map((value) => ({ value, label: combo.labelOf(value, allOptions.value) })));
const matches = computed(() => combo.matchingOptions(allOptions.value, values.value, draft.value));
const isOpen = computed(() => open.value && matches.value.length > 0);
const activeId = computed(() => (isOpen.value && active.value >= 0 ? optionId(active.value) : undefined));

function optionId(index: number): string {
    return `${listboxId}-${index}`;
}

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
    update(combo.removeAt(values.value, index));
    focusInput();
}

function moveHighlight(step: number) {
    open.value = true;
    const count = matches.value.length;
    if (!count) return;
    active.value = active.value < 0 ? (step > 0 ? 0 : count - 1) : (active.value + step + count) % count;
    void nextTick(() => listbox.value?.querySelector(`#${CSS.escape(optionId(active.value))}`)?.scrollIntoView?.());
}

function onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
        event.preventDefault();
        const highlighted = isOpen.value && active.value >= 0 ? matches.value[active.value] : undefined;
        choose(
            highlighted ? highlighted.value : combo.valueForText(draft.value, allOptions.value, !!props.allowCustom)
        );
    } else if (event.key === 'Escape' && isOpen.value) {
        event.preventDefault();
        event.stopPropagation();
        open.value = false;
    } else if (event.key === 'Backspace' && !draft.value && values.value.length) {
        update(combo.removeAt(values.value, values.value.length - 1));
    }
}

/** Moves the chip at `index` one place left or right, keeping focus on the same control of that chip. */
function moveByKey(index: number, step: number) {
    const to = index + step;
    if (to < 0 || to >= values.value.length) return;
    const focused = document.activeElement?.hasAttribute('data-remove') ? '[data-remove]' : '[data-chip-name]';
    const value = values.value[index];
    update(combo.moveValue(values.value, index, to));
    void nextTick(() =>
        chipList.value?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(value)}"] ${focused}`)?.focus()
    );
}

useSortableList(chipList, {
    rowAttribute: 'data-chip-row',
    onReorder: (from, to) => update(combo.moveValue(values.value, from, to))
});
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.combo-box__field {
    @include designer-input;
    cursor: text;

    &:focus-within {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.combo-box__chip {
    font-size: 1.4rem;
    white-space: nowrap;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--primary) 12%, transparent);
    cursor: grab;

    // While dragged, the chip itself marks where it will land (the list's default drop line is for vertical rows).
    &.sortable-drop {
        height: auto;
        min-height: 0;
        margin: 0;
        padding: 0.25rem 0.375rem 0.25rem 0.75rem;
        border: none;
        outline: 2px dashed var(--primary);
        background-color: transparent;

        > * {
            visibility: hidden;
            height: auto;
        }
    }
}

.combo-box__chip-name {
    color: inherit;
}

button.combo-box__chip-name {
    cursor: pointer;
}

.combo-box__remove {
    width: 1.8rem;
    height: 1.8rem;
    font-size: 1.1rem;
    color: var(--surface-dark);
    border-radius: 999px;
    cursor: pointer;

    &:hover {
        background-color: color-mix(in srgb, var(--primary) 15%, transparent);
    }
}

.combo-box__input {
    min-width: 12rem;
    font: inherit;
    font-size: 1.4rem;
    color: inherit;
    background: none;
    border: none;
    outline: none;
}

.combo-box__listbox {
    top: calc(100% + 0.4rem);
    left: 0;
    right: 0;
    max-height: 24rem;
    background-color: var(--background);
    border: 1px solid var(--surface-dark);
    border-radius: var(--radius);
    box-shadow: var(--shadow-md);
}

.combo-box__option {
    font-size: 1.4rem;
    cursor: pointer;

    &--active {
        background-color: color-mix(in srgb, var(--primary) 12%, transparent);
    }
}
</style>
