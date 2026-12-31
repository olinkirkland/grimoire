<template>
    <ReferenceCard :label="badge" class="suggestion-frame p-4" data-suggestion>
        <RichText :text="text" class="secondary" data-suggestion-text />
        <slot></slot>
    </ReferenceCard>
</template>

<script setup lang="ts">
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';

// A Markov Suggestion's frame: a gray ribbon (the Text blocks' badge), the designer's instructions (world markup) and,
// in the default slot, the name generator's controls.
defineProps<{ text: string; badge: string }>();
</script>

<style scoped lang="scss">
// A 10% tint behind the content.
.suggestion-frame {
    position: relative;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: var(--radius);
        background-color: var(--primary);
        opacity: 0.1;
        pointer-events: none;
    }
}
</style>
