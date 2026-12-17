<template>
    <RichText class="sheet-text" tag="span" :text="text" />
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';

// The one place sheet game text is rendered: world markup (bold, italic, line breaks) as elements.
defineProps<{ text: string }>();
</script>
