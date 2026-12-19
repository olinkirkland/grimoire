<template>
    <FieldShell :label="label" :label-for="id" :optional="optional" :hint="hint">
        <ul v-if="tags.length" class="tag-picker__chips flex flex-wrap gap-2" data-tag-chips>
            <li v-for="tag in tags" :key="tag" class="tag-picker__chip">
                <Badge>
                    <button
                        type="button"
                        class="tag-picker__tag"
                        :title="chipTitle"
                        :data-tag="tag"
                        @click="emit('select', tag)"
                    >
                        {{ tag }}
                    </button>
                    <button
                        type="button"
                        class="tag-picker__remove ml-1.5"
                        :aria-label="`${removeLabel} ${tag}`"
                        :data-remove-tag="tag"
                        @click="remove(tag)"
                    >
                        <i class="fas fa-times"></i>
                    </button>
                </Badge>
            </li>
        </ul>
        <input
            :id="id"
            v-model="draft"
            class="tag-picker__input px-2.5 py-2"
            :placeholder="placeholder"
            :data-field="name"
            v-bind="NO_AUTOFILL"
            @focus="focused = true"
            @blur="focused = false"
            @keydown.enter.prevent="add(draft)"
        />
        <ul v-if="focused && matches.length" class="tag-picker__suggestions flex flex-wrap gap-2" data-tag-suggestions>
            <li v-for="tag in matches" :key="tag">
                <!-- mousedown is stopped so the input keeps focus and the suggestion list stays open for the click -->
                <Button type="button" :data-suggestion="tag" @mousedown.prevent @click="add(tag)">{{ tag }}</Button>
            </li>
        </ul>
    </FieldShell>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { stringsValue } from '@/utils/block-fields';
import { computed, ref, useId } from 'vue';
import Badge from './Badge.vue';
import Button from './Button.vue';
import FieldShell from './FieldShell.vue';

// Tags of an item: the picked ones as removable chips (clicking a tag's name emits `select`), and a text box that
// suggests the `suggestions` (every tag used in the world) not yet picked. Enter, or picking a suggestion, adds
// the tag; Enter adds a new one too. Emits the whole list; the form decides what an empty list stores.
const props = defineProps<{
    label: string;
    value: unknown;
    suggestions: readonly string[];
    name?: string;
    optional?: boolean;
    hint?: string;
    placeholder?: string;
    removeLabel?: string;
    chipTitle?: string;
}>();
const emit = defineEmits<{ update: [tags: string[]]; select: [tag: string] }>();
const id = useId();

const draft = ref('');
const focused = ref(false);
const tags = computed(() => stringsValue(props.value).filter(Boolean));
const MAX_SUGGESTIONS = 8;
const matches = computed(() => {
    const needle = draft.value.trim().toLowerCase();
    return props.suggestions
        .filter((tag) => !tags.value.includes(tag) && tag.toLowerCase().includes(needle))
        .slice(0, MAX_SUGGESTIONS);
});

function add(text: string) {
    const tag = text.trim();
    draft.value = '';
    if (tag && !tags.value.includes(tag)) emit('update', [...tags.value, tag]);
}

function remove(tag: string) {
    emit(
        'update',
        tags.value.filter((other) => other !== tag)
    );
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.tag-picker__input {
    @include designer-input;
}

.tag-picker__tag,
.tag-picker__remove {
    position: relative;
    cursor: pointer;
    color: inherit;
}

.tag-picker__remove {
    color: var(--surface-dark);
}
</style>
