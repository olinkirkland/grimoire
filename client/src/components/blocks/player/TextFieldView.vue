<template>
    <Card class="text-field">
        <InputGroup :model-value="value" :placeholder="block.placeholder" @update:model-value="onInput">
            <span>{{ block.label }}</span>
            <template v-if="listSuggestion?.lists.length" #append>
                <SuggestionButtons :suggestion="listSuggestion" :prompt="listSuggestion.text" @fill="onInput" />
            </template>
        </InputGroup>
        <MarkovSuggestionView
            v-if="block.suggestion?.type === 'markov'"
            :suggestion="block.suggestion"
            :bind="block.bind"
            @fill="onInput"
        />
    </Card>
</template>

<script setup lang="ts">
import type { TextFieldBlock } from '@/blocks/text-field';
import Card from '@/components/ui/Card.vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import { computed } from 'vue';
import MarkovSuggestionView from './MarkovSuggestionView.vue';
import SuggestionButtons from './SuggestionButtons.vue';
import { useCharacterFields, useStringField } from './use-field';

// One input. A List Suggestion's buttons sit inside it; a Markov Suggestion puts its name generator in a frame below.
const props = defineProps<{ block: TextFieldBlock }>();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);
const listSuggestion = computed(() => (props.block.suggestion?.type === 'list' ? props.block.suggestion : undefined));

function onInput(text: string) {
    write(props.block.bind, text);
}
</script>
