<template>
    <FieldShell :label="label" :label-id="labelId" :optional="optional" :hint="hint" :hide-label="hideLabel">
        <button
            :id="id"
            ref="trigger"
            type="button"
            role="combobox"
            class="select-input flex items-center gap-2 py-2 pl-2 pr-3"
            :class="{ 'select-input--open': isOpen }"
            aria-haspopup="listbox"
            :aria-expanded="isOpen"
            :aria-controls="listboxId"
            :aria-activedescendant="activeId"
            :aria-labelledby="`${labelId} ${valueId}`"
            :disabled="disabled"
            :data-field="name"
            :data-value="current"
            @click="toggle"
            @keydown="onKeydown"
            @keyup.space.prevent
            @blur="close"
        >
            <span :id="valueId" class="select-input__value grow min-w-0">{{ currentLabel }}</span>
            <i class="select-input__chevron fas fa-chevron-down shrink-0" aria-hidden="true"></i>
        </button>
        <Teleport to="body">
            <!-- mousedown is stopped so the trigger keeps focus (and the highlight) while an option is clicked -->
            <ul
                v-if="isOpen"
                :id="listboxId"
                ref="listbox"
                role="listbox"
                :aria-labelledby="labelId"
                class="select-input__listbox fixed overflow-auto py-1"
                :style="listboxStyle"
                :data-theme="theme"
                data-select-options
                data-floating-panel
                @mousedown.prevent
            >
                <li
                    v-for="(entry, index) in entries"
                    :id="optionId(index)"
                    :key="`${index}-${entry.value}`"
                    role="option"
                    class="select-input__option flex items-center gap-2 px-3 py-1.5"
                    :class="{
                        'select-input__option--active': index === active,
                        'select-input__option--current': entry.value === current
                    }"
                    :aria-selected="index === active"
                    :data-option="entry.value"
                    @mouseenter="active = index"
                    @click="pick(index)"
                >
                    <span class="grow min-w-0">{{ entry.label }}</span>
                    <i v-if="entry.value === current" class="fas fa-check shrink-0" aria-hidden="true"></i>
                </li>
            </ul>
        </Teleport>
    </FieldShell>
</template>

<script setup lang="ts">
import { textValue } from '@/utils/block-fields';
import * as listboxUtil from '@/utils/select-listbox';
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import FieldShell from './FieldShell.vue';

export interface SelectOption {
    value: string;
    label: string;
}

// A choice from a fixed list (an enum of the schema): a button showing the chosen label and a chevron (down when
// closed, up when open) that opens a listbox of the options. The listbox is teleported to the body with fixed
// coordinates, so scrolling drawers don't clip it; it opens below, or above when there's no room. Keys follow the
// select-only combobox pattern: Enter, Space, Alt+↓ and ↑/↓ open it; ↑/↓, Home, End and typed letters move;
// Enter or Space picks; Escape and Tab close. Focus stays on the button. A stored value that isn't one of the
// options is still shown, marked, so the form doesn't hide it; an optional field can be set back to none (the key
// is removed).
const props = defineProps<{
    label: string;
    value: unknown;
    options: SelectOption[];
    name?: string;
    optional?: boolean;
    hint?: string;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    disabled?: boolean;
}>();
const emit = defineEmits<{ update: [value: string | undefined] }>();
const { t } = useI18n();
const id = useId();
const labelId = `${id}-label`;
const valueId = `${id}-value`;
const listboxId = `${id}-listbox`;

const trigger = ref<HTMLButtonElement | null>(null);
const listbox = ref<HTMLElement | null>(null);
const open = ref(false);
/** The highlighted entry's place in `entries`; -1 for none. */
const active = ref(-1);
const position = ref<listboxUtil.ListboxPosition | null>(null);
/** The theme around the trigger, carried onto the teleported listbox so it keeps the page's colors. */
const theme = ref<string | undefined>();

const current = computed(() => textValue(props.value));
const entries = computed(() =>
    listboxUtil.listboxEntries(props.options, current.value, !!props.optional, t('Designer.Field.none'), (value) =>
        t('Designer.Field.unknown-value', { value })
    )
);
const currentLabel = computed(() => entries.value.find((entry) => entry.value === current.value)?.label ?? '');
const isOpen = computed(() => open.value && !props.disabled);
const activeId = computed(() => (isOpen.value && active.value >= 0 ? optionId(active.value) : undefined));
const listboxStyle = computed(() => {
    const place = position.value;
    if (!place) return { visibility: 'hidden' as const };
    return {
        left: `${place.left}px`,
        width: `${place.width}px`,
        ...(place.top !== undefined ? { top: `${place.top}px` } : { bottom: `${place.bottom}px` })
    };
});

function optionId(index: number): string {
    return `${listboxId}-${index}`;
}

function show(highlight?: number) {
    if (props.disabled) return;
    theme.value = trigger.value?.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined;
    active.value = highlight ?? entries.value.findIndex((entry) => entry.value === current.value);
    open.value = true;
}

function close() {
    open.value = false;
    position.value = null;
    typed = '';
}

function toggle() {
    if (isOpen.value) close();
    else show();
}

function pick(index: number) {
    const entry = entries.value[index];
    close();
    trigger.value?.focus();
    if (!entry || entry.value === current.value) return;
    emit('update', entry.value === '' ? undefined : entry.value);
}

function highlight(index: number) {
    active.value = index;
    void nextTick(() =>
        listbox.value?.querySelector(`#${CSS.escape(optionId(index))}`)?.scrollIntoView?.({ block: 'nearest' })
    );
}

let typed = '';
let typedTimer: ReturnType<typeof setTimeout> | undefined;

function typeahead(char: string) {
    typed += char;
    clearTimeout(typedTimer);
    typedTimer = setTimeout(() => (typed = ''), 500);
    const index = listboxUtil.typeaheadIndex(entries.value, typed, active.value);
    if (!isOpen.value) show(index >= 0 ? index : undefined);
    else if (index >= 0) highlight(index);
}

function onKeydown(event: KeyboardEvent) {
    const { key } = event;
    if (!isOpen.value) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'].includes(key)) {
            event.preventDefault();
            const start = key === 'Home' || key === 'End' ? listboxUtil.stepIndex(-1, key, entries.value.length) : null;
            show(start ?? undefined);
        } else if (listboxUtil.isTypeaheadKey(event)) {
            event.preventDefault();
            typeahead(key);
        }
        return;
    }
    if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
    } else if (key === 'Tab') {
        close();
    } else if (key === 'Enter' || (key === ' ' && !typed) || (key === 'ArrowUp' && event.altKey)) {
        event.preventDefault();
        pick(active.value);
    } else if (listboxUtil.isTypeaheadKey(event)) {
        event.preventDefault();
        typeahead(key);
    } else {
        const next = listboxUtil.stepIndex(active.value, key, entries.value.length);
        if (next === null) return;
        event.preventDefault();
        highlight(next);
    }
}

async function place() {
    await nextTick();
    if (!trigger.value || !listbox.value) return;
    position.value = listboxUtil.placeListbox(trigger.value.getBoundingClientRect(), listbox.value.offsetHeight, {
        width: window.innerWidth,
        height: window.innerHeight
    });
    if (active.value >= 0) highlight(active.value);
}

function onDocumentPointer(event: Event) {
    const target = event.target instanceof Node ? event.target : null;
    if (target && (trigger.value?.contains(target) || listbox.value?.contains(target))) return;
    close();
}

function listen(on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('pointerdown', onDocumentPointer, true);
    window[method]('scroll', place, true);
    window[method]('resize', place);
}

watch(isOpen, (now) => {
    listen(now);
    if (now) void place();
});

onBeforeUnmount(() => {
    listen(false);
    clearTimeout(typedTimer);
});
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.select-input {
    @include designer-input;
    width: 100%;
    text-align: left;
    cursor: pointer;

    &:disabled {
        cursor: default;
        opacity: 0.6;
    }
}

.select-input__value {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.select-input__chevron {
    font-size: 1rem;
    color: var(--primary);
    transition: transform 0.15s ease;

    .select-input--open & {
        transform: rotate(180deg);
    }
}

.select-input__listbox {
    @include designer-listbox;
    z-index: 900;
    font-family: var(--body);
    color: var(--primary);
}

.select-input__option {
    @include designer-option;

    &--current {
        font-weight: bold;
    }

    i {
        font-size: 1rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .select-input__chevron {
        transition: none;
    }
}
</style>
