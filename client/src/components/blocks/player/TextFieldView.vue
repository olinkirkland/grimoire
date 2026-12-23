<template>
    <Card class="text-field">
        <InputGroup :model-value="value" :placeholder="block.placeholder" @update:model-value="onInput">
            <span>{{ block.label }}</span>
            <template v-if="listSuggestion?.lists.length" #append>
                <SuggestionButtons only="randomize" :suggestion="listSuggestion" @fill="onInput" />
            </template>
        </InputGroup>
        <SuggestionFrame
            v-if="listSuggestion && (listSuggestion.text || hasDialog)"
            :text="listSuggestion.text"
            one-line
        >
            <SuggestionButtons v-if="hasDialog" only="dialog" :suggestion="listSuggestion" @fill="onInput" />
        </SuggestionFrame>
        <MarkovSuggestionView
            v-else-if="block.suggestion?.type === 'markov'"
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
import { hasSuggestionDialog } from '@/utils/suggestion';
import { computed } from 'vue';
import MarkovSuggestionView from './MarkovSuggestionView.vue';
import SuggestionButtons from './SuggestionButtons.vue';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields, useStringField } from './use-field';

// One input. With a List Suggestion, Randomize sits inside the input and the frame below holds the prompt and the button
// that opens the dialog; a Markov Suggestion puts its name generator in the frame.
const props = defineProps<{ block: TextFieldBlock }>();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);
const listSuggestion = computed(() => (props.block.suggestion?.type === 'list' ? props.block.suggestion : undefined));
const hasDialog = computed(() => Boolean(listSuggestion.value && hasSuggestionDialog(listSuggestion.value)));

function onInput(text: string) {
    write(props.block.bind, text);
}
</script>
