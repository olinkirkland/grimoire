<template>
    <div
        ref="root"
        class="variable-picker p-2"
        data-variable-picker
        @keydown.esc.capture.stop.prevent="emit('cancel')"
        @focusout="onFocusOut"
    >
        <ComboBox
            :label="t('Designer.Markdown.bind')"
            name="variable"
            hide-label
            code
            :options="sorted"
            :value="[]"
            :placeholder="variables.length ? 'heritage.name' : t('Designer.Markdown.no-variables')"
            @update="emit('pick', $event[0])"
        />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ComboBox from './ComboBox.vue';

// The combo box under a text toolbar that asks which variable to insert. It exists only while open and takes the focus.
// Picking a variable emits `pick` at once. Escape (kept from the page, where it lets go of the selected block) emits
// `cancel`, and focus moving elsewhere emits `leave`.
const props = defineProps<{ variables: readonly string[] }>();
const emit = defineEmits<{ pick: [path: string]; cancel: []; leave: [] }>();
const { t } = useI18n();

const root = ref<HTMLElement | null>(null);
onMounted(() => root.value?.querySelector('input')?.focus());

const sorted = computed(() => [...props.variables].sort((a, b) => a.localeCompare(b)));

function onFocusOut(event: FocusEvent) {
    if (!root.value?.contains(event.relatedTarget as Node | null)) emit('leave');
}
</script>

<style scoped lang="scss">
// Covers the text it opens over.
.variable-picker {
    background-color: var(--background);
    border-bottom: 1px solid var(--input-edge);
}
</style>
