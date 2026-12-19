<template>
    <Card
        :glass="block.style === 'glass'"
        class="frame-view"
        :class="`frame-view--${block.style}`"
        :data-frame="block.style"
    >
        <section
            v-for="(inner, index) in block.blocks"
            :key="index"
            class="frame-view__block flex flex-col gap-2 w-full"
        >
            <component :is="leafViews[inner.type]" :block="inner" />
            <BlockMissing :block="inner" />
        </section>
    </Card>
</template>

<script setup lang="ts">
import type { FrameBlock } from '@/blocks/frame';
import Card from '@/components/ui/Card.vue';
import BlockMissing from './BlockMissing.vue';
import { leafViews } from './leaf-views';

// A frame: one panel (the paper card, or glass: a translucent fill with a slight blur) around its blocks, which
// drop their own panel and padding inside it.
defineProps<{ block: FrameBlock }>();
</script>

<style scoped lang="scss">
.frame-view {
    gap: 2.4rem;
}

// Card's `glass` clears its paper fill; the frame puts the translucent one back (stronger than Card's rule).
.frame-view.card.frame-view--glass {
    background-color: rgb(255, 255, 255, 0.1);
    backdrop-filter: blur(2px);
}

// Each inner block's own panel (its root card) goes: the frame is the panel.
.frame-view .frame-view__block > :deep(.card) {
    padding: 0;
    background: none;
    border: none;
    box-shadow: none;
}
</style>
