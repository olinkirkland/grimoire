<template>
    <div class="text-field flex flex-col items-start gap-4 w-full">
        <div class="flex flex-col gap-1 w-full">
            <TextInput
                answer
                :label="block.label"
                :value="value"
                :placeholder="block.placeholder"
                @update="onInput($event ?? '')"
            />
            <SuggestionLinks
                v-if="listSuggestion?.lists.length"
                :suggestion="listSuggestion"
                :prompt="listSuggestion.text"
                @fill="onInput"
            />
        </div>
        <MarkovSuggestionView
            v-if="block.suggestion?.type === 'markov'"
            :suggestion="block.suggestion"
            :bind="block.bind"
            @fill="onInput"
        />
    </div>
</template>

<script setup lang="ts">
import type { TextFieldBlock } from '@/blocks/text-field';
import TextInput from '@/components/ui/TextInput.vue';
import { computed } from 'vue';
import MarkovSuggestionView from './MarkovSuggestionView.vue';
import SuggestionLinks from './SuggestionLinks.vue';
import { useCharacterFields, useStringField } from './use-field';

// One input. A List Suggestion's links sit below it; a Markov Suggestion puts its name generator in a frame below.
const props = defineProps<{ block: TextFieldBlock }>();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);
const listSuggestion = computed(() => (props.block.suggestion?.type === 'list' ? props.block.suggestion : undefined));

function onInput(text: string) {
    write(props.block.bind, text);
}
</script>
