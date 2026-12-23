<template>
    <Card class="text-field">
        <InputGroup :model-value="value" :placeholder="block.placeholder" @update:model-value="onInput">
            <span>{{ block.label }}</span>
        </InputGroup>
        <SuggestionFrame v-if="listSuggestion" :text="listSuggestion.text">
            <SuggestionButtons :suggestion="listSuggestion" :class="{ 'mt-3': listSuggestion.text }" @fill="onInput" />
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
import { computed } from 'vue';
import MarkovSuggestionView from './MarkovSuggestionView.vue';
import SuggestionButtons from './SuggestionButtons.vue';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields, useStringField } from './use-field';

const props = defineProps<{ block: TextFieldBlock }>();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);
const listSuggestion = computed(() => (props.block.suggestion?.type === 'list' ? props.block.suggestion : undefined));

function onInput(text: string) {
    write(props.block.bind, text);
}
</script>
