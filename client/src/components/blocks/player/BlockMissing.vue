<template>
    <p v-if="missing" class="block-missing secondary" role="status">
        <i class="fas fa-exclamation-circle"></i>
        {{ t(`Create.Missing.${missing.kind}`, { count: missing.count }, missing.count) }}
    </p>
</template>

<script setup lang="ts">
import type { Block } from '@/blocks/registry';
import { missingFor } from '@/utils/character/missing-picks';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields } from './use-field';

// The note under a block that still needs picks, texts or stat points; nothing when it needs none or isn't required.
const props = defineProps<{ block: Block }>();
const { t } = useI18n();
const { fields, world } = useCharacterFields();

const missing = computed(() => (world.value ? missingFor(props.block, fields.value, world.value) : null));
</script>

<style scoped lang="scss">
.block-missing {
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
