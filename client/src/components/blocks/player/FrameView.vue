<template>
    <component
        :is="panel ? Card : 'div'"
        v-bind="panel ? { glass: block.style === 'glass' } : {}"
        class="frame-view frame-container w-full"
        :class="[`frame-view--${block.style}`, { 'frame-view--panel': panel }]"
        :data-frame="block.style"
        :data-layout="block.layout"
    >
        <div class="frame-view__blocks w-full" :class="[layoutClasses, panel ? 'gap-9.5' : 'gap-6']">
            <section
                v-for="(child, index) in block.blocks"
                :key="index"
                class="frame-view__block flex flex-col gap-2 min-w-0"
            >
                <FrameView v-if="isFrameChild(child)" :block="child" />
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
import { frameLayoutClasses, framePanel } from '@/utils/ui/frame-layout';
import { computed } from 'vue';
import BlockMissing from './BlockMissing.vue';
import { leafViews } from './leaf-views';

// A frame: its blocks (frames too) one under another or in equal columns (its layout), inside one panel (the paper
// card, or glass: a translucent fill with a slight blur) or none. A frame inside another shows its own panel too.
const props = defineProps<{ block: FrameBlock }>();

const panel = computed(() => framePanel(props.block.style));
const layoutClasses = computed(() => frameLayoutClasses(props.block.layout));
</script>

<style scoped lang="scss">
// Card's `glass` clears its paper fill; the frame puts the translucent one back (stronger than Card's rule).
.frame-view.card.frame-view--glass {
    background-color: rgb(255, 255, 255, 0.1);
    backdrop-filter: blur(2px);
}
</style>
