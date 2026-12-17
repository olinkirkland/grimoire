<template>
    <ReferenceCard :page="block.page ?? 0" class="text-view" :class="`text-view--${block.variant ?? 'plain'}`">
        <div class="flex flex-col gap-2">
            <h3 v-if="block.title || badge" class="text-view__title flex items-center">
                <h5 v-if="badge">{{ badge }}</h5>
                <span v-if="block.title">{{ block.title }}</span>
            </h3>
            <RichText :text="block.body" />
        </div>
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
    color: var(--primary-alt);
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
