<template>
    <SuggestionFrame
        :badge="suggestion.badge || t('Create.Suggestion.markov.badge')"
        :text="suggestion.text ?? t('Create.Suggestion.markov.text')"
        markup
    >
        <div class="markov-suggestion flex flex-col gap-4 mt-3" data-markov-suggestion>
            <div
                class="markov-suggestion__lists gap-x-4"
                role="group"
                :aria-label="t('Create.Suggestion.markov.lists')"
            >
                <CheckboxInput
                    v-for="id in suggestion.lists"
                    :key="id"
                    :label="labelOf(id)"
                    :name="`markov-${id}`"
                    :value="ticked.includes(id)"
                    @update="toggle(id, $event === true)"
                />
            </div>
            <div class="flex flex-wrap gap-2">
                <Button :disabled="!names.length" data-action="generate" @click="generate">
                    <i class="fas fa-magic"></i>
                    <span>{{ t('Create.Suggestion.markov.generate') }}</span>
                </Button>
                <Button :disabled="!names.length" data-action="roll" @click="roll">
                    <i class="fas fa-random"></i>
                    <span>{{ t('Create.Suggestion.markov.roll') }}</span>
                </Button>
            </div>
        </div>
    </SuggestionFrame>
</template>

<script setup lang="ts">
import type { MarkovSuggestion } from '@/blocks/suggestion';
import Button from '@/components/ui/Button.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import { useNameGeneratorStore } from '@/store/name-generator-store';
import { generateMarkovName, namesOf, rollName } from '@/utils/markov-name';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionFrame from './SuggestionFrame.vue';
import { useCharacterFields } from './use-field';

// A Markov Suggestion (name generator) under an Input Text: its badge and instructions, one checkbox per name list,
// and Generate (a new name from a Markov chain over the ticked lists' item names) and Roll (one of those names).
// Both `fill` the field; with nothing ticked (or ticked lists without items) they are disabled. The ticks are kept
// per `bind` in the name generator store, starting from the designer's `ticked`.
const props = defineProps<{ suggestion: MarkovSuggestion; bind: string }>();
const emit = defineEmits<{ fill: [text: string] }>();
const { t } = useI18n();
const { world } = useCharacterFields();
const store = useNameGeneratorStore();

const ticked = computed(() =>
    store.tickedFor(props.bind, props.suggestion.ticked ?? []).filter((id) => props.suggestion.lists.includes(id))
);
const names = computed(() => namesOf(ticked.value, world.value?.lists ?? {}));

function labelOf(id: string): string {
    return world.value?.lists[id]?.label ?? id;
}

function toggle(id: string, on: boolean) {
    const others = ticked.value.filter((other) => other !== id);
    store.setTicked(props.bind, on ? [...others, id] : others);
}

/** A Markov name; in the rare case the chain finds no new one, a rolled name instead. */
function generate() {
    const name = generateMarkovName(names.value) ?? rollName(names.value);
    if (name) emit('fill', name);
}

function roll() {
    const name = rollName(names.value);
    if (name) emit('fill', name);
}
</script>

<style scoped lang="scss">
.markov-suggestion__lists {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
}
</style>
