<template>
    <RichText :text="content.body" :variable="(path) => answerText(context, path)" empty="" />
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';
import type { SheetContentOf } from '@/schema/sheet';
import { answerText, type SheetContext } from './sheet-context';

// Fixed text, with the character's answers in it. A missing answer is a short line to write on.
defineProps<{ content: SheetContentOf<'text'>; context: SheetContext }>();
</script>
