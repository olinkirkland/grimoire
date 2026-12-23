<template>
    <div class="ref-select flex flex-col gap-1.5">
        <select
            :id="id"
            ref="select"
            class="ref-select__select px-2 py-2"
            :value="typing ? OTHER : current"
            :aria-label="ariaLabel"
            :aria-describedby="describedBy"
            :disabled="disabled"
            :data-field="name"
            @change="onSelect"
        >
            <option v-if="placeholder && current === '' && !typing" value="" disabled>{{ placeholder }}</option>
            <option v-if="!noNone && !placeholder && (optional || (current === '' && !typing))" value="">
                {{ t('Designer.Field.none') }}
            </option>
            <option v-for="option in options" :key="option" :value="option">{{ option }}</option>
            <option :value="OTHER">{{ t('Designer.Field.other') }}</option>
        </select>
        <Teleport :to="otherTo ?? 'body'" :disabled="!otherTo" defer>
            <input
                v-if="typing"
                class="ref-select__input px-2.5 py-2"
                :value="current"
                :aria-label="t('Designer.Field.other-value')"
                :disabled="disabled"
                :placeholder="t('Designer.Field.other-placeholder')"
                :data-field-other="name"
                v-bind="NO_AUTOFILL"
                @input="onType"
            />
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { textValue } from '@/utils/block-fields';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

// A reference to another part of the world (a list, a bind, a source): a select of what the draft offers, and
// "Other…" for a free-text value, so an unfinished world (a list not written yet) can still be edited. A stored
// value the draft doesn't offer opens the free-text input. Emptied, an optional reference emits `undefined`.
const props = defineProps<{
    value: unknown;
    options: readonly string[];
    id?: string;
    name?: string;
    optional?: boolean;
    ariaLabel?: string;
    /** Id of the element that describes the select (the field's "optional"). */
    describedBy?: string;
    /** A CSS selector of the element the "Other…" input is drawn into, so it can sit outside a field's frame. */
    otherTo?: string;
    /** Greys the select out (and its free-text input). */
    disabled?: boolean;
    /** Leaves out the "(none)" entry: a value is picked, or the field is left off elsewhere. */
    noNone?: boolean;
    /** Shown as a disabled, empty entry while nothing is picked (instead of "(none)"). */
    placeholder?: string;
}>();
const emit = defineEmits<{ update: [value: string | undefined] }>();
const { t } = useI18n();

/** The select's "Other…" entry. Never a valid reference: refs are lowercase with dots and hyphens. */
const OTHER = '__other__';

const current = computed(() => textValue(props.value));
const offered = (value: string) => props.options.includes(value);
const typing = ref(current.value !== '' && !offered(current.value));

watch(current, (value) => {
    if (value !== '' && !offered(value)) typing.value = true;
});

// The browser leaves nothing selected when the value had no option; Vue won't set an unchanged value again once the
// option exists, so set it after the options change.
const select = ref<HTMLSelectElement | null>(null);
watch(
    [
        current,
        () => props.placeholder,
        () => props.options,
        typing,
        () => props.noNone,
        () => props.optional,
        () => props.disabled
    ],
    () => {
        const element = select.value;
        const wanted = typing.value ? OTHER : current.value;
        if (element && (element.selectedIndex < 0 || element.value !== wanted)) element.value = wanted;
    },
    { flush: 'post' }
);

function emitValue(value: string) {
    emit('update', props.optional && !value ? undefined : value);
}

function onSelect(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    typing.value = value === OTHER;
    if (value !== OTHER) emitValue(value);
}

function onType(event: Event) {
    emitValue((event.target as HTMLInputElement).value);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.ref-select__input {
    @include designer-input;
}

.ref-select__select {
    @include designer-select;
}
</style>
