<template>
    <Card class="text-list">
        <ul class="grid grid-cols-3 gap-4 w-full max-md:grid-cols-1">
            <li v-for="(item, index) in slots" :key="index" class="flex gap-2">
                <InputGroup
                    :model-value="item"
                    :placeholder="block.placeholders?.[index]"
                    @update:model-value="(text: string) => onInput(index, text)"
                >
                    <span>#{{ index + 1 }}</span>
                </InputGroup>
                <Button
                    v-if="index >= block.count"
                    square
                    :title="t('Create.TextList.remove')"
                    :aria-label="t('Create.TextList.remove')"
                    @click="onRemove(index)"
                >
                    <i class="fas fa-trash"></i>
                </Button>
            </li>
        </ul>
        <div v-if="canGrow">
            <Button @click="onAdd">
                <i class="fas fa-plus"></i>
                <span>{{ t('Create.TextList.add') }}</span>
            </Button>
        </div>
        <SuggestionFrame v-if="block.suggestion?.enabled" :suggestion="block.suggestion" @fill="onSuggestion" />
    </Card>
</template>

<script setup lang="ts">
import { textListLimit, type TextListBlock } from '@/blocks/text-list';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import { fillSlots } from '@/utils/suggestion';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields, useStringListField } from './use-field';

// One card per question: numbered input groups (#1, #2, …) in a row of three, one column on mobile.
const props = defineProps<{ block: TextListBlock }>();
const { t } = useI18n();
const { write } = useCharacterFields();
const values = useStringListField(() => props.block.bind);

/** Empty slots shown after the stored values (added with "Add", or emptied while typing). */
const extra = ref(0);

const limit = computed(() => textListLimit(props.block));
const slotCount = computed(() => Math.min(limit.value, Math.max(props.block.count, values.value.length + extra.value)));
const slots = computed(() => Array.from({ length: slotCount.value }, (_, index) => values.value[index] ?? ''));
const canGrow = computed(() => Boolean(props.block.growable) && slotCount.value < limit.value);

/** Stores the slots without trailing empty ones and keeps `visible` slots on screen. */
function store(list: string[], visible: number) {
    const trimmed = [...list];
    while (trimmed.length && trimmed[trimmed.length - 1] === '') trimmed.pop();
    extra.value = Math.max(0, visible - trimmed.length);
    write(props.block.bind, trimmed);
}

function onInput(index: number, text: string) {
    const list = [...slots.value];
    list[index] = text;
    store(list, slotCount.value);
}

/** A suggestion fills the first empty slot, else a new one (or the last one once the list is full). */
function onSuggestion(text: string) {
    const list = fillSlots(slots.value, limit.value, text);
    store(list, list.length);
}

function onAdd() {
    extra.value = slotCount.value + 1 - values.value.length;
}

function onRemove(index: number) {
    store(
        slots.value.filter((_, i) => i !== index),
        slotCount.value - 1
    );
}
</script>
