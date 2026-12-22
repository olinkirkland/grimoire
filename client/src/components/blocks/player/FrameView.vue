<template>
    <component
        :is="panel ? Card : 'div'"
        v-bind="panel ? { glass: block.style === 'glass' } : {}"
        class="frame-view frame-container w-full"
        :class="[`frame-view--${block.style}`, { 'frame-view--panel': panel }]"
        :data-frame="block.style"
        :data-layout="block.layout"
    >
        <div class="frame-view__blocks gap-6 w-full" :class="layoutClasses">
            <section
                v-for="(child, index) in block.blocks"
                :key="index"
                class="frame-view__block flex flex-col gap-2 min-w-0"
                :class="{ 'frame-view__block--bare': innerBare }"
            >
                <FrameView v-if="isFrameChild(child)" :block="child" :bare="innerBare" />
                <template v-else>
                    <component :is="leafViews[child.type]" :block="child" />
                    <BlockMissing :block="child" />
                </template>
            </section>
        </div>
    </component>
</template>

<script setup lang="ts">
import { isFrameChild, type FrameBlock } from '@/blocks/frame';
import Card from '@/components/ui/Card.vue';
import { childrenBare, frameLayoutClasses, framePanel } from '@/utils/frame-layout';
import { computed } from 'vue';
import BlockMissing from './BlockMissing.vue';
import { leafViews } from './leaf-views';

// A frame: its blocks (frames too) one under another or in equal columns (its layout), inside one panel (the paper
// card, or glass: a translucent fill with a slight blur) or none. Inside a panel, the blocks drop their own panel
// and padding, and so does a frame inside it, however deep; with style `none`, they keep theirs. `bare` says the
// frame sits inside another frame's panel.
const props = withDefaults(defineProps<{ block: FrameBlock; bare?: boolean }>(), { bare: false });

const panel = computed(() => framePanel(props.block.style, props.bare));
const innerBare = computed(() => childrenBare(props.block.style, props.bare));
const layoutClasses = computed(() => frameLayoutClasses(props.block.layout));
</script>

<style scoped lang="scss">
.frame-view--panel .frame-view__blocks {
    gap: 2.4rem;
}

// Card's `glass` clears its paper fill; the frame puts the translucent one back (stronger than Card's rule).
.frame-view.card.frame-view--glass {
    background-color: rgb(255, 255, 255, 0.1);
    backdrop-filter: blur(2px);
}

// Inside a panel, each block's own panel (its root card) goes: the frame is the panel.
.frame-view__block--bare > :deep(.card) {
    padding: 0;
    background: none;
    border: none;
    box-shadow: none;
}
</style>
