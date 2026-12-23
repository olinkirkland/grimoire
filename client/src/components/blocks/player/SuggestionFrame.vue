<template>
    <ReferenceCard :label="badge || t('Create.Suggestion.badge')" class="suggestion-frame w-full" data-suggestion>
        <template v-if="text">
            <RichText v-if="markup" :text="text" class="suggestion-frame__markup" data-suggestion-text />
            <p v-else class="suggestion-frame__text" data-suggestion-text>{{ text }}</p>
        </template>
        <slot></slot>
    </ReferenceCard>
</template>

<script setup lang="ts">
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';
import { useI18n } from 'vue-i18n';

// The suggestion frame: a gray ribbon (the Text blocks' badge; `badge` replaces its "Suggestion"), and the designer's
// prompt (italic plain text, or world markup with `markup`). Both kinds of suggestion put their controls in the default
// slot, under the text: a List Suggestion on an Input Text its Randomize and More options buttons, a Markov Suggestion
// its name generator. (An Input Text List keeps its buttons inside each entry's input instead.)
defineProps<{ text?: string; badge?: string; markup?: boolean }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
// The ReferenceCard's fill, border and shadow give way to a 10% tint behind the content.
.suggestion-frame {
    position: relative;
    padding: 1rem;
    border: none;
    background: none;
    box-shadow: none;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background-color: var(--primary);
        opacity: 0.1;
        pointer-events: none;
    }
}

.suggestion-frame__markup {
    font-size: 1.4rem;
}

.suggestion-frame__text {
    font-size: 1.4rem;
    font-style: italic;
}
</style>
