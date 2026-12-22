<template>
    <TextInput
        class="payload-editor"
        :label="t('Designer.ListItem.payload')"
        :hint="t('Designer.ListItem.payload-hint')"
        :value="text"
        :error="invalid ? t('Designer.ListItem.payload-invalid') : undefined"
        name="payload"
        multiline
        optional
        @update="onInput"
    />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import TextInput from './TextInput.vue';

// A list item's payload as JSON: any value (e.g. a background's wises, `["…", "…"]`), which a Choice block writes
// to its "Payload goes to" field. Parses as it is typed: valid JSON is emitted, empty emits `undefined` (no
// payload), and anything else shows an error and is not saved until it parses.
const props = defineProps<{ value?: unknown }>();
const emit = defineEmits<{ update: [payload: unknown] }>();
const { t } = useI18n();

function format(value: unknown): string {
    return value === undefined ? '' : JSON.stringify(value);
}

/** What is typed: `undefined` when empty, the parsed value when it is JSON, else `invalid`. */
function parse(source: string): { value?: unknown; invalid?: true } {
    if (!source.trim()) return {};
    try {
        return { value: JSON.parse(source) as unknown };
    } catch {
        return { invalid: true };
    }
}

const text = ref(format(props.value));
const invalid = ref(false);

// A change from elsewhere (undo, another item in this row) replaces the text, unless it is what is typed already.
watch(
    () => props.value,
    (value) => {
        const typed = parse(text.value);
        if (typed.invalid || JSON.stringify(typed.value) !== JSON.stringify(value)) {
            text.value = format(value);
            invalid.value = false;
        }
    }
);

function onInput(source: string | undefined) {
    text.value = source ?? '';
    const typed = parse(text.value);
    invalid.value = typed.invalid === true;
    if (!typed.invalid) emit('update', typed.value);
}
</script>

<style scoped lang="scss">
.payload-editor :deep(textarea) {
    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
}
</style>
