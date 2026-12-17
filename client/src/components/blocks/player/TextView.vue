<template>
    <ReferenceCard :label="badge" class="text-view" :class="`text-view--${block.variant ?? 'plain'}`">
        <h3 v-if="block.title" class="text-view__title mb-2">{{ block.title }}</h3>
        <RichText :text="block.body" />
    </ReferenceCard>
</template>

<script setup lang="ts">
import type { TextBlock } from '@/blocks/text';
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ block: TextBlock }>();
const { t } = useI18n();

// The badge names the kind of text (an app label), never the world's own text.
const badge = computed(() => {
    const variant = props.block.variant;
    return variant && variant !== 'plain' ? t(`Create.Text.${variant}`) : '';
});
</script>

<style scoped lang="scss">
.text-view__title {
    font-size: 1.6rem;
    color: var(--primary-dark);
    text-transform: none;

    > span {
        font-size: inherit;
        color: inherit;
    }
}

.text-view--growth {
    border-style: dashed;
}
</style>
