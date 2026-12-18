<template>
    <section class="flex flex-col gap-3" :aria-label="t('Designer.Palette.title')" data-block-palette>
        <h3 class="block-palette__title">{{ t('Designer.Palette.title') }}</h3>
        <ul class="flex flex-col gap-2">
            <li v-for="type in types" :key="type">
                <ListButton :data-add-block="type" @click="designer.addBlock(type)">
                    <BlockSkeleton :type="type" />
                    <span class="flex flex-col gap-1">
                        <span class="flex items-center gap-2">
                            <i class="block-palette__icon fas fa-plus"></i>
                            <strong>{{ t(`Designer.Blocks.${type}.name`) }}</strong>
                        </span>
                        <span class="block-palette__description">{{ t(`Designer.Blocks.${type}.description`) }}</span>
                    </span>
                </ListButton>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import BlockSkeleton from '@/components/ui/BlockSkeleton.vue';
import ListButton from '@/components/ui/ListButton.vue';
import { blockTypes } from '@/blocks/registry';
import { useDesignerStore } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';

// The block palette: every block type with a short description. A click adds that type's default block to the
// step on the canvas and selects it, so its form opens.
const { t } = useI18n();
const designer = useDesignerStore();
const types = blockTypes.map((blockType) => blockType.type);
</script>

<style scoped lang="scss">
.block-palette__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.block-palette__intro {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.block-palette__icon {
    color: var(--primary);
}

.block-palette__description {
    font-size: 1.2rem;
    color: var(--surface-dark);
}
</style>
