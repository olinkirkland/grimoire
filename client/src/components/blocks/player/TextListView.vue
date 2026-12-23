<template>
    <Card class="text-list">
        <ul class="grid grid-cols-3 gap-4 w-full max-md:grid-cols-1">
            <li v-for="(item, index) in slots" :key="index" class="flex flex-col gap-1">
                <InputGroup
                    :model-value="item"
                    :placeholder="entryPlaceholder(block, index)"
                    @update:model-value="(text: string) => onInput(index, text)"
                >
                    <span>#{{ index + 1 }}</span>
                    <template v-if="suggestions[index]" #append>
                        <SuggestionButtons
                            :entry="index + 1"
                            :suggestion="suggestions[index]"
                            @fill="(text: string) => onInput(index, text)"
                        />
                    </template>
                </InputGroup>
                <TextLink
                    v-if="index >= block.count"
                    class="self-start"
                    data-action="remove-entry"
                    :aria-label="t('Create.TextList.remove-entry', { n: index + 1 })"
                    @click="onRemove(index)"
                >
                    {{ t('Create.TextList.remove') }}
                </TextLink>
            </li>
            <li v-for="(entry, index) in added" :key="`added-${index}`" class="flex flex-col gap-1" data-added-entry>
                <span class="text-list__added panel px-4 py-2">{{ entry.text }}</span>
                <small class="muted">{{ t('Create.TextList.from', { from: entry.from }) }}</small>
            </li>
        </ul>
        <div v-if="canGrow">
            <Button @click="onAdd">
                <i class="fas fa-plus"></i>
                <span>{{ t('Create.TextList.add') }}</span>
            </Button>
        </div>
        <SuggestionFrame
            v-if="block.suggestion?.enabled && block.suggestion.text"
            :text="block.suggestion.text"
            one-line
        />
    </Card>
</template>

<script setup lang="ts">
import { entryPlaceholder, entrySuggestion, textListLimit, type TextListBlock } from '@/blocks/text-list';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import TextLink from '@/components/ui/TextLink.vue';
import { removeAt } from '@/utils/array';
import { listEntries } from '@/utils/effects';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionButtons from './SuggestionButtons.vue';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields, useStringListField } from './use-field';

// One card per question: numbered input groups (#1, #2, …) in a row of three, one column on mobile. With a
// suggestion, its frame (ribbon + prompt) sits below the list and each entry has its own Randomize and dialog
// buttons inside its input (InputGroup's append slot), which fill that entry: from the shared suggestion, or from the
// entry's own ("Different per entry"). Entries the character's path and talents add follow, each naming its source:
// they can't be edited, don't count against the list's entries and are never saved.
const props = defineProps<{ block: TextListBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const values = useStringListField(() => props.block.bind);

/** Empty slots shown after the stored values (added with "Add", or emptied while typing). */
const extra = ref(0);

const limit = computed(() => textListLimit(props.block));
const slotCount = computed(() => Math.min(limit.value, Math.max(props.block.count, values.value.length + extra.value)));
const slots = computed(() => Array.from({ length: slotCount.value }, (_, index) => values.value[index] ?? ''));
/** Each slot's suggestion, when it has lists to draw from. */
const suggestions = computed(() =>
    slots.value.map((_, index) => {
        const source = entrySuggestion(props.block, index);
        return source?.lists.length ? source : undefined;
    })
);
const canGrow = computed(() => Boolean(props.block.growable) && slotCount.value < limit.value);

const added = computed(() => (world.value ? listEntries(world.value, fields.value, props.block.bind) : []));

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

function onAdd() {
    extra.value = slotCount.value + 1 - values.value.length;
}

function onRemove(index: number) {
    store(removeAt(slots.value, index), slotCount.value - 1);
}
</script>

<style scoped lang="scss">
.text-list__added {
    overflow-wrap: anywhere;
}
</style>
