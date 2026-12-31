<template>
    <RibbonText :label="block.badge?.trim()" :color="block.badgeColor" class="text-view">
        <RichText :text="block.body" :variable="variable" />
    </RibbonText>
</template>

<script setup lang="ts">
import type { TextBlock } from '@/blocks/text';
import RibbonText from '@/components/ui/RibbonText.vue';
import RichText from '@/components/ui/RichText.vue';
import { useVariables } from './use-variables';

// A text block: the world's own text, with its badge (game text) as the ribbon when it has one. Each
// `{{bind.path}}` in it shows the character's answer at that path, with the effects of their path and talents.
defineProps<{ block: TextBlock }>();
const variable = useVariables();
</script>
