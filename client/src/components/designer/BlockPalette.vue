<template>
    <section class="flex flex-col gap-3" :aria-label="t('Designer.Palette.title')" data-block-palette>
        <h3 class="block-palette__title">{{ t('Designer.Palette.title') }}</h3>
        <p class="block-palette__intro">{{ t('Designer.Palette.intro') }}</p>
        <ul class="flex flex-col gap-2">
            <li v-for="type in types" :key="type">
                <button
                    class="block-palette__item flex flex-col gap-1 p-3 w-full"
                    type="button"
                    :data-add-block="type"
                    @click="designer.addBlock(type)"
                >
                    <span class="flex items-center gap-2">
                        <i class="fas fa-plus"></i>
                        <strong>{{ t(`Designer.Blocks.${type}.name`) }}</strong>
                    </span>
                    <span class="block-palette__description">{{ t(`Designer.Blocks.${type}.description`) }}</span>
                </button>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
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

.block-palette__item {
    text-align: left;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);

    i {
        color: var(--primary);
    }

    &:hover,
    &:focus-visible {
        border-color: var(--primary);
        outline: none;
    }
}

.block-palette__description {
    font-size: 1.2rem;
    color: var(--surface-dark);
}
</style>
