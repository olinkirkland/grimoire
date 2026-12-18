<template>
    <ReferenceCard :label="block.badge?.trim()" :color="block.badgeColor" class="text-view">
        <RichText :text="block.body" />
    </ReferenceCard>
</template>

<script setup lang="ts">
import type { TextBlock } from '@/blocks/text';
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';

// A text block: the world's own text, with its badge (game text) as the ribbon when it has one.
defineProps<{ block: TextBlock }>();
</script>
