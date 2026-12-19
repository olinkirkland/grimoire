<template>
    <div class="block-list flex flex-col gap-6 w-full">
        <section v-for="(block, index) in blocks" :key="index" class="block-list__block flex flex-col gap-2 w-full">
            <component :is="playerViews[block.type]" :block="block" />
            <BlockMissing :block="block" />
        </section>
    </div>
</template>

<script setup lang="ts">
import type { Block } from '@/blocks/registry';
import BlockMissing from './BlockMissing.vue';
import { playerViews } from './index';

// Renders a page's blocks in order through the player view of each block's type. A frame shows the notes of
// the blocks inside it itself.
defineProps<{ blocks: readonly Block[] }>();
</script>
