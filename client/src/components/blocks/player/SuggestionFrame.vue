<template>
    <ReferenceCard :label="t('Create.Suggestion.badge')" class="suggestion-frame w-full" data-suggestion>
        <p v-if="text" class="suggestion-frame__text" data-suggestion-text>{{ text }}</p>
    </ReferenceCard>
</template>

<script setup lang="ts">
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import { useI18n } from 'vue-i18n';

// The suggestion frame: a gray ribbon (the Text blocks' badge), and the designer's prompt. The buttons live
// inside the input (InputGroup's append slot), not here.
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
