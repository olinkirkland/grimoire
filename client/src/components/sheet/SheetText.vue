<template>
    <span class="sheet-text">{{ plain }}</span>
</template>

<script setup lang="ts">
import { stripMarkup } from '@/utils/sheet-lookup';
import { computed } from 'vue';

// The one place sheet game text is rendered. #62 swaps this for RichText.
const props = defineProps<{ text: string }>();
const plain = computed(() => stripMarkup(props.text));
</script>
