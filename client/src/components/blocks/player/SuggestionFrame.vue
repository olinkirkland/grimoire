<template>
    <ReferenceCard :label="t('Create.Suggestion.badge')" class="suggestion-frame w-full" data-suggestion>
        <div class="flex items-center gap-4 max-md:flex-wrap">
            <p v-if="text" class="suggestion-frame__text grow min-w-0" data-suggestion-text>
                {{ text }}
            </p>
            <div v-else class="grow"></div>
            <slot></slot>
        </div>
    </ReferenceCard>
</template>

<script setup lang="ts">
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import { useI18n } from 'vue-i18n';

// The suggestion frame: a gray ribbon (the Text blocks' badge), the designer's prompt and, in the slot, the
// buttons (Input Text puts its SuggestionButtons here; an Input Text List puts them beside each entry instead).
defineProps<{ text?: string }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
// The ReferenceCard's fill and border give way to a 10% tint behind the content, no border.
.suggestion-frame {
    position: relative;
    padding: 1rem;
    border: none;
    background: none;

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
    font-size: 1.4rem;
    font-style: italic;
}
</style>
