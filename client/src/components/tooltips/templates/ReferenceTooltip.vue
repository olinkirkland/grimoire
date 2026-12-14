<template>
    <TooltipFrame :target="target" :position="'bottom'">
        <template v-slot:content>
            <div class="reference flex max-w-96 flex-col gap-6.5! h-full items-stretch!">
                <p>{{ t('Reference.page', { page: page.toString() }) }}</p>
            </div>
        </template>
    </TooltipFrame>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import TooltipFrame from '../TooltipFrame.vue';

const props = defineProps<{
    page: number;
    target: HTMLElement;
}>();

const target = computed(() => {
    // Use the event's target to set the tooltip's target
    return props.target;
});
</script>

<style scoped lang="scss">
.reference {
    * {
        font-size: 1.2rem;
    }
}
</style>
