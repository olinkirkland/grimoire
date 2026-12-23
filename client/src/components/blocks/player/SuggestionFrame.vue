<template>
    <ReferenceCard
        :label="badge || t('Create.Suggestion.badge')"
        :row="oneLine"
        class="suggestion-frame w-full"
        data-suggestion
    >
        <template v-if="text">
            <RichText v-if="markup" :text="text" class="secondary" data-suggestion-text />
            <p
                v-else
                ref="prompt"
                v-tooltip="oneLine && cutOff ? text : ''"
                class="secondary suggestion-frame__text"
                :class="{ 'suggestion-frame__text--one-line grow min-w-0': oneLine }"
                data-suggestion-text
                @pointerenter="measure"
            >
                {{ text }}
            </p>
        </template>
        <div v-if="oneLine && $slots.default" class="ml-auto shrink-0">
            <slot></slot>
        </div>
        <slot v-else></slot>
    </ReferenceCard>
</template>

<script setup lang="ts">
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';
import { useCutOff } from '@/composables/use-cut-off';
import { vTooltip } from '@/directives/tooltip';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// The suggestion frame: a gray ribbon (the Text blocks' badge; `badge` replaces its "Suggestion"), and the designer's
// prompt (italic plain text, or world markup with `markup`). The default slot holds controls: under the text for a
// Markov Suggestion's name generator. With `oneLine` (List Suggestions) the badge, the prompt cut to one line (its
// tooltip shows the rest) and the controls, at the far right, share one row.
const props = defineProps<{ text?: string; badge?: string; markup?: boolean; oneLine?: boolean }>();
const { t } = useI18n();
const prompt = ref<HTMLElement | null>(null);
const { cutOff, measure } = useCutOff(prompt, () => props.text);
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

.suggestion-frame__text {
    font-style: italic;
}

.suggestion-frame__text--one-line {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
</style>
