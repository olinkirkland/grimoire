<template>
    <div class="block-list flex flex-col gap-6 w-full">
        <section v-for="(block, index) in blocks" :key="index" class="block-list__block flex flex-col gap-2 w-full">
            <component :is="playerViews[block.type]" :block="block" />
            <p v-if="missing[index]" class="block-list__missing" role="status">
                <i class="fas fa-exclamation-circle"></i>
                {{
                    t(
                        `Create.Missing.${missing[index]?.kind}`,
                        { count: missing[index]?.count },
                        missing[index]?.count ?? 0
                    )
                }}
            </p>
        </section>
    </div>
</template>

<script setup lang="ts">
import type { Block } from '@/blocks/registry';
import { missingFor } from '@/utils/missing-picks';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { playerViews } from './index';
import { useCharacterFields } from './use-field';

// Renders a page's blocks in order through the player view of each block's type.
const props = defineProps<{ blocks: readonly Block[] }>();
const { t } = useI18n();
const { fields, world } = useCharacterFields();

const missing = computed(() =>
    props.blocks.map((block) => (world.value ? missingFor(block, fields.value, world.value) : null))
);
</script>

<style scoped lang="scss">
.block-list__missing {
    font-size: 1.3rem;
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
