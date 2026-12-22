<template>
    <Card class="text-field">
        <InputGroup :model-value="value" :placeholder="block.placeholder" @update:model-value="onInput">
            <span>{{ block.label }}</span>
            <template v-if="block.suggestion?.enabled" #append>
                <SuggestionButtons :suggestion="block.suggestion" @fill="onInput" />
            </template>
        </InputGroup>
        <SuggestionFrame v-if="block.suggestion?.enabled" :text="block.suggestion.text" />
    </Card>
</template>

<script setup lang="ts">
import type { TextFieldBlock } from '@/blocks/text-field';
import Card from '@/components/ui/Card.vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import SuggestionButtons from './SuggestionButtons.vue';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields, useStringField } from './use-field';

const props = defineProps<{ block: TextFieldBlock }>();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);

function onInput(text: string) {
    write(props.block.bind, text);
}
</script>
