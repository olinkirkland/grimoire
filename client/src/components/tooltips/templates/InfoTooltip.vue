<template>
    <TooltipFrame :target="target" :position="'bottom'">
        <template v-slot:content>
            <div class="info flex max-w-96 flex-col gap-6.5! h-full items-stretch!">
                <div class="info__html" v-html="html"></div>
            </div>
        </template>
    </TooltipFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import TooltipFrame from '../TooltipFrame.vue';

const props = defineProps<{
    html: string;
    target: HTMLElement;
}>();

const target = computed(() => {
    // Use the event's target to set the tooltip's target
    return props.target;
});
</script>

<style scoped lang="scss">
.info {
    text-align: center;

    * {
        font-size: 1.2rem;
    }
}
</style>
