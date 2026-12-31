<template>
    <div class="text-field flex flex-col items-start gap-4 w-full">
        <div class="flex flex-col gap-1 w-full">
            <TextInput
                answer
                :label="block.label"
                :value="shown"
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
import { indexBinds } from '@/schema/world-index';
import { sourceOptions } from '@/utils/character/block-options';
import { withEffects } from '@/utils/character/effects';
import { computed, ref, watch } from 'vue';
import MarkovSuggestionView from './MarkovSuggestionView.vue';
import SuggestionLinks from './SuggestionLinks.vue';
import { useCharacterFields, useStringField } from './use-field';

// One input. A List Suggestion's links sit below it; a Markov Suggestion puts its name generator in a frame below.
// When a Choice block shares the bind, a pick shows here by its name, and typing an option's exact name picks it.
const props = defineProps<{ block: TextFieldBlock }>();
const { fields, world, write } = useCharacterFields();
const value = useStringField(() => props.block.bind);
const listSuggestion = computed(() => (props.block.suggestion?.type === 'list' ? props.block.suggestion : undefined));

/** The options of the Choice block that shares this bind; none without one. */
const options = computed(() => {
    const block = world.value && indexBinds(world.value).get(props.block.bind)?.block;
    if (!world.value || block?.type !== 'choice') return [];
    return sourceOptions(block.source, world.value, withEffects(world.value, fields.value));
});

/** What the player typed last, kept as typed while it is still the answer (an option's id may be typed too). */
const typed = ref<string>();
const shown = computed(
    () => typed.value ?? options.value.find((option) => option.id === value.value)?.label ?? value.value
);
watch(value, (now) => {
    if (typed.value !== undefined && answerFor(typed.value) !== now) typed.value = undefined;
});

function answerFor(text: string): string {
    return options.value.find((option) => option.label === text)?.id ?? text;
}

function onInput(text: string) {
    typed.value = text;
    write(props.block.bind, answerFor(text));
}
</script>
