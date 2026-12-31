<template>
    <RibbonText :label="badge" class="suggestion-frame p-4" data-suggestion>
        <RichText :text="text" :variable="variable" data-suggestion-text />
        <slot></slot>
    </RibbonText>
</template>

<script setup lang="ts">
import RibbonText from '@/components/ui/RibbonText.vue';
import RichText from '@/components/ui/RichText.vue';
import { useVariables } from './use-variables';

// A Markov Suggestion's frame: a gray ribbon (the Text blocks' badge), the designer's instructions (world markup, in
// the Text blocks' style) and, in the default slot, the name generator's controls.
defineProps<{ text: string; badge: string }>();
const variable = useVariables();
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
